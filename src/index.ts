import express, { type Express } from 'express';
import { applyMigrations, openDatabase, seed } from './db/client.js';
import { CampaignService } from './campaigns/service.js';
import { campaignsRouter } from './campaigns/routes.js';
import { synthesize } from './voice/tts.js';
import { analyzeCreative } from './creative/analyzer.js';
import { signAccessToken } from './auth/jwt.js';
import { z } from 'zod';
import { config } from './config.js';

const loginSchema = z.object({
  email: z.string().email(),
  role: z.enum(['admin', 'manager', 'analyst']).default('manager'),
});

const voiceSchema = z.object({ text: z.string().min(1), voiceId: z.string().optional() });
const creativeSchema = z.object({ url: z.string().min(1) });

export function createApp(dbPath: string = ':memory:'): Express {
  const db = openDatabase(dbPath);
  applyMigrations(db);
  seed(db);

  const campaigns = new CampaignService(db);

  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'cascade', version: '0.1.0' });
  });

  app.post('/auth/dev-login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'validation', issues: parsed.error.issues });
      return;
    }
    const row = db
      .prepare('SELECT id, role FROM users WHERE email = ?')
      .get(parsed.data.email) as { id: number; role: 'admin' | 'manager' | 'analyst' } | undefined;
    const id = row?.id ?? 1;
    const role = row?.role ?? parsed.data.role;
    res.json({ accessToken: signAccessToken(id, role), userId: id, role });
  });

  app.post('/voice/brief', async (req, res) => {
    const parsed = voiceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'validation' });
      return;
    }
    const clip = await synthesize(parsed.data.text, parsed.data.voiceId);
    res.json(clip);
  });

  app.post('/creative/analyze', async (req, res) => {
    const parsed = creativeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'validation' });
      return;
    }
    const analysis = await analyzeCreative(parsed.data.url);
    res.json(analysis);
  });

  app.use('/campaigns', campaignsRouter(campaigns));

  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = createApp(config.databasePath);
  app.listen(config.port, () => {
    console.log(`cascade listening on :${config.port}`);
  });
}

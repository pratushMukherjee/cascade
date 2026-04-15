import { Router } from 'express';
import { z } from 'zod';
import { CampaignService, Channel } from './service.js';
import { money } from '../money.js';
import { requireAuth } from '../auth/middleware.js';

const createSchema = z.object({
  name: z.string().min(1),
  channel: z.enum(['google', 'meta', 'tiktok', 'linkedin']),
  budget: z.string().regex(/^\d+(\.\d+)?$/),
});

const spendSchema = z.object({
  amount: z.string().regex(/^\d+(\.\d+)?$/),
});

export function campaignsRouter(service: CampaignService): Router {
  const router = Router();

  router.use(requireAuth);

  router.get('/', (req, res) => {
    const list = service.list(req.user!.sub);
    res.json(
      list.map((c) => ({
        id: c.id,
        ownerId: c.ownerId,
        name: c.name,
        channel: c.channel,
        budget: c.budget.toString(),
        spent: c.spent.toString(),
        status: c.status,
        createdAt: c.createdAt,
      })),
    );
  });

  router.post('/', (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'validation', issues: parsed.error.issues });
      return;
    }
    const campaign = service.create({
      ownerId: req.user!.sub,
      name: parsed.data.name,
      channel: parsed.data.channel as Channel,
      budget: money(parsed.data.budget),
    });
    res.status(201).json({
      id: campaign.id,
      name: campaign.name,
      channel: campaign.channel,
      budget: campaign.budget.toString(),
      spent: campaign.spent.toString(),
      status: campaign.status,
    });
  });

  router.post('/:id/spend', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const parsed = spendSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'validation', issues: parsed.error.issues });
      return;
    }
    try {
      const campaign = service.recordSpend(id, money(parsed.data.amount));
      res.json({
        id: campaign.id,
        budget: campaign.budget.toString(),
        spent: campaign.spent.toString(),
      });
    } catch (err) {
      res.status(409).json({ error: (err as Error).message });
    }
  });

  return router;
}

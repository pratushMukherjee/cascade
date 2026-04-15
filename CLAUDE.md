# CLAUDE.md — Cascade

Notes for future Claude sessions.

## What this is
TypeScript Express backend. Agentic paid-media orchestration with JWT auth, tool use, voice stub, multi-modal creative stub. Portfolio project for GR0's Applied AI internship.

## Entry points
- `src/index.ts` — `createApp(dbPath)` factory; also starts the listener when invoked directly.
- `src/agent/orchestrator.ts` — `Orchestrator.run(goal)` drives the tool-use loop.
- `src/campaigns/service.ts` — canonical money handling with decimal.js.

## Rules
- **Money = `decimal.js`.** Strings in DB (`TEXT`), `Decimal` in memory. `money.test.ts` enforces this.
- **All LLM network calls are stubbed.** `FakeLLMProvider` replays scripted responses.
- **Database** uses Node 20+'s built-in `node:sqlite` via `createRequire` (Vite's import transformer mangles `node:sqlite`; `createRequire` sidesteps it).
- **Auth** uses `config.jwtSecret` (which reads `process.env.JWT_SECRET`). Sign + verify share the same default, so tests that don't set the env var still work.

## Running
```bash
npm install
npm test
npm start              # :4000
```

## Deferred
- Refresh-token rotation + revocation list
- Real ElevenLabs / GPT-4o vision adapters
- Per-tenant campaign isolation beyond owner_id filter
- Streaming agent output (SSE)

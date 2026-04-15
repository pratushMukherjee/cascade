# Cascade

> Agentic paid-media orchestrator — LLM tool-use over CRMs, calendars, budgets, and creatives, with JWT-secured campaign APIs, voice briefings, and multi-modal creative analysis.

Cascade is the services-side counterpart to Lumen: a TypeScript backend where an agent can actually *act* on a paid-media account — look up contacts, schedule meetings, check budgets, adjust bids, pause campaigns — while the HTTP surface enforces JWT auth with role gating and keeps every dollar of ad spend in `decimal.js` precision.

## Architecture

```
                 ┌────────────────────────────────────────────────┐
                 │              Express app (index.ts)            │
                 │  /auth/dev-login · /voice/brief · /creative/   │
                 │       /health · /campaigns/* (JWT gated)       │
                 └────────────────────────┬───────────────────────┘
                                          │
       ┌──────────────────┬───────────────┼────────────────────┐
       ▼                  ▼               ▼                    ▼
┌──────────────┐   ┌──────────────┐  ┌─────────────┐     ┌──────────────┐
│   JWT Auth   │   │  Voice TTS   │  │  Creative   │     │  Campaigns   │
│ signAccess / │   │ stub clip +  │  │  multimodal │     │  service +   │
│  verifyRefresh│  │  duration    │  │  analyzer   │     │  routes      │
│  Role middle │   └──────────────┘  └─────────────┘     └──────┬───────┘
└──────────────┘                                                │
                                                                ▼
                                                         ┌──────────────┐
                                                         │ node:sqlite  │
                                                         │ users, campaigns
                                                         │ TEXT money col│
                                                         └──────────────┘

       ┌───────────────────┐
       │  Orchestrator     │ ── LLMProvider ──> {OpenAI, Anthropic, Google}
       │ tool-use loop     │         ▲
       └────────┬──────────┘         └── FakeLLMProvider (tests)
                │
                ▼
       ┌───────────────────┐
       │  Tool registry    │  callCRM · scheduleMeeting · getBudget
       │  (zod-validated)  │  updateBid · pauseCampaign
       └────────┬──────────┘
                ▼
       ┌───────┴──────────┐
       │   CRM tool       │   Calendar tool (conflict detection)
       └──────────────────┘
```

## Tech Stack

- **TypeScript 5 · Node 20+** (tested on Node 24, uses `node:sqlite`)
- **Express 4**, **jsonwebtoken**, **zod**, **decimal.js**, **dotenv**
- **OpenAI / Anthropic / Google GenAI SDKs** — imported via type references; runtime uses stubs for tests
- **Vitest + Supertest** for tests
- Schema-first SQL (no ORM) — `src/db/schema.sql`

## Quick Start

```bash
git clone https://github.com/pratushMukherjee/cascade.git
cd cascade
cp .env.example .env
npm install
npm test          # 45 tests
npm start         # boots the Express server on :4000
```

## API Reference

| Method | Path | Auth | Body | Returns |
|---|---|---|---|---|
| GET | `/health` | — | — | `{status, service, version}` |
| POST | `/auth/dev-login` | — | `{email, role?}` | `{accessToken, userId, role}` |
| GET | `/campaigns` | Bearer | — | `Campaign[]` scoped to user |
| POST | `/campaigns` | Bearer | `{name, channel, budget}` | `Campaign` |
| POST | `/campaigns/:id/spend` | Bearer | `{amount}` | `{id, budget, spent}` or 409 |
| POST | `/voice/brief` | — | `{text, voiceId?}` | `VoiceClip` |
| POST | `/creative/analyze` | — | `{url}` | `CreativeAnalysis` |

### Example

```bash
# mint a token
TOKEN=$(curl -s http://localhost:4000/auth/dev-login \
  -H 'content-type: application/json' \
  -d '{"email":"admin@gr0.dev"}' | jq -r .accessToken)

# create a campaign (Decimal-precise budget)
curl -s http://localhost:4000/campaigns \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"name":"Q2 Meta Prospecting","channel":"meta","budget":"12500.00"}'
```

## Features

1. **JWT Auth with role gating** — `signAccessToken` / `signRefreshToken` with HS256, explicit `typ` claim, role middleware (`admin | manager | analyst`).
2. **Tool-use agent orchestrator** — iterates up to `maxIterations`, validates tool arguments with zod, halts gracefully on unknown tools or max budget.
3. **Campaign service** — every dollar is `Decimal`; `recordSpend` throws `BudgetExceededError` rather than silently over-spending.
4. **Voice briefing stub** — ElevenLabs-shaped return (provider, voiceId, estimated duration, audioUrl).
5. **Multi-modal creative analyzer** — deterministic tag / color / brand-safety score for a given image URL; swap the stub for GPT-4o vision or Gemini when keys ship.
6. **Production schema** — UNIQUE email, ON DELETE CASCADE, CHECK on role/channel/status, index on owner/status/channel.

## Tests

```bash
npm test
# Test Files  9 passed (9)
#      Tests  45 passed (45)
```

The suite exercises JWT round-trips, middleware allow/deny/role, orchestrator tool loops, schema-backed campaign service, budget enforcement, voice/creative stubs, CRM + Calendar tools, and money-type safety.

## Layout

```
cascade/
├── src/
│   ├── auth/         # JWT sign/verify + Express middleware
│   ├── agent/        # Orchestrator + zod-validated tool registry
│   ├── campaigns/    # Service + routes
│   ├── creative/     # Multi-modal analyzer (stub-backed)
│   ├── db/           # node:sqlite client + schema.sql
│   ├── llm/          # Provider interface + stubs + FakeLLMProvider
│   ├── tools/        # CRM + Calendar
│   ├── voice/        # TTS stub
│   ├── config.ts · money.ts · index.ts
├── tests/            # 45 tests across 9 files
├── data/seed.json
├── package.json · tsconfig.json · vitest.config.ts
```

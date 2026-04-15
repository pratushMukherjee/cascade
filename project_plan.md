# Cascade — Project Plan

## Goal
A TypeScript service layer that an agency could drop in front of its paid-media stack: an LLM can plan and act via tool use, account managers authenticate with JWT, creative gets scored multi-modally, and every dollar of spend is precise.

## Scope (delivered)
- [x] JWT auth: access + refresh, typ discrimination, role middleware
- [x] Orchestrator with zod-validated tool registry and max-iterations guard
- [x] Tools: CRM (contacts + deals), Calendar (attendee-level conflict detection), plus campaign control (getBudget/updateBid/pauseCampaign)
- [x] Voice briefing stub (ElevenLabs-shaped)
- [x] Multi-modal creative analyzer stub (GPT-4o/Gemini-shaped)
- [x] Campaign service with `Decimal` money and DB-level budget storage
- [x] HTTP routes with JWT + role gates
- [x] Production schema: UNIQUE, FK ON DELETE CASCADE, CHECK constraints, indexes
- [x] 45 passing Vitest tests
- [x] Seed data for users + campaigns

## Non-goals (deliberately deferred)
- Real provider calls (OpenAI/Anthropic/Google/ElevenLabs)
- Password auth (seeded users have a placeholder hash; `dev-login` mints tokens for local dev)
- Multi-region infra / deployment
- Full campaign lifecycle (creative upload, reporting)

## Key design decisions
1. **`node:sqlite` via `createRequire`** — avoids the Vite transform issue with `node:`-prefixed builtins while still taking advantage of zero-CGO embedded SQLite. Saves a 30-minute Visual Studio C++ toolchain install for contributors.
2. **Money as TEXT in DB + `Decimal` in memory** — SQLite doesn't have a true DECIMAL type; storing as TEXT and parsing through `decimal.js` preserves precision.
3. **Orchestrator halts deterministically** — unknown tool, invalid args, max iters all exit cleanly with a structured `steps` trace for observability.
4. **Stubs over mocks at the seams** — `FakeLLMProvider`, `synthesize` stub, and `analyzeCreative` stub are real types returning real shapes. Tests exercise the real serialization path.

## Keyword coverage from the JD
TypeScript · Node · agentic workflows / agent behaviors · tool use (CRMs, calendars, APIs) · JWT auth · voice AI · multi-modal reasoning · LLM providers (OpenAI/Anthropic/Google) · paid media · campaign lifecycle.

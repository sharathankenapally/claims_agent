# Workspace

## Overview

**claims_agent** — An autonomous AI pipeline that processes denied healthcare claims and recommends actions using a multi-step agent workflow. Built with TypeScript/Node.js monorepo, PostgreSQL, and Replit AI (OpenAI-compatible).

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **LLM**: Replit AI Integrations (OpenAI-compatible, gpt-5-mini) — no API key needed
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui

## Core Features

### Multi-Step Agent Pipeline
1. **Classification Agent** (`artifacts/api-server/src/agents/classificationAgent.ts`) — Classifies denial type using LLM (Medical Necessity, Prior Auth, Out-of-Network, etc.)
2. **Retrieval Agent** (`artifacts/api-server/src/agents/retrievalAgent.ts`) — Retrieves relevant policy snippets from the database using LLM-assisted selection (RAG-style)
3. **Recommendation Agent** (`artifacts/api-server/src/agents/recommendationAgent.ts`) — Recommends next action (Appeal, Peer-to-Peer Review, etc.) with steps and timeline
4. **Pipeline Orchestrator** (`artifacts/api-server/src/agents/pipeline.ts`) — Runs all three agents in sequence, saves results to DB

### Sample Data
- 7 mock denied healthcare claims (`agents/sampleData.ts`)
- 10 policy document chunks (Medical Necessity, Prior Auth, Appeals, etc.)
- Load via `POST /api/claims/samples/load` or "Load Sample Data" button in the UI

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API with agent pipeline
│   │   └── src/
│   │       ├── agents/     # Classification, Retrieval, Recommendation agents + pipeline
│   │       └── routes/claims/  # REST API routes for claims
│   └── claims-dashboard/   # React frontend (dashboard, claim detail, submit form)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   │   └── src/schema/claims.ts  # claims, policy_chunks, agent_runs tables
│   └── integrations-openai-ai-server/  # Replit AI Integration (OpenAI client)
```

## API Endpoints

- `GET /api/claims` — List all claims
- `POST /api/claims` — Submit a new denied claim
- `GET /api/claims/:id` — Get claim details
- `POST /api/claims/:id/process` — Run the full 3-step AI agent pipeline
- `POST /api/claims/samples/load` — Load sample claims and policy data

## Database Schema

- `claims` — Denied claim records with status, denialType, recommendation fields
- `policy_chunks` — Policy document segments for retrieval
- `agent_runs` — Audit log of each agent step execution

## TypeScript & Composite Projects

- `lib/*` packages are composite and emit declarations via `tsc --build`
- Root `tsconfig.json` lists all lib packages as project references
- Run `pnpm run typecheck` to validate the full project

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly` using project references

## Environment Variables

- `DATABASE_URL` — PostgreSQL connection (auto-provisioned)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — Replit AI proxy URL (auto-provisioned)
- `AI_INTEGRATIONS_OPENAI_API_KEY` — Replit AI key (auto-provisioned, dummy value)
- `PORT` — assigned per service by Replit

## Development

```bash
# Start API server
pnpm --filter @workspace/api-server run dev

# Start frontend
pnpm --filter @workspace/claims-dashboard run dev

# Push DB schema changes
pnpm --filter @workspace/db run push

# Run codegen after OpenAPI changes
pnpm --filter @workspace/api-spec run codegen
```

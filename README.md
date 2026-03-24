# claims_agent

  An autonomous AI pipeline that processes denied healthcare claims and recommends actions using a multi-step agent workflow.

  ## Core Features

  - **Classification Agent** — Identifies the denial type (Medical Necessity, Prior Auth, Out-of-Network, etc.)
  - **Retrieval Agent** — Fetches relevant policy snippets via RAG (Retrieval-Augmented Generation)
  - **Recommendation Agent** — Recommends next action (Appeal, Peer-to-Peer Review, Escalate, etc.)
  - **Pipeline Orchestrator** — Runs all three agents in sequence, persists audit log to DB

  ## Tech Stack

  - **Backend**: TypeScript, Express 5, Node.js
  - **Frontend**: React 19, Vite, Tailwind CSS, shadcn/ui
  - **Database**: PostgreSQL + Drizzle ORM
  - **LLM**: OpenAI-compatible API (swap in vLLM for local inference)
  - **Architecture**: pnpm monorepo

  ## Structure

  ```
  claims_agent/
  ├── artifacts/
  │   ├── api-server/         # Express API + agent pipeline
  │   │   └── src/agents/     # Classification, Retrieval, Recommendation agents
  │   └── claims-dashboard/   # React dashboard (submit, view, process claims)
  ├── lib/
  │   ├── api-spec/           # OpenAPI spec (contract-first design)
  │   ├── db/                 # Drizzle ORM schema (claims, policy_chunks, agent_runs)
  │   └── integrations-openai-ai-server/  # LLM client
  ```

  ## Getting Started

  ```bash
  pnpm install
  pnpm --filter @workspace/db run push
  pnpm --filter @workspace/api-server run dev
  pnpm --filter @workspace/claims-dashboard run dev
  ```

  ## Agent Pipeline

  1. Submit a denied claim via the dashboard or `POST /api/claims`
  2. Trigger pipeline: `POST /api/claims/:id/process`
  3. Watch 3 agent steps execute with reasoning and timing
  4. Get a recommended action with concrete next steps
  
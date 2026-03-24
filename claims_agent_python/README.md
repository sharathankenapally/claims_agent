# claims_agent

An autonomous AI pipeline that processes denied healthcare claims, classifies the denial type, retrieves relevant policy language, and recommends a resolution action — all in a single pipeline run.

## Pipeline Overview

```
Denied Claim Text
       │
       ▼
┌─────────────────────┐
│  Classifier Agent   │  → denial type + rationale
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│  Retrieval Agent    │  → top-k policy excerpts (FAISS + sentence-transformers)
└─────────────────────┘
       │
       ▼
┌─────────────────────┐
│ Recommendation Agent│  → actionable resolution plan
└─────────────────────┘
       │
       ▼
  Structured Result
```

### Agent Responsibilities

| Agent | Input | Output |
|---|---|---|
| **Classifier** | Raw denial text | Denial category + one-line rationale |
| **Retrieval** | Denial type + text | Top-3 relevant policy chunks (cosine similarity) |
| **Recommendation** | Claim + type + policies | Concrete resolution action with timeline |

## Project Structure

```
claims_agent/
├── main.py                    # Pipeline entry point
├── config.py                  # Central configuration (env-driven)
├── requirements.txt
├── README.md
├── agents/
│   ├── classifier_agent.py    # Step 1: denial type classification
│   ├── retrieval_agent.py     # Step 2: RAG policy retrieval
│   └── recommendation_agent.py # Step 3: resolution recommendation
├── llm/
│   └── client.py              # OpenAI-compatible LLM abstraction
├── utils/
│   └── embeddings.py          # sentence-transformers + FAISS utilities
└── data/
    ├── claims.json            # 5 sample denied claims
    └── policies.txt           # Policy corpus (blank-line delimited)
```

## Setup

```bash
# 1. Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Set your OpenAI API key
export OPENAI_API_KEY=sk-...
```

## Running

```bash
# Process the included sample claims
python main.py

# Process a custom claims file
python main.py path/to/my_claims.json
```

### Example Output

```
──────────────────────────────────────────────────────────────────────────
  Claims Agent  —  Automated Denial Resolution Pipeline
──────────────────────────────────────────────────────────────────────────
  LLM Provider : openai  (gpt-4o-mini)
  Embeddings   : all-MiniLM-L6-v2
  Retrieval    : top-3 policy chunks

  Loaded 5 claim(s) from 'data/claims.json'

──────────────────────────────────────────────────────────────────────────
  Claim CLM-2024-001
──────────────────────────────────────────────────────────────────────────
  Patient   : Maria Johnson
  Provider  : Orthopedic Specialists Group
  Procedure : 27447  |  Dx: M17.11
  Billed    : $32,000.00

  [1/3] Classifying denial...
        Denial Type  : Medical Necessity
        The insurer denied the claim because the documentation did not
        demonstrate failure of at least six months of conservative care.

  [2/3] Retrieving relevant policy excerpts...
        [1] score=0.8241  MEDICAL NECESSITY POLICY (POL-MN-001)...
        [2] score=0.7103  APPEALS RIGHTS AND PROCESS (POL-AP-001)...
        [3] score=0.6589  PRIOR AUTHORIZATION REQUIREMENTS (POL-PA-001)...

  [3/3] Generating recommendation...

  ╔══ RECOMMENDATION ══════════════════════════════════════════════════
    Recommended Action: File a first-level internal appeal within 180
    days citing POL-MN-001. Submit all physical therapy records, pain
    scores, and physician notes documenting six or more months of
    conservative treatment failure.
    Supporting Argument: Per POL-MN-001, surgery is covered once
    conservative management is documented as failed or contraindicated.
    Timeline: Decision expected within 30 calendar days of submission.
  ╚══════════════════════════════════════════════════════════════════════
```

## Swapping to vLLM (Local Inference)

No code changes required. Set two environment variables before running:

```bash
export LLM_PROVIDER=vllm
export LLM_BASE_URL=http://localhost:8000/v1
export LLM_MODEL=mistralai/Mistral-7B-Instruct-v0.2
# LLM_API_KEY is not required for vLLM; a placeholder is used automatically
python main.py
```

The `llm/client.py` module uses the OpenAI Python SDK, which is fully compatible with vLLM's OpenAI-compatible server. The `base_url` override is the only change needed.

## Adding More Claims

Edit `data/claims.json` and append a new object:

```json
{
  "id": "CLM-2024-006",
  "patient": "John Doe",
  "provider": "General Hospital",
  "insurer": "Aetna",
  "procedure_code": "43239",
  "diagnosis_code": "K21.0",
  "amount_billed": 3400,
  "denial_text": "Claim denied: upper GI endoscopy not pre-authorized..."
}
```

## Adding Policy Documents

Append new entries to `data/policies.txt`. Separate each entry with a blank line:

```
NEW POLICY TITLE (POL-XX-001)
Policy text goes here. Can span multiple lines.
Each blank line signals the start of a new chunk.
```

The FAISS index is rebuilt automatically on the next run.

## Async Upgrade Path

All agent functions are designed as synchronous wrappers around a single `chat_complete()` call. To make the pipeline async:

1. Change `chat_complete()` in `llm/client.py` to use `AsyncOpenAI` and `await`
2. Change each agent function signature to `async def`
3. In `main.py`, run `asyncio.gather(*[process_claim(c) for c in claims])` for concurrent processing

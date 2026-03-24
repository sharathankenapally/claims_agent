"""
Claims Agent — Automated Healthcare Denial Resolution Pipeline

Entry point that orchestrates the three-agent workflow:
  1. Classifier Agent  → determines denial category
  2. Retrieval Agent   → fetches relevant policy excerpts via RAG
  3. Recommendation Agent → generates an actionable resolution plan

Usage:
    python main.py                     # processes data/claims.json
    python main.py path/to/claims.json # processes a custom claims file
"""

from __future__ import annotations

import json
import sys
import textwrap
from pathlib import Path
from typing import List

from config import config
from agents.classifier_agent import classify
from agents.retrieval_agent import retrieve
from agents.recommendation_agent import recommend


# ── Formatting helpers ────────────────────────────────────────────────────────

WIDTH = 72
DIVIDER = "─" * WIDTH


def _header(text: str) -> str:
    return f"\n{DIVIDER}\n  {text}\n{DIVIDER}"


def _wrap(text: str, indent: int = 4) -> str:
    prefix = " " * indent
    return textwrap.fill(text, width=WIDTH, initial_indent=prefix, subsequent_indent=prefix)


# ── Data loading ──────────────────────────────────────────────────────────────

def load_claims(path: str) -> List[dict]:
    claims_file = Path(path)
    if not claims_file.exists():
        print(f"[ERROR] Claims file not found: {path}", file=sys.stderr)
        sys.exit(1)
    with claims_file.open("r", encoding="utf-8") as fh:
        return json.load(fh)


# ── Single-claim pipeline ─────────────────────────────────────────────────────

def process_claim(claim: dict) -> dict:
    """Run the full three-step pipeline for a single claim.

    Returns a result dict containing denial_type, retrieved_policies,
    and recommendation — suitable for downstream storage or reporting.
    """
    claim_id = claim.get("id", "N/A")
    denial_text = claim.get("denial_text", "")

    print(_header(f"Claim {claim_id}"))
    print(f"  Patient   : {claim.get('patient', 'N/A')}")
    print(f"  Provider  : {claim.get('provider', 'N/A')}")
    print(f"  Procedure : {claim.get('procedure_code', 'N/A')}  |  Dx: {claim.get('diagnosis_code', 'N/A')}")
    print(f"  Billed    : ${claim.get('amount_billed', 0):,.2f}")
    print()

    # ── Step 1: Classify ──────────────────────────────────────────────────────
    print("  [1/3] Classifying denial...")
    classification = classify(denial_text)
    print(f"        Denial Type  : {classification['denial_type']}")
    print(_wrap(classification["explanation"]))
    print()

    # ── Step 2: Retrieve ──────────────────────────────────────────────────────
    print("  [2/3] Retrieving relevant policy excerpts...")
    # Combine denial type + text for a richer semantic query.
    query = f"{classification['denial_type']}: {denial_text}"
    policy_results = retrieve(query)
    for i, result in enumerate(policy_results):
        snippet = result["policy"].split("\n")[0][:80]   # first line, truncated
        print(f"        [{i + 1}] score={result['score']:.4f}  {snippet}...")
    print()

    # ── Step 3: Recommend ─────────────────────────────────────────────────────
    print("  [3/3] Generating recommendation...")
    policy_texts = [r["policy"] for r in policy_results]
    recommendation = recommend(
        denial_text=denial_text,
        denial_type=classification["denial_type"],
        policy_snippets=policy_texts,
    )
    print()
    print("  ╔══ RECOMMENDATION " + "═" * (WIDTH - 19))
    for line in recommendation.splitlines():
        print(_wrap(line.strip()))
    print("  ╚" + "═" * (WIDTH - 2))
    print()

    return {
        "claim_id": claim_id,
        "denial_type": classification["denial_type"],
        "explanation": classification["explanation"],
        "retrieved_policies": policy_results,
        "recommendation": recommendation,
    }


# ── Main ──────────────────────────────────────────────────────────────────────

def main() -> None:
    print(_header("Claims Agent  —  Automated Denial Resolution Pipeline"))
    print(f"  LLM Provider : {config.llm_provider}  ({config.llm_model})")
    print(f"  Embeddings   : {config.embedding_model}")
    print(f"  Retrieval    : top-{config.top_k} policy chunks")

    claims_path = sys.argv[1] if len(sys.argv) > 1 else config.claims_path
    claims = load_claims(claims_path)
    print(f"\n  Loaded {len(claims)} claim(s) from '{claims_path}'")

    results = [process_claim(c) for c in claims]

    # ── Summary ───────────────────────────────────────────────────────────────
    print(_header("Pipeline Summary"))
    for r in results:
        print(f"  {r['claim_id']:20s}  {r['denial_type']}")
    print(f"\n  Total processed : {len(results)} claim(s)")
    print(DIVIDER)


if __name__ == "__main__":
    main()

"""
Recommendation Agent

Given a denied claim, its classified denial type, and the retrieved policy
excerpts, this agent generates a concrete, actionable resolution plan.

The output is structured to give:
  1. A recommended action (e.g., file appeal, correct coding, obtain prior auth)
  2. The key policy argument that supports the action
  3. An estimated resolution timeline

Design notes:
  - Temperature is set to 0 for deterministic, factual output.
  - The system prompt instructs the model to stay under 150 words so the output
    remains readable in a terminal or downstream system.
  - Functions are kept pure (no side effects) to simplify async upgrade later.
"""

from __future__ import annotations

from typing import List

from llm.client import chat_complete

_SYSTEM_PROMPT = """\
You are a senior healthcare claims appeals specialist with deep knowledge of \
insurance regulations and medical billing.

Given a denied claim, its denial classification, and relevant policy excerpts, \
produce a concise, professional resolution recommendation.

Your response must include:
  1. Recommended Action  – what to do next (be specific)
  2. Supporting Argument – cite the most relevant policy point
  3. Timeline Estimate   – realistic timeframe to resolution

Constraints:
  - Stay under 150 words.
  - Use plain language — avoid jargon the provider's billing team would not know.
  - Do not speculate about facts not present in the claim or policy text.
"""


def recommend(
    denial_text: str,
    denial_type: str,
    policy_snippets: List[str],
) -> str:
    """Generate an actionable recommendation for resolving a denied claim.

    Args:
        denial_text:     Raw text from the insurer's denial notice.
        denial_type:     Category produced by the classifier agent.
        policy_snippets: Top-k policy passages retrieved by the retrieval agent.

    Returns:
        A free-text recommendation string (≤ 150 words).
    """
    policy_context = "\n\n".join(
        f"[Policy Excerpt {i + 1}]\n{snippet}"
        for i, snippet in enumerate(policy_snippets)
    )

    user_prompt = (
        f"Denied Claim:\n{denial_text}\n\n"
        f"Denial Type: {denial_type}\n\n"
        f"Relevant Policy Excerpts:\n{policy_context}\n\n"
        "Provide a recommended action to resolve this denial."
    )

    return chat_complete(_SYSTEM_PROMPT, user_prompt)

"""
Classifier Agent

Determines the denial category for a given claim text.

Supported categories:
  Prior Authorization   – service required pre-approval not obtained
  Medical Necessity     – insurer deemed the service clinically unnecessary
  Coverage Exclusion    – service is explicitly excluded from the plan
  Coding Error          – denied due to invalid or mismatched billing codes
  Timely Filing         – claim submitted outside the allowed filing window
  Out-of-Network        – provider is not contracted with the plan
  Coordination of Benefits – multi-payer primary/secondary ordering issue
  Duplicate Claim       – matches a previously processed claim
"""

from __future__ import annotations

from llm.client import chat_complete

_SYSTEM_PROMPT = """\
You are a healthcare insurance expert specialising in claim denial analysis.

Your task is to classify a denied claim into exactly one of these categories:

  1. Prior Authorization
  2. Medical Necessity
  3. Coverage Exclusion
  4. Coding Error
  5. Timely Filing
  6. Out-of-Network
  7. Coordination of Benefits
  8. Duplicate Claim

Rules:
- Read the denial text carefully before deciding.
- Return your answer on a single line in the format:
    <Category Name>: <One concise sentence explaining why>
- Do not include any other text or preamble.
"""


def classify(denial_text: str) -> dict[str, str]:
    """Classify a denial into one of the known categories.

    Args:
        denial_text: Raw text from the insurer's denial notice.

    Returns:
        {
            "denial_type":   str  – canonical category name,
            "explanation":   str  – one-sentence rationale,
        }
    """
    user_prompt = f"Classify the following denied claim:\n\n{denial_text}"
    response = chat_complete(_SYSTEM_PROMPT, user_prompt)

    # Parse "Category: Explanation" format; fallback gracefully.
    if ":" in response:
        denial_type, explanation = response.split(":", 1)
    else:
        denial_type, explanation = response, ""

    return {
        "denial_type": denial_type.strip(),
        "explanation": explanation.strip(),
    }

"""
LLM client abstraction.

Backed by the OpenAI Python SDK, which is fully compatible with:
  - OpenAI API (default)
  - vLLM's OpenAI-compatible server  →  set LLM_BASE_URL=http://host:8000/v1
  - Azure OpenAI, Anyscale, Together AI, etc.

Callers should use `chat_complete()` and never instantiate the client directly,
so swapping the backend requires only an environment variable change.
"""

from __future__ import annotations

import sys
from typing import List

from openai import OpenAI

from config import config


def _get_client() -> OpenAI:
    """Return a fresh OpenAI-compatible client.

    Tokens can expire (particularly with OAuth-based setups), so callers
    should not cache the returned object across requests.
    """
    return OpenAI(
        api_key=config.llm_api_key or "sk-no-key",  # vLLM ignores the key
        base_url=config.llm_base_url,               # None → default OpenAI URL
    )


def chat_complete(
    system_prompt: str,
    user_prompt: str,
    *,
    model: str | None = None,
    max_tokens: int | None = None,
    temperature: float | None = None,
) -> str:
    """Single-turn chat completion.

    Args:
        system_prompt: Instruction context for the model.
        user_prompt:   The user-facing query or task.
        model:         Override config model for this call.
        max_tokens:    Override config max_tokens for this call.
        temperature:   Override config temperature for this call.

    Returns:
        The assistant's reply as a stripped string.

    Raises:
        RuntimeError: If the API call fails after exhausting retries.
    """
    client = _get_client()
    messages: List[dict] = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]
    try:
        response = client.chat.completions.create(
            model=model or config.llm_model,
            messages=messages,
            max_tokens=max_tokens or config.max_tokens,
            temperature=temperature if temperature is not None else config.temperature,
        )
        return response.choices[0].message.content.strip()
    except Exception as exc:
        print(f"[llm.client] API error: {exc}", file=sys.stderr)
        raise RuntimeError(f"LLM call failed: {exc}") from exc

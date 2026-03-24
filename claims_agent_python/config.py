"""
Central configuration for the claims agent pipeline.

To switch to vLLM:
    export LLM_PROVIDER=vllm
    export LLM_BASE_URL=http://localhost:8000/v1
    export LLM_MODEL=mistralai/Mistral-7B-Instruct-v0.2
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field


@dataclass
class Config:
    # ── LLM ──────────────────────────────────────────────────────────────────
    llm_provider: str = field(default_factory=lambda: os.getenv("LLM_PROVIDER", "openai"))
    llm_model: str = field(default_factory=lambda: os.getenv("LLM_MODEL", "gpt-4o-mini"))
    # Set LLM_BASE_URL to your vLLM server (e.g. http://localhost:8000/v1) to
    # switch away from OpenAI.  Leave unset to use the default OpenAI endpoint.
    llm_base_url: str | None = field(default_factory=lambda: os.getenv("LLM_BASE_URL"))
    llm_api_key: str = field(default_factory=lambda: os.getenv("OPENAI_API_KEY", ""))
    max_tokens: int = 512
    temperature: float = 0.0

    # ── Embeddings ────────────────────────────────────────────────────────────
    embedding_model: str = field(
        default_factory=lambda: os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
    )

    # ── Data ──────────────────────────────────────────────────────────────────
    claims_path: str = "data/claims.json"
    policies_path: str = "data/policies.txt"

    # ── Retrieval ─────────────────────────────────────────────────────────────
    top_k: int = 3


# Singleton used throughout the package
config = Config()

"""
Retrieval Agent (RAG layer)

Loads the policy corpus from disk, builds a FAISS index (once, on first call),
and retrieves the most semantically relevant policy chunks for a given query.

Design notes:
  - The index is built lazily and cached at module level for process lifetime.
  - Policy chunks are separated by blank lines in the source file, allowing
    variable-length entries without a rigid schema.
  - top_k defaults to config.top_k but can be overridden per-call.
"""

from __future__ import annotations

import faiss
from typing import List, Optional, Tuple

from config import config
from utils.embeddings import build_faiss_index, search

# Module-level cache — rebuilt once per process, not per request.
_index: Optional[faiss.IndexFlatIP] = None
_corpus: Optional[List[str]] = None


def _load_policies(path: str) -> List[str]:
    """Read and chunk the policy file.

    Each policy entry is expected to be separated by one or more blank lines.
    This simple convention avoids the need for a custom file format.
    """
    with open(path, "r", encoding="utf-8") as fh:
        raw = fh.read()
    chunks = [chunk.strip() for chunk in raw.split("\n\n") if chunk.strip()]
    return chunks


def _get_index(policies_path: Optional[str] = None) -> Tuple[faiss.IndexFlatIP, List[str]]:
    """Return (and lazily build) the cached FAISS index + corpus."""
    global _index, _corpus
    if _index is None or _corpus is None:
        path = policies_path or config.policies_path
        _corpus = _load_policies(path)
        _index, _corpus = build_faiss_index(_corpus)
    return _index, _corpus


def retrieve(
    query: str,
    top_k: Optional[int] = None,
    policies_path: Optional[str] = None,
) -> List[dict]:
    """Retrieve the most relevant policy chunks for *query*.

    Args:
        query:         Free-text search query (denial text + denial type work well).
        top_k:         Number of results to return; defaults to config.top_k.
        policies_path: Override the policy file path (useful for testing).

    Returns:
        List of {"policy": str, "score": float} dicts, best match first.
    """
    k = top_k if top_k is not None else config.top_k
    index, corpus = _get_index(policies_path)
    results = search(index, corpus, query, k)
    return [{"policy": text, "score": round(score, 4)} for text, score in results]

"""
Embedding utilities backed by sentence-transformers + FAISS.

Provides:
  - embed()              – encode one or more texts into unit-norm vectors
  - build_faiss_index()  – create an in-memory IndexFlatIP (cosine similarity)
  - search()             – top-k retrieval against an existing index
"""

from __future__ import annotations

import numpy as np
from typing import List, Optional, Tuple

import faiss
from sentence_transformers import SentenceTransformer

from config import config

# Module-level singleton so the model is loaded once per process.
_embedding_model: Optional[SentenceTransformer] = None


def _get_model() -> SentenceTransformer:
    global _embedding_model
    if _embedding_model is None:
        _embedding_model = SentenceTransformer(config.embedding_model)
    return _embedding_model


def embed(texts: List[str]) -> np.ndarray:
    """Return L2-normalised dense vectors for *texts* (shape: N × dim)."""
    model = _get_model()
    return model.encode(texts, normalize_embeddings=True, show_progress_bar=False)


def build_faiss_index(texts: List[str]) -> Tuple[faiss.IndexFlatIP, List[str]]:
    """Build an in-memory FAISS flat index from *texts*.

    Using IndexFlatIP on normalised vectors is equivalent to cosine similarity
    and requires no training step, making it suitable for small-to-medium corpora.

    Returns:
        (index, texts) – the FAISS index and the original text list (same order).
    """
    vectors = embed(texts).astype("float32")
    dim = vectors.shape[1]
    index = faiss.IndexFlatIP(dim)
    index.add(vectors)
    return index, texts


def search(
    index: faiss.IndexFlatIP,
    corpus: List[str],
    query: str,
    top_k: int,
) -> List[Tuple[str, float]]:
    """Retrieve the *top_k* most similar passages from *corpus* for *query*.

    Returns:
        List of (passage, cosine_score) tuples, highest score first.
    """
    query_vec = embed([query]).astype("float32")
    scores, indices = index.search(query_vec, top_k)
    return [(corpus[idx], float(scores[0][rank])) for rank, idx in enumerate(indices[0])]

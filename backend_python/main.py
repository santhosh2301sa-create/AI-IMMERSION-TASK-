"""
FindIQ FastAPI Reference Server
Provides REST endpoints matching the TypeScript Express server contract.
"""
from fastapi import FastAPI
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from ai_engine import FindIQAIEngine

app = FastAPI(title="FindIQ AI Matching API", version="1.0.0")
engine: Optional[FindIQAIEngine] = None


def get_engine() -> FindIQAIEngine:
    global engine
    if engine is None:
        engine = FindIQAIEngine()
    return engine


class MatchRequest(BaseModel):
    target_item: Dict[str, Any]
    catalog: List[Dict[str, Any]]


@app.get("/health")
def health() -> Dict[str, str]:
    return {"status": "ok", "engine": "CLIP + SentenceTransformers + Haversine"}


@app.post("/api/ai/match")
def match_items(req: MatchRequest) -> Dict[str, Any]:
    ai = get_engine()
    target = req.target_item
    opposite = "found" if target["type"] == "lost" else "lost"
    results = []
    for cand in req.catalog:
        if cand["type"] != opposite:
            continue
        lost, found = (target, cand) if target["type"] == "lost" else (cand, target)
        scored = ai.score_pair(lost, found)
        results.append({"lost_item_id": lost["id"], "found_item_id": found["id"], **scored})
    results.sort(key=lambda x: x["overall_score"], reverse=True)
    return {"matches": results[:6]}

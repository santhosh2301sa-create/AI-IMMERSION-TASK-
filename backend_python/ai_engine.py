"""
FindIQ Python AI/ML Matching Engine (CLIP + SentenceTransformers + Haversine)
Standalone reference implementation for local Python/FastAPI deployment.
"""
import math
from datetime import datetime
from typing import List, Dict, Any, Optional
import numpy as np
from PIL import Image
import torch
from transformers import CLIPProcessor, CLIPModel
from sentence_transformers import SentenceTransformer


class FindIQAIEngine:
    def __init__(self) -> None:
        self.clip_model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
        self.clip_processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
        self.text_model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")

    @staticmethod
    def cosine_similarity(a: np.ndarray, b: np.ndarray) -> float:
        denom = float(np.linalg.norm(a) * np.linalg.norm(b))
        if denom == 0.0:
            return 0.0
        return max(0.0, min(1.0, float(np.dot(a, b) / denom)))

    @staticmethod
    def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
        r = 6371.0
        dlat = math.radians(lat2 - lat1)
        dlon = math.radians(lon2 - lon1)
        a = (
            math.sin(dlat / 2) ** 2
            + math.cos(math.radians(lat1))
            * math.cos(math.radians(lat2))
            * math.sin(dlon / 2) ** 2
        )
        return round(r * (2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))), 2)

    def embed_image(self, image: Image.Image) -> np.ndarray:
        inputs = self.clip_processor(images=image, return_tensors="pt")
        with torch.no_grad():
            feats = self.clip_model.get_image_features(**inputs)
        vec = feats[0].cpu().numpy()
        return vec / np.linalg.norm(vec)

    def embed_text(self, text: str) -> np.ndarray:
        vec = self.text_model.encode(text, normalize_embeddings=True)
        return np.asarray(vec, dtype=np.float32)

    def score_pair(
        self,
        lost: Dict[str, Any],
        found: Dict[str, Any],
        lost_img_vec: Optional[np.ndarray] = None,
        found_img_vec: Optional[np.ndarray] = None,
    ) -> Dict[str, Any]:
        lost_text = f"{lost['title']} {lost['category']} {lost.get('brand', '')} {lost.get('color', '')} {lost['description']}"
        found_text = f"{found['title']} {found['category']} {found.get('brand', '')} {found.get('color', '')} {found['description']}"

        text_sim = self.cosine_similarity(self.embed_text(lost_text), self.embed_text(found_text))
        text_score = round(text_sim * 100)

        if lost_img_vec is not None and found_img_vec is not None:
            image_score = round(self.cosine_similarity(lost_img_vec, found_img_vec) * 100)
        else:
            image_score = 70 if lost["category"] == found["category"] else 25

        dist_km = self.haversine_km(
            lost["latitude"], lost["longitude"], found["latitude"], found["longitude"]
        )
        location_score = round(100 * math.exp(-dist_km / 5.0))

        d1 = datetime.strptime(lost["date_occurred"], "%Y-%m-%d")
        d2 = datetime.strptime(found["date_occurred"], "%Y-%m-%d")
        delta_days = abs((d2 - d1).days)
        date_score = round(100 * math.exp(-delta_days / 10.0))

        attr_score = 0
        if lost["category"] == found["category"]:
            attr_score += 40
        if (lost.get("brand") or "").lower() == (found.get("brand") or "").lower():
            attr_score += 25
        if (lost.get("color") or "").lower() == (found.get("color") or "").lower():
            attr_score += 20
        set_a = set(a.lower() for a in lost.get("attributes", []))
        set_b = set(b.lower() for b in found.get("attributes", []))
        if set_a | set_b:
            attr_score += round(15 * (len(set_a & set_b) / len(set_a | set_b)))

        overall = round(
            0.35 * image_score
            + 0.30 * text_score
            + 0.15 * location_score
            + 0.10 * date_score
            + 0.10 * min(100, attr_score)
        )

        return {
            "overall_score": overall,
            "image_score": image_score,
            "text_score": text_score,
            "location_score": location_score,
            "date_score": date_score,
            "attribute_score": min(100, attr_score),
            "distance_km": dist_km,
            "disclaimer": "Similarity measurement only; manual ownership verification required.",
        }

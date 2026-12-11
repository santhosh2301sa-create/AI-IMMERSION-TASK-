# FindIQ – AI Smart Lost & Found System

FindIQ is a full-stack multimodal lost-and-found recovery platform that pairs visual embeddings, semantic NLP, Haversine geospatial proximity, temporal proximity, and structured attribute matching with privacy-preserving manual ownership verification.

## Architecture Overview

1. **Live Web Runtime (React 19 + Vite + Express + Gemini Multimodal Embeddings + Firebase Firestore)**
   - **Frontend**: React, TypeScript, Tailwind CSS v4, Motion (Framer Motion), Recharts, Leaflet (`CartoDB Dark Matter`), and `qrcode.react`.
   - **Server & AI Engine (`/server.ts` + `/src/server/aiEngine.ts`)**:
     - Multimodal embeddings via `@google/genai` (`gemini-embedding-2`) for uploaded images and item text descriptions, with deterministic TF-IDF + feature cosine fallback when offline.
     - Structured NLP attribute extraction & bilingual English/Tamil Explainable AI rationales via `gemini-4-hydrogen`.
     - Weighted 5-signal matching formula:
       - **Image Similarity**: `35%`
       - **Text Similarity**: `30%`
       - **Location Proximity (Haversine km decay)**: `15%`
       - **Date Proximity**: `10%`
       - **Item Attributes (Category, Brand, Color, Tags)**: `10%`
   - **Database & Security (`/firestore.rules` + `/firebase-blueprint.json`)**:
     - Google Authentication (`signInWithPopup`) + strict Firestore security rules isolating PII (`contactEmail`, `contactPhone`, `secretAnswer`) inside `/items/{itemId}/private/contact`.

2. **Python FastAPI + CLIP + SentenceTransformers + PostgreSQL Reference Suite (`/backend_python/`)**
   - `backend_python/main.py`: FastAPI REST server exposing `/health` and `/api/ai/match`.
   - `backend_python/ai_engine.py`: PyTorch `openai/clip-vit-base-patch32` + `all-MiniLM-L6-v2` + Haversine scoring engine.
   - `backend_python/schema.sql`: PostgreSQL + `pgvector` schema with isolated `item_private_details` table.

## Key Features
- **Animated Landing Page & Bilingual Workspace (`English` / `தமிழ்`)**
- **30 Realistic Synthetic Lost & Found Reports** with studio imagery and end-to-end paired cases
- **Report Lost / Found Forms** with image upload preview, AI attribute extraction, and pre-submit duplicate detection
- **AI Match Explorer** with side-by-side photography, animated 5-signal breakdown, and bilingual explanations
- **Semantic & Visual Photo Search** with category/status/date filters
- **Interactive Leaflet Map** with lost/found markers and Haversine match vectors
- **Privacy-Preserving Verification & Recovery PIN Workflow**
- **Live Analytics & Sanitized CSV Export**
- **QR-Code Report Sharing**

## Installation & Local Setup

### Live Full-Stack Web App (Node.js)
```bash
npm install
# Configure GEMINI_API_KEY in your environment
npm run dev
```
Open `http://localhost:3000`.

### Python FastAPI Reference Service (Optional)
```bash
cd backend_python
pip install -r requirements.txt
psql -f schema.sql
uvicorn main:app --reload --port 8000
```

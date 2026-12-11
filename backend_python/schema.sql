-- FindIQ PostgreSQL + pgvector Reference Schema
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(160) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'member',
  preferred_lang VARCHAR(5) NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS items (
  id VARCHAR(64) PRIMARY KEY,
  type VARCHAR(10) NOT NULL CHECK (type IN ('lost', 'found')),
  title VARCHAR(140) NOT NULL,
  category VARCHAR(64) NOT NULL,
  brand VARCHAR(80),
  color VARCHAR(60),
  material VARCHAR(60),
  description TEXT NOT NULL,
  location_name VARCHAR(160) NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  date_occurred DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open',
  image_url TEXT NOT NULL,
  attributes JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification_question VARCHAR(240) NOT NULL,
  reporter_uid VARCHAR(128) NOT NULL,
  text_embedding vector(384),
  image_embedding vector(512),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Isolated PII & Secret Verification Answers
CREATE TABLE IF NOT EXISTS item_private_details (
  item_id VARCHAR(64) PRIMARY KEY REFERENCES items(id) ON DELETE CASCADE,
  contact_email VARCHAR(160) NOT NULL,
  contact_phone VARCHAR(40),
  secret_answer_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS matches (
  id VARCHAR(128) PRIMARY KEY,
  lost_item_id VARCHAR(64) NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  found_item_id VARCHAR(64) NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  overall_score INTEGER NOT NULL,
  image_score INTEGER NOT NULL,
  text_score INTEGER NOT NULL,
  location_score INTEGER NOT NULL,
  date_score INTEGER NOT NULL,
  attribute_score INTEGER NOT NULL,
  distance_km DOUBLE PRECISION NOT NULL,
  explanation_en TEXT NOT NULL,
  explanation_ta TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'suggested',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ownership_claims (
  id VARCHAR(128) PRIMARY KEY,
  match_id VARCHAR(128) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  claimant_uid VARCHAR(128) NOT NULL,
  verification_answer TEXT NOT NULL,
  proof_description TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  recovery_pin VARCHAR(16),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

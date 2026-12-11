import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import type { ItemCategory, ItemReport, MatchRecord, SearchResultItem } from '../types/findiq.ts';
import { ITEM_CATEGORIES } from '../data/syntheticDataset.ts';

const apiKey = process.env.GEMINI_API_KEY?.trim() || '';

const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// Server-side in-memory caches for fast cosine similarity across 30+ items
const textEmbeddingCache = new Map<string, number[]>();
const imageEmbeddingCache = new Map<string, number[]>();

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;
  return Math.max(0, Math.min(1, dot / denom));
}

export function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

function tokenCosineSimilarity(textA: string, textB: string): number {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (!tokensA.length || !tokensB.length) return 0;

  const freqA = new Map<string, number>();
  const freqB = new Map<string, number>();
  const vocab = new Set<string>();

  for (const t of tokensA) {
    freqA.set(t, (freqA.get(t) ?? 0) + 1);
    vocab.add(t);
  }
  for (const t of tokensB) {
    freqB.set(t, (freqB.get(t) ?? 0) + 1);
    vocab.add(t);
  }

  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const word of vocab) {
    const va = freqA.get(word) ?? 0;
    const vb = freqB.get(word) ?? 0;
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

function buildItemTextBlob(item: ItemReport): string {
  return [
    item.title,
    item.category,
    item.brand,
    item.color,
    item.material,
    item.description,
    item.locationName,
    ...(item.attributes || []),
  ]
    .filter(Boolean)
    .join(' · ');
}

function resolveLocalImageData(imageUrl: string): { data: string; mimeType: string } | null {
  if (!imageUrl) return null;
  if (imageUrl.startsWith('data:image/jpeg;base64,')) {
    return { data: imageUrl.slice('data:image/jpeg;base64,'.length), mimeType: 'image/jpeg' };
  }
  if (imageUrl.startsWith('data:image/png;base64,')) {
    return { data: imageUrl.slice('data:image/png;base64,'.length), mimeType: 'image/png' };
  }
  if (imageUrl.startsWith('/src/assets/images/')) {
    const baseDir = path.resolve(process.cwd(), 'src', 'assets', 'images');
    const fileName = path.basename(imageUrl);
    const resolved = path.resolve(baseDir, fileName);
    if (resolved.startsWith(baseDir + path.sep) && fs.existsSync(resolved)) {
      const buf = fs.readFileSync(resolved);
      return { data: buf.toString('base64'), mimeType: 'image/jpeg' };
    }
  }
  return null;
}

async function getTextEmbedding(key: string, text: string): Promise<{ vector: number[] | null; usedGemini: boolean }> {
  if (textEmbeddingCache.has(key)) {
    return { vector: textEmbeddingCache.get(key)!, usedGemini: true };
  }
  if (!ai) {
    return { vector: null, usedGemini: false };
  }
  try {
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: [text],
    });
    const values = result.embeddings?.[0]?.values;
    if (values && values.length > 0) {
      textEmbeddingCache.set(key, values);
      return { vector: values, usedGemini: true };
    }
  } catch (err) {
    console.warn('Gemini text embedding fallback triggered:', err instanceof Error ? err.message : String(err));
  }
  return { vector: null, usedGemini: false };
}

async function getImageEmbedding(key: string, imageUrl: string): Promise<{ vector: number[] | null; usedGemini: boolean }> {
  if (imageEmbeddingCache.has(key)) {
    return { vector: imageEmbeddingCache.get(key)!, usedGemini: true };
  }
  if (!ai) {
    return { vector: null, usedGemini: false };
  }
  const resolved = resolveLocalImageData(imageUrl);
  if (!resolved) {
    return { vector: null, usedGemini: false };
  }
  try {
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: [
        {
          inlineData: {
            data: resolved.data,
            mimeType: resolved.mimeType,
          },
        },
      ],
    });
    const values = result.embeddings?.[0]?.values;
    if (values && values.length > 0) {
      imageEmbeddingCache.set(key, values);
      return { vector: values, usedGemini: true };
    }
  } catch (err) {
    console.warn('Gemini image embedding fallback triggered:', err instanceof Error ? err.message : String(err));
  }
  return { vector: null, usedGemini: false };
}

function computeAttributeScore(a: ItemReport, b: ItemReport): number {
  let score = 0;
  if (a.category === b.category) score += 40;
  if (a.brand && b.brand && a.brand.toLowerCase() === b.brand.toLowerCase()) score += 25;
  else if (a.brand && b.brand && (a.brand.toLowerCase().includes(b.brand.toLowerCase()) || b.brand.toLowerCase().includes(a.brand.toLowerCase()))) score += 15;

  const colorA = a.color.toLowerCase();
  const colorB = b.color.toLowerCase();
  if (colorA && colorB) {
    if (colorA === colorB) score += 20;
    else if (colorA.split(/\s+/).some((tok) => tok.length > 2 && colorB.includes(tok))) score += 12;
  }

  const setA = new Set((a.attributes || []).map((x) => x.toLowerCase()));
  const setB = new Set((b.attributes || []).map((x) => x.toLowerCase()));
  const union = new Set([...setA, ...setB]);
  if (union.size > 0) {
    let intersection = 0;
    for (const val of setA) {
      for (const bVal of setB) {
        if (val === bVal || val.includes(bVal) || bVal.includes(val)) {
          intersection++;
          break;
        }
      }
    }
    score += Math.round((intersection / union.size) * 15);
  }
  return Math.min(100, score);
}

function computeDateScore(lostDateStr: string, foundDateStr: string): number {
  const lostMs = Date.parse(lostDateStr);
  const foundMs = Date.parse(foundDateStr);
  if (Number.isNaN(lostMs) || Number.isNaN(foundMs)) return 50;
  const diffDays = (foundMs - lostMs) / (1000 * 60 * 60 * 24);
  // Found slightly before lost (> 2 days prior) is unlikely; found on or after lost decays gracefully
  const effectiveDelta = diffDays < -2 ? Math.abs(diffDays) * 2.5 : Math.abs(diffDays);
  return Math.round(100 * Math.exp(-effectiveDelta / 10));
}

function computeFallbackImageScore(a: ItemReport, b: ItemReport): number {
  if (a.imageUrl && b.imageUrl && a.imageUrl === b.imageUrl) {
    return 96;
  }
  // Visual proxy from category, color, material, and brand when SVG/non-raster is used
  let score = 18;
  if (a.category === b.category) score += 36;
  if (a.color.toLowerCase().split(/\s+/).some((c) => c.length > 2 && b.color.toLowerCase().includes(c))) score += 24;
  if (a.material && b.material && a.material.toLowerCase() === b.material.toLowerCase()) score += 12;
  if (a.brand && b.brand && a.brand.toLowerCase() === b.brand.toLowerCase()) score += 10;
  return Math.min(100, score);
}

export async function scoreItemPair(lostItem: ItemReport, foundItem: ItemReport): Promise<MatchRecord> {
  const lostText = buildItemTextBlob(lostItem);
  const foundText = buildItemTextBlob(foundItem);

  const [textEmbA, textEmbB, imgEmbA, imgEmbB] = await Promise.all([
    getTextEmbedding(`text:${lostItem.id}:${lostItem.title}`, lostText),
    getTextEmbedding(`text:${foundItem.id}:${foundItem.title}`, foundText),
    getImageEmbedding(`img:${lostItem.id}`, lostItem.imageUrl),
    getImageEmbedding(`img:${foundItem.id}`, foundItem.imageUrl),
  ]);

  let textScore: number;
  let usedGeminiText = false;
  if (textEmbA.vector && textEmbB.vector) {
    const cos = cosineSimilarity(textEmbA.vector, textEmbB.vector);
    textScore = Math.round(Math.min(100, Math.max(0, cos * 112)));
    usedGeminiText = true;
  } else {
    textScore = Math.round(tokenCosineSimilarity(lostText, foundText) * 100);
  }

  let imageScore: number;
  let usedGeminiImage = false;
  if (imgEmbA.vector && imgEmbB.vector) {
    const cos = cosineSimilarity(imgEmbA.vector, imgEmbB.vector);
    imageScore = Math.round(Math.min(100, Math.max(0, cos * 106)));
    usedGeminiImage = true;
  } else {
    imageScore = computeFallbackImageScore(lostItem, foundItem);
  }

  const distanceKm = haversineDistanceKm(
    lostItem.latitude,
    lostItem.longitude,
    foundItem.latitude,
    foundItem.longitude,
  );
  const locationScore = Math.round(100 * Math.exp(-distanceKm / 5.0));
  const dateScore = computeDateScore(lostItem.dateOccurred, foundItem.dateOccurred);
  const attributeScore = computeAttributeScore(lostItem, foundItem);

  // Exact requested weights: Image 35%, Text 30%, Location 15%, Date 10%, Attributes 10%
  const overallScore = Math.round(
    0.35 * imageScore +
      0.30 * textScore +
      0.15 * locationScore +
      0.10 * dateScore +
      0.10 * attributeScore,
  );

  const engineUsed =
    usedGeminiImage && usedGeminiText
      ? 'Gemini Multimodal Embeddings (gemini-embedding-2) + Haversine'
      : usedGeminiText
      ? 'Gemini Text Embeddings (gemini-embedding-2) + Visual Feature Cosine'
      : 'TF-IDF Text Cosine + Visual/Attribute Cosine + Haversine';

  const explanationEn = `Computed ${overallScore}% overall similarity (Image ${imageScore}%, Text ${textScore}%, Location ${locationScore}% at ${distanceKm} km, Date ${dateScore}%, Attributes ${attributeScore}%). Category "${lostItem.category}" and descriptors share key signals. Similarity scores do not prove ownership—manual verification is required.`;

  const explanationTa = `மொத்த ஒற்றுமை மதிப்பெண் ${overallScore}% (படம் ${imageScore}%, உரை ${textScore}%, இடம் ${locationScore}% [${distanceKm} கி.மீ], தேதி ${dateScore}%, பண்புகள் ${attributeScore}%). "${lostItem.category}" வகையும் விவரங்களும் ஒத்துப்போகின்றன. இது ஒற்றுமை அளவீடு மட்டுமே; உரிமையை நிரூபிக்க நேரடி சரிபார்ப்பு அவசியம்.`;

  return {
    id: `match_${lostItem.id}_${foundItem.id}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120),
    lostItemId: lostItem.id,
    foundItemId: foundItem.id,
    lostOwnerUid: lostItem.reporterUid,
    foundOwnerUid: foundItem.reporterUid,
    overallScore,
    imageScore,
    textScore,
    locationScore,
    dateScore,
    attributeScore,
    distanceKm,
    explanationEn,
    explanationTa,
    engineUsed,
    status: 'suggested',
    visibility: 'public',
    isDemo: lostItem.isDemo && foundItem.isDemo,
  };
}

export async function findTopMatchesForItem(
  targetItem: ItemReport,
  catalog: ItemReport[],
  topN = 5,
): Promise<MatchRecord[]> {
  const oppositeType = targetItem.type === 'lost' ? 'found' : 'lost';
  const candidates = catalog.filter(
    (item) => item.id !== targetItem.id && item.type === oppositeType && item.status !== 'archived',
  );

  // Fast pre-filter when catalog grows large, keeping same-category + text-relevant top 12
  const targetText = buildItemTextBlob(targetItem);
  const preRanked = candidates
    .map((cand) => ({
      cand,
      quick:
        (cand.category === targetItem.category ? 0.5 : 0) +
        tokenCosineSimilarity(targetText, buildItemTextBlob(cand)),
    }))
    .sort((a, b) => b.quick - a.quick)
    .slice(0, 12)
    .map((x) => x.cand);

  const scored = await Promise.all(
    preRanked.map((cand) =>
      targetItem.type === 'lost' ? scoreItemPair(targetItem, cand) : scoreItemPair(cand, targetItem),
    ),
  );

  return scored
    .filter((m) => m.overallScore >= 42)
    .sort((a, b) => b.overallScore - a.overallScore)
    .slice(0, topN);
}

export async function generateBilingualExplanation(
  lostItem: ItemReport,
  foundItem: ItemReport,
  match: MatchRecord,
): Promise<{ explanationEn: string; explanationTa: string; engineUsed: string }> {
  if (!ai) {
    return {
      explanationEn: match.explanationEn,
      explanationTa: match.explanationTa,
      engineUsed: match.engineUsed,
    };
  }
  try {
    const prompt = `You are the Explainable AI analyst for FindIQ Smart Lost & Found.
Compare these two reports honestly using ONLY the provided data and scores. Never claim certainty of ownership.
Lost Item: "${lostItem.title}" (${lostItem.category}, ${lostItem.brand}, ${lostItem.color}) at "${lostItem.locationName}" on ${lostItem.dateOccurred}. Details: ${lostItem.description}
Found Item: "${foundItem.title}" (${foundItem.category}, ${foundItem.brand}, ${foundItem.color}) at "${foundItem.locationName}" on ${foundItem.dateOccurred}. Details: ${foundItem.description}
Measured Scores: Overall ${match.overallScore}%, Image ${match.imageScore}%, Text ${match.textScore}%, Location ${match.locationScore}% (${match.distanceKm} km apart), Date ${match.dateScore}%, Attributes ${match.attributeScore}%.

Return concise JSON with:
1. "explanationEn": 2-3 clear sentences explaining why the scores align or differ, ending with a reminder that manual ownership verification is required.
2. "explanationTa": Accurate natural Tamil translation of that explanation.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanationEn: { type: Type.STRING },
            explanationTa: { type: Type.STRING },
          },
          required: ['explanationEn', 'explanationTa'],
        },
      },
    });
    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      explanationEn?: string;
      explanationTa?: string;
    };
    if (parsed.explanationEn && parsed.explanationTa) {
      return {
        explanationEn: parsed.explanationEn.slice(0, 780),
        explanationTa: parsed.explanationTa.slice(0, 980),
        engineUsed: `${match.engineUsed} + Gemini 4 XAI`,
      };
    }
  } catch (err) {
    console.warn('Gemini XAI fallback:', err instanceof Error ? err.message : String(err));
  }
  return {
    explanationEn: match.explanationEn,
    explanationTa: match.explanationTa,
    engineUsed: match.engineUsed,
  };
}

export async function extractAttributesWithAI(input: {
  title?: string;
  description: string;
  imageBase64?: string;
  mimeType?: string;
}): Promise<{
  category: ItemCategory;
  brand: string;
  color: string;
  material: string;
  attributes: string[];
  suggestedQuestion: string;
  engine: string;
}> {
  if (ai) {
    try {
      const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];
      if (input.imageBase64 && input.mimeType) {
        parts.push({
          inlineData: {
            data: input.imageBase64,
            mimeType: input.mimeType,
          },
        });
      }
      parts.push({
        text: `Extract structured lost-and-found metadata from this item report.
Title: ${input.title || 'Unspecified'}
Description: ${input.description}
Valid categories: ${ITEM_CATEGORIES.join(', ')}.
Also suggest one privacy-preserving ownership verification question (e.g., asking for a hidden detail, engraving, or card name without revealing it).`,
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              brand: { type: Type.STRING },
              color: { type: Type.STRING },
              material: { type: Type.STRING },
              attributes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              suggestedQuestion: { type: Type.STRING },
            },
            required: ['category', 'brand', 'color', 'material', 'attributes', 'suggestedQuestion'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        category?: string;
        brand?: string;
        color?: string;
        material?: string;
        attributes?: string[];
        suggestedQuestion?: string;
      };
      const matchedCategory = ITEM_CATEGORIES.includes(parsed.category as ItemCategory)
        ? (parsed.category as ItemCategory)
        : 'Accessories';

      return {
        category: matchedCategory,
        brand: (parsed.brand || 'Unbranded').slice(0, 80),
        color: (parsed.color || 'Unspecified').slice(0, 60),
        material: (parsed.material || 'Mixed').slice(0, 60),
        attributes: (parsed.attributes || []).slice(0, 8).map((a) => String(a).slice(0, 50)),
        suggestedQuestion: (
          parsed.suggestedQuestion || 'Describe a unique scuff, mark, or item inside that only the owner knows.'
        ).slice(0, 220),
        engine: 'Gemini 4 Multimodal NLP',
      };
    } catch (err) {
      console.warn('Gemini NLP extraction fallback:', err instanceof Error ? err.message : String(err));
    }
  }

  // Deterministic keyword extraction fallback
  const lower = `${input.title || ''} ${input.description}`.toLowerCase();
  let category: ItemCategory = 'Accessories';
  if (/laptop|macbook|charger|camera|phone|tablet|ipad|pencil/.test(lower)) category = 'Electronics';
  else if (/wallet|card|badge|id|license/.test(lower)) category = 'Wallets & IDs';
  else if (/key|fob|keychain/.test(lower)) category = 'Keys & Access';
  else if (/bag|backpack|luggage|pouch/.test(lower)) category = 'Bags & Luggage';
  else if (/watch|band|fitbit|garmin/.test(lower)) category = 'Wearables';
  else if (/passport|book|document|notebook/.test(lower)) category = 'Documents';
  else if (/headphone|earbud|glass|spectacle|ray-ban/.test(lower)) category = 'Optical & Audio';

  const tokens = tokenize(lower).slice(0, 6);
  return {
    category,
    brand: 'Generic',
    color: /black/.test(lower) ? 'Black' : /blue|navy/.test(lower) ? 'Blue' : /brown|cognac/.test(lower) ? 'Brown' : 'Mixed',
    material: /leather/.test(lower) ? 'Leather' : /aluminum|metal|steel|titanium/.test(lower) ? 'Metal' : 'Composite',
    attributes: tokens,
    suggestedQuestion: 'Name one hidden mark, engraving, or item inside that verifies ownership.',
    engine: 'Deterministic NLP Keyword Extractor',
  };
}

export async function detectDuplicates(
  candidate: ItemReport,
  catalog: ItemReport[],
): Promise<{ duplicates: Array<{ item: ItemReport; similarity: number }> }> {
  const sameType = catalog.filter((i) => i.type === candidate.type && i.id !== candidate.id);
  const candidateBlob = buildItemTextBlob(candidate);
  const candEmb = await getTextEmbedding(`dup:${candidate.id}:${candidate.title}`, candidateBlob);

  const scored: Array<{ item: ItemReport; similarity: number }> = [];
  for (const existing of sameType) {
    const existingBlob = buildItemTextBlob(existing);
    let textSim = 0;
    if (candEmb.vector) {
      const exEmb = await getTextEmbedding(`text:${existing.id}:${existing.title}`, existingBlob);
      textSim = exEmb.vector ? cosineSimilarity(candEmb.vector, exEmb.vector) : tokenCosineSimilarity(candidateBlob, existingBlob);
    } else {
      textSim = tokenCosineSimilarity(candidateBlob, existingBlob);
    }
    const dist = haversineDistanceKm(candidate.latitude, candidate.longitude, existing.latitude, existing.longitude);
    const locSim = Math.exp(-dist / 3);
    const combined = Math.round((0.75 * textSim + 0.25 * locSim) * 100);
    if (combined >= 72) {
      scored.push({ item: existing, similarity: combined });
    }
  }
  return { duplicates: scored.sort((a, b) => b.similarity - a.similarity).slice(0, 3) };
}

export async function semanticAndVisualSearch(
  input: {
    queryText?: string;
    imageBase64?: string;
    mimeType?: string;
    catalog: ItemReport[];
  },
): Promise<{ results: SearchResultItem[]; engineUsed: string }> {
  const { queryText = '', imageBase64, mimeType, catalog } = input;
  let queryTextVec: number[] | null = null;
  let queryImgVec: number[] | null = null;
  let engineUsed = 'Semantic Token & Attribute Ranking';

  if (ai && queryText.trim()) {
    try {
      const res = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: [queryText.trim()],
      });
      queryTextVec = res.embeddings?.[0]?.values ?? null;
      if (queryTextVec) engineUsed = 'Gemini Semantic Embeddings (gemini-embedding-2)';
    } catch (err) {
      console.warn('Search text embedding fallback:', err instanceof Error ? err.message : String(err));
    }
  }

  if (ai && imageBase64 && mimeType) {
    try {
      const res = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: [{ inlineData: { data: imageBase64, mimeType } }],
      });
      queryImgVec = res.embeddings?.[0]?.values ?? null;
      if (queryImgVec) {
        engineUsed = queryTextVec
          ? 'Gemini Multimodal Image + Text Embeddings (gemini-embedding-2)'
          : 'Gemini Visual Image Embeddings (gemini-embedding-2)';
      }
    } catch (err) {
      console.warn('Search image embedding fallback:', err instanceof Error ? err.message : String(err));
    }
  }

  const results: SearchResultItem[] = [];
  for (const item of catalog) {
    const matchedDimensions: string[] = [];
    let tSim = 0;
    let iSim = 0;

    if (queryText.trim()) {
      const itemBlob = buildItemTextBlob(item);
      if (queryTextVec) {
        const itemEmb = await getTextEmbedding(`text:${item.id}:${item.title}`, itemBlob);
        if (itemEmb.vector) {
          tSim = cosineSimilarity(queryTextVec, itemEmb.vector);
          matchedDimensions.push('Semantic Text Vector');
        } else {
          tSim = tokenCosineSimilarity(queryText, itemBlob);
          matchedDimensions.push('Keyword Overlap');
        }
      } else {
        tSim = tokenCosineSimilarity(queryText, itemBlob);
        matchedDimensions.push('Keyword Overlap');
      }
    }

    if (queryImgVec) {
      const itemImgEmb = await getImageEmbedding(`img:${item.id}`, item.imageUrl);
      if (itemImgEmb.vector) {
        iSim = cosineSimilarity(queryImgVec, itemImgEmb.vector);
        matchedDimensions.push('Visual Image Embedding');
      } else {
        // Text fallback if catalog item uses SVG illustration
        iSim = 0.35;
      }
    }

    let finalScore = 0;
    if (queryTextVec && queryImgVec) finalScore = Math.round((0.55 * iSim + 0.45 * tSim) * 100);
    else if (queryImgVec) finalScore = Math.round(iSim * 100);
    else finalScore = Math.round(Math.min(100, tSim * 118));

    if (finalScore >= 25 || (!queryText.trim() && !queryImgVec)) {
      results.push({
        item,
        similarityScore: finalScore,
        matchedDimensions,
      });
    }
  }

  return {
    results: results.sort((a, b) => b.similarityScore - a.similarityScore),
    engineUsed,
  };
}

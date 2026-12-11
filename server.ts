import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { SYNTHETIC_ITEMS, INITIAL_DEMO_MATCHES } from './src/data/syntheticDataset.ts';
import {
  detectDuplicates,
  extractAttributesWithAI,
  findTopMatchesForItem,
  generateBilingualExplanation,
  semanticAndVisualSearch,
} from './src/server/aiEngine.ts';
import type { ItemReport, MatchRecord } from './src/types/findiq.ts';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      aiEngineConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/dataset', (_req, res) => {
    res.json({
      items: SYNTHETIC_ITEMS,
      matches: INITIAL_DEMO_MATCHES,
      aiEngineConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/ai/extract-attributes', async (req, res) => {
    try {
      const { title, description, imageBase64, mimeType } = req.body ?? {};
      if (typeof description !== 'string' || description.trim().length < 5) {
        res.status(400).json({ error: 'Description of at least 5 characters is required.' });
        return;
      }
      const extracted = await extractAttributesWithAI({
        title: typeof title === 'string' ? title : '',
        description: description.slice(0, 1500),
        imageBase64: typeof imageBase64 === 'string' ? imageBase64 : undefined,
        mimeType: typeof mimeType === 'string' ? mimeType : undefined,
      });
      res.json(extracted);
    } catch (error) {
      console.error('Extract attributes failed:', error);
      res.status(500).json({ error: 'Failed to analyze item attributes.' });
    }
  });

  app.post('/api/ai/check-duplicates', async (req, res) => {
    try {
      const { candidate, catalog } = req.body ?? {};
      if (!candidate || typeof candidate.title !== 'string') {
        res.status(400).json({ error: 'Valid candidate item is required.' });
        return;
      }
      const pool: ItemReport[] = Array.isArray(catalog) && catalog.length > 0 ? catalog : SYNTHETIC_ITEMS;
      const result = await detectDuplicates(candidate as ItemReport, pool);
      res.json(result);
    } catch (error) {
      console.error('Duplicate check failed:', error);
      res.status(500).json({ error: 'Failed to check duplicate reports.' });
    }
  });

  app.post('/api/ai/match', async (req, res) => {
    try {
      const { targetItem, catalog } = req.body ?? {};
      if (!targetItem || typeof targetItem.id !== 'string') {
        res.status(400).json({ error: 'Valid target item is required.' });
        return;
      }
      const pool: ItemReport[] = Array.isArray(catalog) && catalog.length > 0 ? catalog : SYNTHETIC_ITEMS;
      const matches = await findTopMatchesForItem(targetItem as ItemReport, pool, 6);
      res.json({ matches });
    } catch (error) {
      console.error('AI matching failed:', error);
      res.status(500).json({ error: 'Failed to compute AI similarity matches.' });
    }
  });

  app.post('/api/ai/explain-match', async (req, res) => {
    try {
      const { lostItem, foundItem, match } = req.body ?? {};
      if (!lostItem || !foundItem || !match) {
        res.status(400).json({ error: 'lostItem, foundItem, and match are required.' });
        return;
      }
      const explanation = await generateBilingualExplanation(
        lostItem as ItemReport,
        foundItem as ItemReport,
        match as MatchRecord,
      );
      res.json(explanation);
    } catch (error) {
      console.error('Explain match failed:', error);
      res.status(500).json({ error: 'Failed to generate match explanation.' });
    }
  });

  app.post('/api/ai/search', async (req, res) => {
    try {
      const { queryText, imageBase64, mimeType, catalog } = req.body ?? {};
      const pool: ItemReport[] = Array.isArray(catalog) && catalog.length > 0 ? catalog : SYNTHETIC_ITEMS;
      const searchResult = await semanticAndVisualSearch({
        queryText: typeof queryText === 'string' ? queryText : '',
        imageBase64: typeof imageBase64 === 'string' ? imageBase64 : undefined,
        mimeType: typeof mimeType === 'string' ? mimeType : undefined,
        catalog: pool,
      });
      res.json(searchResult);
    } catch (error) {
      console.error('Semantic search failed:', error);
      res.status(500).json({ error: 'Failed to execute semantic search.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FindIQ server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

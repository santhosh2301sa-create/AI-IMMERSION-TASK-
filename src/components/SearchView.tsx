import React, { useMemo, useState } from 'react';
import { Image as ImageIcon, Loader2, QrCode, Search, X } from 'lucide-react';
import { ITEM_CATEGORIES } from '../data/syntheticDataset.ts';
import { useFindIQ } from '../lib/store.tsx';
import type { ItemReport, SearchResultItem } from '../types/findiq.ts';
import { QrShareModal } from './QrShareModal.tsx';

export function SearchView() {
  const { items, t, showToast } = useFindIQ();

  const [queryText, setQueryText] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [dateFrom, setDateFrom] = useState('');
  const [queryImagePreview, setQueryImagePreview] = useState<string | null>(null);
  const [queryImageBase64, setQueryImageBase64] = useState<string | undefined>(undefined);

  const [searching, setSearching] = useState(false);
  const [aiResults, setAiResults] = useState<SearchResultItem[] | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>('');
  const [qrItem, setQrItem] = useState<ItemReport | null>(null);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 512 / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setQueryImagePreview(dataUrl);
        setQueryImageBase64(dataUrl.split(',')[1]);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const runSemanticSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!queryText.trim() && !queryImageBase64) {
      setAiResults(null);
      setEngineLabel('');
      return;
    }
    setSearching(true);
    try {
      const res = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: queryText.trim(),
          imageBase64: queryImageBase64,
          mimeType: queryImageBase64 ? 'image/jpeg' : undefined,
          catalog: items,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { results: SearchResultItem[]; engineUsed: string };
        setAiResults(data.results);
        setEngineLabel(data.engineUsed);
        showToast(`Ranked ${data.results.length} matching report(s).`);
      }
    } catch {
      showToast('Search failed; falling back to local filtering.');
    } finally {
      setSearching(false);
    }
  };

  const displayList = useMemo(() => {
    const base: Array<{ item: ItemReport; score?: number; dims?: string[] }> = aiResults
      ? aiResults.map((r) => ({ item: r.item, score: r.similarityScore, dims: r.matchedDimensions }))
      : items.map((item) => ({ item }));

    return base.filter(({ item }) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (dateFrom && item.dateOccurred < dateFrom) return false;
      if (!aiResults && queryText.trim()) {
        const q = queryText.toLowerCase();
        const blob = `${item.title} ${item.description} ${item.brand} ${item.color} ${item.locationName}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }, [aiResults, items, typeFilter, categoryFilter, statusFilter, dateFrom, queryText]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">{t.sidebarSearch}</h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Combine semantic natural-language search, visual photo upload, and multi-attribute filters.
        </p>
      </div>

      {/* Semantic + Image Search Bar */}
      <form
        onSubmit={runSemanticSearch}
        className="bg-[#0C152B] border border-slate-800 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#060B18] border border-slate-700 focus:border-cyan-500 focus:outline-none text-sm text-white"
            />
          </div>

          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 hover:border-cyan-500/50 bg-[#060B18] text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap shrink-0">
            <ImageIcon className="w-4 h-4 text-cyan-400" />
            {t.uploadQueryImage}
            <input type="file" accept="image/*" onChange={handleImagePick} className="sr-only" />
          </label>

          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {searching && <Loader2 className="w-4 h-4 animate-spin" />}
            {t.runAiSearch}
          </button>
        </div>

        {queryImagePreview && (
          <div className="flex items-center gap-3 bg-[#060B18] border border-slate-800 rounded-lg p-2.5 w-fit">
            <img
              src={queryImagePreview}
              alt="Query preview"
              className="w-12 h-12 rounded object-cover"
            />
            <span className="text-xs text-cyan-300">Visual query image ready</span>
            <button
              type="button"
              onClick={() => {
                setQueryImagePreview(null);
                setQueryImageBase64(undefined);
              }}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Advanced Filter Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex items-center gap-1 p-1 bg-[#060B18] border border-slate-800 rounded-lg">
            {(['all', 'lost', 'found'] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setTypeFilter(tp)}
                className={`flex-1 py-1 text-xs font-medium rounded capitalize cursor-pointer ${
                  typeFilter === tp ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tp}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-xs text-white"
          >
            <option value="All">All Categories</option>
            {ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-xs text-white"
          >
            <option value="All">All Statuses</option>
            <option value="open">Open</option>
            <option value="matched">Matched</option>
            <option value="verifying">Verifying</option>
            <option value="recovered">Recovered</option>
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-xs font-mono text-white"
            aria-label="Filter from date"
          />
        </div>

        {engineLabel && (
          <div className="flex items-center justify-between text-xs text-cyan-400 pt-1">
            <span>Ranked by: {engineLabel}</span>
            <button
              type="button"
              onClick={() => {
                setAiResults(null);
                setEngineLabel('');
                setQueryText('');
                setQueryImagePreview(null);
                setQueryImageBase64(undefined);
              }}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              Reset AI Ranking
            </button>
          </div>
        )}
      </form>

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayList.map(({ item, score, dims }) => (
          <div
            key={item.id}
            className="bg-[#0C152B] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
          >
            <div className="aspect-[4/3] bg-[#060B18] overflow-hidden relative">
              <img
                src={item.imageUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={item.type === 'lost' ? 'text-amber-400 font-semibold uppercase' : 'text-cyan-400 font-semibold uppercase'}>
                    {item.type} · {item.category}
                  </span>
                  {typeof score === 'number' && (
                    <span className="font-mono font-bold text-cyan-300 tabular-nums">
                      {score}% match
                    </span>
                  )}
                </div>
                <h3 className="text-base font-semibold text-white mt-1 line-clamp-1">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                {dims && dims.length > 0 && (
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Signals: {dims.join(' · ')}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400 truncate">{item.locationName}</span>
                <button
                  onClick={() => setQrItem(item)}
                  className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 shrink-0 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  QR
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {displayList.length === 0 && (
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-12 text-center text-sm text-slate-400">
          No items match your active search or filter criteria.
        </div>
      )}

      <QrShareModal item={qrItem} onClose={() => setQrItem(null)} />
    </div>
  );
}

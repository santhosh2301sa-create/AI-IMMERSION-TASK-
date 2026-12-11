import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, PlusCircle, QrCode, Search } from 'lucide-react';
import { useFindIQ } from '../lib/store.tsx';
import type { ItemReport } from '../types/findiq.ts';
import { QrShareModal } from './QrShareModal.tsx';

export function DashboardView() {
  const { items, matches, claims, setActiveTab, setSelectedMatchId, t } = useFindIQ();
  const [qrItem, setQrItem] = useState<ItemReport | null>(null);

  const stats = useMemo(() => {
    const lost = items.filter((i) => i.type === 'lost').length;
    const found = items.filter((i) => i.type === 'found').length;
    const recovered = items.filter((i) => i.status === 'recovered').length;
    const activeMatches = matches.filter((m) => m.status !== 'dismissed').length;
    const pendingClaims = claims.filter((c) => c.status === 'pending').length;
    return { lost, found, recovered, activeMatches, pendingClaims };
  }, [items, matches, claims]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, { category: string; lost: number; found: number }>();
    for (const item of items) {
      const existing = map.get(item.category) || {
        category: item.category.split(' ')[0],
        lost: 0,
        found: 0,
      };
      if (item.type === 'lost') existing.lost += 1;
      else existing.found += 1;
      map.set(item.category, existing);
    }
    return Array.from(map.values());
  }, [items]);

  const topMatches = matches.filter((m) => m.status !== 'dismissed').slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Header Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {t.sidebarDashboard}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Live operational overview computed directly from reported items, matches, and verification claims.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setActiveTab('report-lost')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            {t.sidebarReportLost}
          </button>
          <button
            onClick={() => setActiveTab('report-found')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0C152B] border border-slate-700 hover:border-cyan-500/50 text-xs sm:text-sm font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-cyan-400" />
            {t.sidebarReportFound}
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0C152B] border border-slate-700 hover:border-slate-500 text-xs sm:text-sm font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4 text-slate-400" />
            {t.sidebarSearch}
          </button>
        </div>
      </div>

      {/* Live KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">{t.totalReports}</p>
          <p className="text-2xl font-bold text-white font-mono tabular-nums mt-1">
            {items.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {stats.lost} Lost · {stats.found} Found
          </p>
        </div>
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">{t.activeMatches}</p>
          <p className="text-2xl font-bold text-cyan-400 font-mono tabular-nums mt-1">
            {stats.activeMatches}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            35% Img · 30% Text · 15% Geo
          </p>
        </div>
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">{t.pendingVerification}</p>
          <p className="text-2xl font-bold text-amber-400 font-mono tabular-nums mt-1">
            {stats.pendingClaims}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Manual verification required
          </p>
        </div>
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">{t.recoveredItems}</p>
          <p className="text-2xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
            {stats.recovered}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {items.length > 0 ? Math.round((stats.recovered / items.length) * 100) : 0}% of total reports
          </p>
        </div>
      </div>

      {/* Category Distribution + Priority Matches */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#0C152B] border border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">
              Reports by Category (Lost vs. Found)
            </h2>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {items.length} records
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="category" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="lost" name="Lost" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="found" name="Found" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0C152B] border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">
                Top AI-Matched Pairs
              </h2>
              <button
                onClick={() => setActiveTab('matches')}
                className="text-xs text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 cursor-pointer"
              >
                View all
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-slate-800/80">
              {topMatches.map((m) => {
                const lost = items.find((i) => i.id === m.lostItemId);
                const found = items.find((i) => i.id === m.foundItemId);
                if (!lost || !found) return null;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      setSelectedMatchId(m.id);
                      setActiveTab('matches');
                    }}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-800/30 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {lost.title}
                      </p>
                      <p className="text-xs text-slate-400 truncate">
                        Matched with: {found.title} · {m.distanceKm} km
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="text-sm font-bold font-mono tabular-nums text-cyan-400">
                        {m.overallScore}%
                      </span>
                      <p className="text-[11px] text-slate-500 capitalize">{m.status}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 pt-3 border-t border-slate-800/80">
            {t.similarityDisclaimer}
          </p>
        </div>
      </div>

      {/* Recent Reports Table */}
      <div className="bg-[#0C152B] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Recent Lost &amp; Found Registry</h2>
          <button
            onClick={() => setActiveTab('search')}
            className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
          >
            Filter &amp; Search All
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-5 font-medium">Item</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Location</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {items.slice(0, 8).map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/25 transition-colors">
                  <td className="py-3 px-5 font-medium text-white max-w-[240px] truncate">
                    {item.title}
                  </td>
                  <td className="py-3 px-4 text-xs uppercase font-semibold">
                    <span className={item.type === 'lost' ? 'text-amber-400' : 'text-cyan-400'}>
                      {item.type}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300">{item.category}</td>
                  <td className="py-3 px-4 text-xs text-slate-400 max-w-[200px] truncate">
                    {item.locationName}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-400">
                    {item.dateOccurred}
                  </td>
                  <td className="py-3 px-4 text-xs capitalize text-slate-300">{item.status}</td>
                  <td className="py-3 px-5 text-right">
                    <button
                      onClick={() => setQrItem(item)}
                      className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      QR
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <QrShareModal item={qrItem} onClose={() => setQrItem(null)} />
    </div>
  );
}

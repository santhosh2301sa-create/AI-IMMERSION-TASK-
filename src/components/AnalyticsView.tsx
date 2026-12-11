import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { useFindIQ } from '../lib/store.tsx';

export function AnalyticsView() {
  const { items, matches, claims, showToast, t } = useFindIQ();

  const statusData = useMemo(() => {
    const counts = { open: 0, matched: 0, verifying: 0, recovered: 0 };
    for (const item of items) {
      if (item.status in counts) {
        counts[item.status as keyof typeof counts] += 1;
      }
    }
    return [
      { name: 'Open', value: counts.open, color: '#64748B' },
      { name: 'Matched', value: counts.matched, color: '#38BDF8' },
      { name: 'Verifying', value: counts.verifying, color: '#F59E0B' },
      { name: 'Recovered', value: counts.recovered, color: '#10B981' },
    ];
  }, [items]);

  const timelineData = useMemo(() => {
    const byDate = new Map<string, { date: string; reported: number; recovered: number }>();
    for (const item of items) {
      const entry = byDate.get(item.dateOccurred) || {
        date: item.dateOccurred,
        reported: 0,
        recovered: 0,
      };
      entry.reported += 1;
      if (item.status === 'recovered') entry.recovered += 1;
      byDate.set(item.dateOccurred, entry);
    }
    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [items]);

  const scoreBuckets = useMemo(() => {
    const buckets = [
      { range: '40–69%', count: 0 },
      { range: '70–84%', count: 0 },
      { range: '85–94%', count: 0 },
      { range: '95–100%', count: 0 },
    ];
    for (const m of matches.filter((x) => x.status !== 'dismissed')) {
      if (m.overallScore >= 95) buckets[3].count += 1;
      else if (m.overallScore >= 85) buckets[2].count += 1;
      else if (m.overallScore >= 70) buckets[1].count += 1;
      else buckets[0].count += 1;
    }
    return buckets;
  }, [matches]);

  const avgMatchScore = useMemo(() => {
    const active = matches.filter((m) => m.status !== 'dismissed');
    if (!active.length) return 0;
    const sum = active.reduce((acc, m) => acc + m.overallScore, 0);
    return Math.round(sum / active.length);
  }, [matches]);

  const exportCsv = () => {
    const headers = [
      'ID',
      'Type',
      'Title',
      'Category',
      'Brand',
      'Color',
      'Location',
      'Latitude',
      'Longitude',
      'Date',
      'Status',
    ];
    const escapeCell = (val: string | number) => {
      const s = String(val ?? '');
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = items.map((i) =>
      [
        i.id,
        i.type,
        i.title,
        i.category,
        i.brand,
        i.color,
        i.locationName,
        i.latitude,
        i.longitude,
        i.dateOccurred,
        i.status,
      ]
        .map(escapeCell)
        .join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `findiq_reports_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${items.length} sanitized item records to CSV.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {t.sidebarAnalytics}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Real-time metrics computed strictly from active dataset records—zero hardcoded or simulated statistics.
          </p>
        </div>

        <button
          onClick={exportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          {t.exportCsv}
        </button>
      </div>

      {/* Live Computed Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Catalog Size</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-white mt-1">
            {items.length}
          </p>
        </div>
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Mean Match Similarity</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-cyan-400 mt-1">
            {avgMatchScore}%
          </p>
        </div>
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Verified Claims</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
            {claims.filter((c) => c.status === 'approved' || c.status === 'recovered').length}
          </p>
        </div>
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-400">Recovery Rate</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-white mt-1">
            {items.length > 0
              ? Math.round((items.filter((i) => i.status === 'recovered').length / items.length) * 100)
              : 0}
            %
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <h2 className="text-base font-semibold text-white mb-4">
            Reports &amp; Recoveries Over Time
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="date" stroke="#94A3B8" fontSize={11} />
                <YAxis stroke="#94A3B8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#F1F5F9',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="reported"
                  name="Reports"
                  stroke="#38BDF8"
                  fill="#0EA5E9"
                  fillOpacity={0.2}
                />
                <Area
                  type="monotone"
                  dataKey="recovered"
                  name="Recovered"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.25}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#0C152B] border border-slate-800 rounded-xl p-5">
          <h2 className="text-base font-semibold text-white mb-4">
            Lifecycle Status Distribution
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {statusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#F1F5F9',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Similarity Score Distribution */}
      <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-5">
        <h2 className="text-base font-semibold text-white mb-4">
          Measured AI Match Score Distribution
        </h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={scoreBuckets} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
              <XAxis dataKey="range" stroke="#94A3B8" fontSize={12} />
              <YAxis stroke="#94A3B8" fontSize={12} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  borderColor: '#334155',
                  borderRadius: '8px',
                  color: '#F1F5F9',
                }}
              />
              <Bar dataKey="count" name="Matched Pairs" fill="#2563EB" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

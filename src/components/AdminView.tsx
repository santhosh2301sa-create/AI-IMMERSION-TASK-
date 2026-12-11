import { useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useFindIQ } from '../lib/store.tsx';
import type { ItemReport } from '../types/findiq.ts';

export function AdminView() {
  const {
    items,
    claims,
    isAdmin,
    user,
    aiEngineConfigured,
    updateItemStatusAdmin,
    setActiveTab,
    t,
  } = useFindIQ();
  const [filterStatus, setFilterStatus] = useState<'all' | ItemReport['status']>('all');

  const filteredItems = items.filter((i) =>
    filterStatus === 'all' ? true : i.status === filterStatus,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {t.sidebarAdmin}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Moderate reports, inspect AI engine status, and oversee manual ownership verification.
          </p>
        </div>

        <div className="text-xs px-3.5 py-2 rounded-lg border border-slate-800 bg-[#0C152B] flex items-center gap-2">
          {isAdmin ? (
            <>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-emerald-300 font-medium">Verified Admin ({user?.email})</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4 text-amber-400" />
              <span className="text-amber-200">
                Preview Moderation Mode (sign in as admin for live Firestore enforcement)
              </span>
            </>
          )}
        </div>
      </div>

      {/* Engine & Architecture Disclosure */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-400">Live AI Matching Engine</p>
          <p className="text-sm font-semibold text-white mt-1">
            {aiEngineConfigured
              ? 'Gemini Multimodal Embeddings (gemini-embedding-2)'
              : 'Deterministic TF-IDF + Visual/Haversine Fallback'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Reference FastAPI + CLIP + SentenceTransformers suite in /backend_python
          </p>
        </div>
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-4">
          <p className="text-xs text-slate-400">Database &amp; PII Isolation</p>
          <p className="text-sm font-semibold text-white mt-1">
            Firebase Firestore + Private Subcollections
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Contact details isolated under /items/&#123;id&#125;/private/contact
          </p>
        </div>
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <p className="text-xs text-slate-400">Pending Ownership Claims</p>
            <p className="text-xl font-bold font-mono tabular-nums text-amber-400 mt-1">
              {claims.filter((c) => c.status === 'pending').length}
            </p>
          </div>
          <button
            onClick={() => setActiveTab('verification')}
            className="text-xs text-cyan-400 hover:text-cyan-300 text-left mt-2 cursor-pointer"
          >
            Review Verification Queue →
          </button>
        </div>
      </div>

      {/* Moderation Table */}
      <div className="bg-[#0C152B] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-white">
            All Reports ({filteredItems.length})
          </h2>
          <div className="flex items-center gap-1 p-1 bg-[#060B18] border border-slate-800 rounded-lg">
            {(['all', 'open', 'matched', 'verifying', 'recovered', 'archived'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded capitalize cursor-pointer ${
                  filterStatus === st ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-5 font-medium">ID</th>
                <th className="py-3 px-4 font-medium">Title</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Reporter</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/25">
                  <td className="py-3 px-5 font-mono text-slate-400">{item.id}</td>
                  <td className="py-3 px-4 font-medium text-white max-w-[240px] truncate">
                    {item.title}
                  </td>
                  <td className="py-3 px-4 uppercase font-semibold">
                    <span className={item.type === 'lost' ? 'text-amber-400' : 'text-cyan-400'}>
                      {item.type}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-300">{item.reporterAlias}</td>
                  <td className="py-3 px-4 capitalize text-slate-300">{item.status}</td>
                  <td className="py-3 px-5 text-right">
                    <select
                      value={item.status}
                      onChange={(e) =>
                        void updateItemStatusAdmin(item.id, e.target.value as ItemReport['status'])
                      }
                      className="px-2.5 py-1 rounded bg-[#060B18] border border-slate-700 text-xs text-white"
                      aria-label={`Change status for ${item.title}`}
                    >
                      <option value="open">Open</option>
                      <option value="matched">Matched</option>
                      <option value="verifying">Verifying</option>
                      <option value="recovered">Recovered</option>
                      <option value="archived">Archived</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

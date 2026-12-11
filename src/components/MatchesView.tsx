import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Loader2, QrCode, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { useFindIQ } from '../lib/store.tsx';
import type { ItemReport, MatchRecord } from '../types/findiq.ts';
import { QrShareModal } from './QrShareModal.tsx';

export function MatchesView() {
  const {
    items,
    matches,
    selectedMatchId,
    setSelectedMatchId,
    runMatchExplanation,
    submitOwnershipClaim,
    dismissMatch,
    setActiveTab,
    lang,
    t,
  } = useFindIQ();

  const [statusFilter, setStatusFilter] = useState<'all' | 'suggested' | 'verifying' | 'recovered'>('all');
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [claimModalMatch, setClaimModalMatch] = useState<MatchRecord | null>(null);
  const [verificationAnswer, setVerificationAnswer] = useState('');
  const [proofDescription, setProofDescription] = useState('');
  const [submittingClaim, setSubmittingClaim] = useState(false);
  const [qrItem, setQrItem] = useState<ItemReport | null>(null);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (m.status === 'dismissed') return false;
      if (statusFilter === 'all') return true;
      return m.status === statusFilter;
    });
  }, [matches, statusFilter]);

  const activeMatch =
    filteredMatches.find((m) => m.id === selectedMatchId) || filteredMatches[0] || null;

  const lostItem = activeMatch ? items.find((i) => i.id === activeMatch.lostItemId) : null;
  const foundItem = activeMatch ? items.find((i) => i.id === activeMatch.foundItemId) : null;

  const handleExplain = async (match: MatchRecord) => {
    setExplainingId(match.id);
    try {
      await runMatchExplanation(match);
    } finally {
      setExplainingId(null);
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimModalMatch || !verificationAnswer.trim() || !proofDescription.trim()) return;
    setSubmittingClaim(true);
    try {
      await submitOwnershipClaim({
        match: claimModalMatch,
        verificationAnswer: verificationAnswer.trim(),
        proofDescription: proofDescription.trim(),
      });
      setClaimModalMatch(null);
      setVerificationAnswer('');
      setProofDescription('');
      setActiveTab('verification');
    } finally {
      setSubmittingClaim(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {t.sidebarMatches}
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {t.similarityDisclaimer}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0C152B] border border-slate-800 rounded-lg">
          {(['all', 'suggested', 'verifying', 'recovered'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Candidate Match Queue */}
        <div className="lg:col-span-4 bg-[#0C152B] border border-slate-800 rounded-xl divide-y divide-slate-800/80 max-h-[680px] overflow-y-auto">
          {filteredMatches.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-400">
              No matches in this filter state.
            </div>
          ) : (
            filteredMatches.map((m) => {
              const l = items.find((i) => i.id === m.lostItemId);
              const f = items.find((i) => i.id === m.foundItemId);
              if (!l || !f) return null;
              const isSelected = activeMatch?.id === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedMatchId(m.id)}
                  className={`w-full p-4 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-blue-600/15' : 'hover:bg-slate-800/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-cyan-400 capitalize">
                      {m.status} · {m.distanceKm} km
                    </span>
                    <span className="text-base font-bold font-mono tabular-nums text-white">
                      {m.overallScore}%
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-white mt-1 truncate">{l.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">vs. {f.title}</p>
                </button>
              );
            })
          )}
        </div>

        {/* Side-by-Side Comparison & Breakdown */}
        <div className="lg:col-span-8 space-y-5">
          {activeMatch && lostItem && foundItem ? (
            <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <p className="text-xs text-cyan-400 font-medium">{t.sideBySideCompare}</p>
                  <h2 className="text-lg font-bold text-white mt-0.5">
                    {lostItem.category} · {activeMatch.distanceKm} km {t.distanceLabel}
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Engine: {activeMatch.engineUsed}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Weighted Match</p>
                    <p className="text-3xl font-bold font-mono tabular-nums text-cyan-400">
                      {activeMatch.overallScore}%
                    </p>
                  </div>
                </div>
              </div>

              {/* Side-by-Side Photography */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {[
                  { label: 'Lost Report', item: lostItem, accent: 'text-amber-400' },
                  { label: 'Found Report', item: foundItem, accent: 'text-cyan-400' },
                ].map(({ label, item, accent }) => (
                  <div key={item.id} className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className={`font-semibold uppercase ${accent}`}>{label}</span>
                      <button
                        onClick={() => setQrItem(item)}
                        className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-400 cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        {t.shareQr}
                      </button>
                    </div>
                    <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-700/80 bg-[#060B18]">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-3">
                        {item.description}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-2">
                        {item.locationName} · <span className="font-mono">{item.dateOccurred}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Animated 5-Signal Score Breakdown */}
              <div className="bg-[#060B18] border border-slate-800/90 rounded-xl p-5 space-y-3">
                {[
                  { label: t.weightImage, score: activeMatch.imageScore, bar: 'bg-cyan-400' },
                  { label: t.weightText, score: activeMatch.textScore, bar: 'bg-blue-500' },
                  { label: t.weightLocation, score: activeMatch.locationScore, bar: 'bg-sky-400' },
                  { label: t.weightDate, score: activeMatch.dateScore, bar: 'bg-indigo-400' },
                  { label: t.weightAttributes, score: activeMatch.attributeScore, bar: 'bg-emerald-400' },
                ].map((metric) => (
                  <div key={metric.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">{metric.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-white">
                        {metric.score}%
                      </span>
                    </div>
                    <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                      <motion.div
                        key={`${activeMatch.id}-${metric.label}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${metric.score}%` }}
                        transition={{ duration: 0.45, ease: 'easeOut' }}
                        className={`h-full ${metric.bar} rounded-full`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Bilingual Explainable AI Box */}
              <div className="bg-[#060B18] border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <span className="text-xs font-semibold text-cyan-400">
                    Explainable AI Rationale ({lang === 'ta' ? 'தமிழ்' : 'English'})
                  </span>
                  <button
                    disabled={explainingId === activeMatch.id}
                    onClick={() => void handleExplain(activeMatch)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 hover:bg-cyan-500/25 text-xs font-medium text-cyan-300 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {explainingId === activeMatch.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {t.explainWithAi}
                  </button>
                </div>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {lang === 'ta' ? activeMatch.explanationTa : activeMatch.explanationEn}
                </p>
              </div>

              {/* Action Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  onClick={() => void dismissMatch(activeMatch.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-red-500/50 text-xs font-medium text-slate-300 hover:text-red-300 transition-colors cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  Not a Match
                </button>

                {activeMatch.status !== 'recovered' && (
                  <button
                    onClick={() => setClaimModalMatch(activeMatch)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {t.verifyOwnership}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-12 text-center text-sm text-slate-400">
              Select a candidate pair on the left to inspect its visual and multimodal score breakdown.
            </div>
          )}
        </div>
      </div>

      {/* Ownership Verification Claim Modal */}
      {claimModalMatch && foundItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setClaimModalMatch(null)}
        >
          <form
            onSubmit={handleSubmitClaim}
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full bg-[#0C152B] border border-slate-700 rounded-2xl p-6 space-y-4"
          >
            <h3 className="text-lg font-bold text-white">
              Privacy-Preserving Ownership Verification
            </h3>
            <p className="text-xs text-slate-400">
              Answer the finder&apos;s verification prompt accurately. Personal contact details remain hidden until manual review approves your claim.
            </p>
            <div className="bg-[#060B18] border border-slate-800 rounded-lg p-3.5 text-sm text-cyan-300">
              Prompt: {foundItem.verificationQuestion}
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Your Verification Answer *
              </label>
              <input
                type="text"
                required
                value={verificationAnswer}
                onChange={(e) => setVerificationAnswer(e.target.value)}
                placeholder="Provide the exact hidden detail or identifier..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">
                Additional Proof / Receipt / Serial Reference *
              </label>
              <textarea
                rows={3}
                required
                value={proofDescription}
                onChange={(e) => setProofDescription(e.target.value)}
                placeholder="e.g., Original invoice serial ending 8821, or ready to unlock device in person..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setClaimModalMatch(null)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-sm text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingClaim}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {submittingClaim && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit Verification Claim
              </button>
            </div>
          </form>
        </div>
      )}

      <QrShareModal item={qrItem} onClose={() => setQrItem(null)} />
    </div>
  );
}

import { useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck, XCircle } from 'lucide-react';
import { useFindIQ } from '../lib/store.tsx';

export function VerificationView() {
  const { claims, items, updateClaimDecision, t } = useFindIQ();
  const [notesByClaim, setNotesByClaim] = useState<Record<string, string>>({});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          {t.sidebarVerification}
        </h1>
        <p className="text-sm text-slate-400 mt-0.5">
          Manual ownership verification queue and secure PIN recovery tracking. Contact details stay protected until approval.
        </p>
      </div>

      <div className="space-y-4">
        {claims.length === 0 ? (
          <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-10 text-center text-sm text-slate-400">
            No ownership verification claims submitted yet. Open AI Matches to submit a verification claim.
          </div>
        ) : (
          claims.map((claim) => {
            const lostItem = items.find((i) => i.id === claim.lostItemId);
            const foundItem = items.find((i) => i.id === claim.foundItemId);
            const noteVal = notesByClaim[claim.id] ?? claim.reviewerNotes;

            const steps = [
              { label: 'Matched', done: true },
              { label: 'Claim Submitted', done: true },
              { label: 'Verified & PIN Issued', done: claim.status === 'approved' || claim.status === 'recovered' },
              { label: 'Recovered', done: claim.status === 'recovered' },
            ];

            return (
              <div
                key={claim.id}
                className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs text-cyan-400 font-medium">
                      Claim ID: <span className="font-mono">{claim.id}</span> · Claimant:{' '}
                      {claim.claimantAlias}
                    </p>
                    <h2 className="text-base font-bold text-white mt-0.5">
                      {lostItem?.title || claim.lostItemId} ↔ {foundItem?.title || claim.foundItemId}
                    </h2>
                  </div>
                  <div className="text-right">
                    <span
                      className={`text-xs font-semibold uppercase ${
                        claim.status === 'recovered'
                          ? 'text-emerald-400'
                          : claim.status === 'approved'
                          ? 'text-cyan-400'
                          : claim.status === 'rejected'
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }`}
                    >
                      Status: {claim.status}
                    </span>
                    {claim.recoveryPin && (
                      <p className="text-xs font-mono text-emerald-300 mt-0.5 flex items-center justify-end gap-1">
                        <KeyRound className="w-3.5 h-3.5" /> PIN: {claim.recoveryPin}
                      </p>
                    )}
                  </div>
                </div>

                {/* Recovery Lifecycle Stepper */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {steps.map((st, idx) => (
                    <div
                      key={st.label}
                      className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
                        st.done
                          ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-200'
                          : 'bg-[#060B18] border-slate-800 text-slate-500'
                      }`}
                    >
                      <span className="font-mono">{idx + 1}.</span>
                      <span>{st.label}</span>
                    </div>
                  ))}
                </div>

                {/* Submitted Secret Answer & Proof */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-[#060B18] border border-slate-800 rounded-lg p-4 space-y-1">
                    <p className="text-slate-400 font-medium">Verification Question &amp; Answer</p>
                    <p className="text-slate-500 italic">{foundItem?.verificationQuestion}</p>
                    <p className="text-sm text-white font-medium pt-1">{claim.verificationAnswer}</p>
                  </div>
                  <div className="bg-[#060B18] border border-slate-800 rounded-lg p-4 space-y-1">
                    <p className="text-slate-400 font-medium">Supporting Proof Submitted</p>
                    <p className="text-sm text-slate-200 pt-1">{claim.proofDescription}</p>
                  </div>
                </div>

                {/* Manual Reviewer Actions */}
                {claim.status !== 'recovered' && claim.status !== 'rejected' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setNotesByClaim((prev) => ({ ...prev, [claim.id]: e.target.value }))
                      }
                      placeholder="Reviewer verification notes..."
                      className="flex-1 px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-xs text-white"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      {claim.status === 'pending' && (
                        <>
                          <button
                            onClick={() =>
                              void updateClaimDecision(claim.id, 'approved', noteVal)
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {t.approveClaim}
                          </button>
                          <button
                            onClick={() =>
                              void updateClaimDecision(claim.id, 'rejected', noteVal)
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-700/60 hover:bg-red-950/40 text-xs font-medium text-red-300 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            {t.rejectClaim}
                          </button>
                        </>
                      )}
                      {claim.status === 'approved' && (
                        <button
                          onClick={() =>
                            void updateClaimDecision(claim.id, 'recovered', noteVal)
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t.markRecovered}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

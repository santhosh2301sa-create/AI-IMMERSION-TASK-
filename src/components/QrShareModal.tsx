import { QRCodeSVG } from 'qrcode.react';
import { Copy, X } from 'lucide-react';
import type { ItemReport } from '../types/findiq.ts';
import { useFindIQ } from '../lib/store.tsx';

export function QrShareModal({
  item,
  onClose,
}: {
  item: ItemReport | null;
  onClose: () => void;
}) {
  const { showToast } = useFindIQ();
  if (!item) return null;

  const shareUrl = `${window.location.origin}/?item=${encodeURIComponent(item.id)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable report URL copied to clipboard.');
    } catch {
      showToast('Copy link: ' + shareUrl);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-md w-full bg-[#0C152B] border border-slate-700/80 rounded-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-cyan-400 uppercase tracking-wider">
              {item.type} Report · {item.category}
            </p>
            <h3 className="text-lg font-semibold text-white mt-0.5">{item.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close QR modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-white rounded-xl p-5 flex flex-col items-center justify-center gap-3">
          <QRCodeSVG value={shareUrl} size={184} level="M" />
          <p className="text-xs font-mono text-slate-700 text-center break-all">
            ID: {item.id}
          </p>
        </div>

        <div className="space-y-2 text-xs text-slate-400">
          <p>
            Location: <span className="text-slate-200">{item.locationName}</span>
          </p>
          <p>
            Date: <span className="text-slate-200 font-mono">{item.dateOccurred}</span>
          </p>
          <p className="text-slate-500">
            Personal contact details are never embedded in QR codes. Scanners verify ownership through FindIQ.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => void copyLink()}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            Copy Report Link
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border border-slate-700 text-sm text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

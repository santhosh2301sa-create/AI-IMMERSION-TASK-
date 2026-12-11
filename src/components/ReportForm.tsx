import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Cpu, Loader2, MapPin, Upload } from 'lucide-react';
import { ITEM_CATEGORIES } from '../data/syntheticDataset.ts';
import { useFindIQ } from '../lib/store.tsx';
import type { ItemCategory, ItemReport, ItemType } from '../types/findiq.ts';

const LOCATION_PRESETS = [
  { name: 'Anna University Central Library, Guindy, Chennai', lat: 13.0108, lng: 80.2354 },
  { name: 'Guindy Metro Station Concourse, Chennai', lat: 13.0084, lng: 80.2128 },
  { name: 'Tidel Park Atrium, Taramani, Chennai', lat: 12.9896, lng: 80.2484 },
  { name: 'IIT Madras Campus, Adyar, Chennai', lat: 12.9916, lng: 80.2337 },
  { name: 'Chennai Airport Terminal T1', lat: 12.9941, lng: 80.1709 },
  { name: 'Express Avenue Mall, Royapettah, Chennai', lat: 13.0587, lng: 80.2641 },
  { name: 'MGR Chennai Central Railway Station', lat: 13.0827, lng: 80.2755 },
  { name: 'Besant Nagar Elliot Beach Promenade', lat: 12.9989, lng: 80.2719 },
];

async function resizeImageToDataUrl(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ReportForm({ reportType }: { reportType: ItemType }) {
  const { items, submitNewReport, setActiveTab, showToast, t, user } = useFindIQ();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Electronics');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [material, setMaterial] = useState('');
  const [description, setDescription] = useState('');
  const [attributesInput, setAttributesInput] = useState('');
  const [locationName, setLocationName] = useState(LOCATION_PRESETS[0].name);
  const [latitude, setLatitude] = useState(LOCATION_PRESETS[0].lat);
  const [longitude, setLongitude] = useState(LOCATION_PRESETS[0].lng);
  const [dateOccurred, setDateOccurred] = useState('2026-12-11');
  const [imageUrl, setImageUrl] = useState('/src/assets/images/item_macbook_pro_1797023406737.jpg');
  const [uploadedBase64, setUploadedBase64] = useState<string | undefined>(undefined);
  const [verificationQuestion, setVerificationQuestion] = useState(
    'Describe a unique mark, engraving, or hidden detail only the owner knows.',
  );
  const [secretAnswer, setSecretAnswer] = useState('');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState('');

  const [extracting, setExtracting] = useState(false);
  const [checkingDup, setCheckingDup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [duplicates, setDuplicates] = useState<Array<{ item: ItemReport; similarity: number }>>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const resized = await resizeImageToDataUrl(file);
      setImageUrl(resized.dataUrl);
      setUploadedBase64(resized.base64);
      showToast('Image uploaded and optimized for AI embedding.');
    } catch {
      setErrorMsg('Could not process the selected image file.');
    }
  };

  const handleAiExtract = async () => {
    if (description.trim().length < 5) {
      setErrorMsg('Please enter at least 5 characters in description before running AI extraction.');
      return;
    }
    setErrorMsg(null);
    setExtracting(true);
    try {
      const res = await fetch('/api/ai/extract-attributes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          imageBase64: uploadedBase64,
          mimeType: uploadedBase64 ? 'image/jpeg' : undefined,
        }),
      });
      if (!res.ok) throw new Error('Extraction failed');
      const data = await res.json();
      if (data.category) setCategory(data.category);
      if (data.brand) setBrand(data.brand);
      if (data.color) setColor(data.color);
      if (data.material) setMaterial(data.material);
      if (Array.isArray(data.attributes)) setAttributesInput(data.attributes.join(', '));
      if (data.suggestedQuestion) setVerificationQuestion(data.suggestedQuestion);
      showToast(`Attributes extracted via ${data.engine}.`);
    } catch {
      setErrorMsg('AI extraction encountered an issue. You can continue filling fields manually.');
    } finally {
      setExtracting(false);
    }
  };

  const handleCheckDuplicates = async () => {
    if (!title.trim() || description.trim().length < 5) {
      setErrorMsg('Enter title and description first to check for duplicate reports.');
      return;
    }
    setErrorMsg(null);
    setCheckingDup(true);
    try {
      const candidate: ItemReport = {
        id: 'candidate_temp',
        type: reportType,
        title,
        category,
        brand,
        color,
        material,
        description,
        locationName,
        latitude,
        longitude,
        dateOccurred,
        status: 'open',
        imageUrl,
        attributes: attributesInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 10),
        verificationQuestion,
        reporterUid: user?.uid || 'guest',
        reporterAlias: 'Preview',
        visibility: 'public',
        isDemo: false,
        duplicateWarningId: '',
      };
      const res = await fetch('/api/ai/check-duplicates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidate, catalog: items }),
      });
      if (res.ok) {
        const data = await res.json();
        setDuplicates(data.duplicates || []);
        if (!data.duplicates?.length) {
          showToast('No duplicate reports detected.');
        }
      }
    } catch {
      setErrorMsg('Duplicate check unavailable right now.');
    } finally {
      setCheckingDup(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (title.trim().length < 2 || description.trim().length < 5) {
      setErrorMsg('Please provide a clear title and description (at least 5 characters).');
      return;
    }
    if (!secretAnswer.trim() || !contactEmail.trim()) {
      setErrorMsg('Private contact email and secret verification answer are required to protect ownership.');
      return;
    }

    setSubmitting(true);
    try {
      const attributes = attributesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);

      const { newMatches } = await submitNewReport(
        {
          type: reportType,
          title: title.trim(),
          category,
          brand: brand.trim() || 'Generic',
          color: color.trim() || 'Unspecified',
          material: material.trim() || 'Mixed',
          description: description.trim(),
          locationName: locationName.trim(),
          latitude: Number(latitude),
          longitude: Number(longitude),
          dateOccurred,
          imageUrl,
          attributes,
          verificationQuestion: verificationQuestion.trim(),
          duplicateWarningId: duplicates[0]?.item.id || '',
        },
        {
          contactEmail: contactEmail.trim(),
          contactPhone: contactPhone.trim(),
          secretAnswer: secretAnswer.trim(),
        },
      );

      showToast(
        newMatches.length > 0
          ? `Report saved! Found ${newMatches.length} AI match candidate(s).`
          : 'Report saved! Monitoring new arrivals for future matches.',
      );
      setActiveTab('matches');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          {reportType === 'lost' ? t.sidebarReportLost : t.sidebarReportFound}
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Upload an image and description. FindIQ isolates contact details privately and computes multimodal similarity matches automatically.
        </p>
      </div>

      {errorMsg && (
        <div className="bg-red-950/50 border border-red-700/60 text-red-200 rounded-xl p-4 flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {duplicates.length > 0 && (
        <div className="bg-amber-950/40 border border-amber-600/50 rounded-xl p-4 space-y-2">
          <p className="text-sm font-semibold text-amber-300">
            Potential Duplicate Report(s) Detected
          </p>
          <p className="text-xs text-amber-200/80">
            Similar {reportType} reports already exist in the system. Review before submitting to avoid redundant listings:
          </p>
          <div className="space-y-2 pt-1">
            {duplicates.map((d) => (
              <div
                key={d.item.id}
                className="flex items-center justify-between gap-3 bg-[#060B18]/70 px-3 py-2 rounded-lg text-xs"
              >
                <span className="text-slate-200 truncate">
                  {d.item.title} · {d.item.locationName}
                </span>
                <span className="font-mono text-amber-300 shrink-0">
                  {d.similarity}% similar
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Image + Core Description */}
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5 space-y-3">
            <label className="block text-xs font-medium text-slate-300">
              Item Photograph (Preview &amp; Visual Embedding)
            </label>
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-700 bg-[#060B18]">
              <img
                src={imageUrl}
                alt="Item preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-700 hover:border-cyan-500/60 bg-[#060B18] text-xs font-medium text-slate-200 cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-cyan-400" />
              Upload Custom Photo
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="sr-only"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Laptop', url: '/src/assets/images/item_macbook_pro_1797023406737.jpg' },
                { label: 'Wallet', url: '/src/assets/images/item_leather_wallet_1797023407831.jpg' },
                { label: 'Headphones', url: '/src/assets/images/item_sony_headphones_1797023407525.jpg' },
                { label: 'Watch', url: '/src/assets/images/item_smartwatch_metal_1797023407822.jpg' },
                { label: 'Backpack', url: '/src/assets/images/item_backpack_tech_1797023407963.jpg' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setImageUrl(preset.url);
                    setUploadedBase64(undefined);
                  }}
                  className="px-2.5 py-1 rounded bg-[#060B18] border border-slate-800 hover:border-slate-600 text-[11px] text-slate-300 cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Item Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Space Gray MacBook Pro 14-inch"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-slate-700 focus:border-cyan-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Detailed Description *
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe distinctive scratches, stickers, contents, brand markings, and exact context..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-slate-700 focus:border-cyan-500 focus:outline-none text-sm text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={extracting}
                onClick={() => void handleAiExtract()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500/15 border border-cyan-500/40 hover:bg-cyan-500/25 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                {extracting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
                {t.extractWithAI}
              </button>

              <button
                type="button"
                disabled={checkingDup}
                onClick={() => void handleCheckDuplicates()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#060B18] border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                {checkingDup ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />}
                {t.checkDuplicates}
              </button>
            </div>
          </div>
        </div>

        {/* Structured Attributes & Geo/Date */}
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="text-sm font-semibold text-white">Structured Attributes &amp; Spatiotemporal Metadata</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Brand</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Apple, Sony, Fossil..."
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Color</label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Space Gray, Matte Black..."
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Material</label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="Aluminum, Leather..."
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Key Attributes (comma-separated)
            </label>
            <input
              type="text"
              value={attributesInput}
              onChange={(e) => setAttributesInput(e.target.value)}
              placeholder="14-inch, robotics sticker, USB-C wear"
              className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2">
            <div className="md:col-span-6">
              <label className="block text-xs text-slate-400 mb-1">
                Location Name *
              </label>
              <input
                type="text"
                required
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={latitude}
                onChange={(e) => setLatitude(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm font-mono text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={longitude}
                onChange={(e) => setLongitude(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm font-mono text-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Date Occurred</label>
              <input
                type="date"
                value={dateOccurred}
                onChange={(e) => setDateOccurred(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm font-mono text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-slate-500 inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Quick Hub:
            </span>
            {LOCATION_PRESETS.slice(0, 5).map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setLocationName(preset.name);
                  setLatitude(preset.lat);
                  setLongitude(preset.lng);
                }}
                className="px-2.5 py-1 rounded bg-[#060B18] border border-slate-800 hover:border-cyan-500/40 text-[11px] text-slate-300 cursor-pointer"
              >
                {preset.name.split(',')[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Privacy-Preserving Ownership Verification Setup */}
        <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Privacy-Preserving Verification &amp; Isolated Contact Info
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Your email, phone, and secret verification answer are stored separately from the public report and never exposed in search or QR posters.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Public Ownership Verification Prompt *
              </label>
              <input
                type="text"
                required
                value={verificationQuestion}
                onChange={(e) => setVerificationQuestion(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Private Expected Answer (Kept Confidential) *
              </label>
              <input
                type="text"
                required
                value={secretAnswer}
                onChange={(e) => setSecretAnswer(e.target.value)}
                placeholder="e.g., Blue MIT Robotics decal near left hinge"
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Private Contact Email *
              </label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Private Phone (Optional)
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98XXX XXXXX"
                className="w-full px-3 py-2 rounded-lg bg-[#060B18] border border-slate-700 text-sm text-white"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-4">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-sm font-semibold text-white transition-all cursor-pointer disabled:opacity-50"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {t.submitReport}
          </button>
        </div>
      </form>
    </div>
  );
}

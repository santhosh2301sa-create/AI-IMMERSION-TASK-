import { motion } from 'motion/react';
import {
  ArrowRight,
  Compass,
  FileSearch,
  Globe,
  Layers,
  MapPin,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useFindIQ, type ActiveTab } from '../lib/store.tsx';

export function LandingPage() {
  const {
    t,
    lang,
    setLang,
    items,
    matches,
    claims,
    setShowWorkspace,
    setActiveTab,
    loginWithGoogle,
    user,
  } = useFindIQ();

  const enterWorkspace = (tab: ActiveTab) => {
    setActiveTab(tab);
    setShowWorkspace(true);
  };

  const recoveredCount = items.filter((i) => i.status === 'recovered').length;
  const activeMatchCount = matches.filter((m) => m.status !== 'dismissed').length;
  const verifyingCount = claims.filter((c) => c.status === 'pending').length;

  return (
    <div className="min-h-screen bg-[#060B18] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060B18]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            {t.brand}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <a
              href="#capabilities"
              className="hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navCapabilities}
            </a>
            <a
              href="#scoring"
              className="hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navScoring}
            </a>
            <a
              href="#dataset"
              className="hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navDataset}
            </a>
            <a
              href="#verification"
              className="hover:text-cyan-400 transition-colors whitespace-nowrap shrink-0"
            >
              {t.navVerification}
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              onClick={() => enterWorkspace('dashboard')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.launchPlatform}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split Section */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="flex items-center justify-between gap-4 pb-8 border-b border-slate-800/60 mb-10 flex-wrap">
            <p className="text-xs sm:text-sm text-slate-400">
              FindIQ Smart Lost &amp; Found Platform · English &amp; Tamil Bilingual AI
            </p>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center p-1 bg-[#0C152B] border border-slate-800 rounded-lg">
                <button
                  onClick={() => setLang('en')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === 'en'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  English
                </button>
                <button
                  onClick={() => setLang('ta')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === 'ta'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  தமிழ்
                </button>
              </div>
              {!user && (
                <button
                  onClick={() => void loginWithGoogle()}
                  className="px-3.5 py-1.5 text-xs font-medium text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.signInGoogle}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center space-y-6"
            >
              <h1
                className="text-[clamp(2.15rem,4vw,3.5rem)] font-bold tracking-tight text-white leading-[1.1] max-w-2xl"
                style={{ textWrap: 'balance' }}
              >
                {t.heroHeadline}
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                {t.heroSubhead}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() => enterWorkspace('dashboard')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-sm font-semibold text-white transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.openWorkspace}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => enterWorkspace('report-lost')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-700 hover:border-cyan-500/50 bg-[#0C152B] text-sm font-medium text-slate-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.reportItemCta}
                </button>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed max-w-xl pt-2">
                {t.disclaimerNote}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 flex"
            >
              <div className="relative w-full rounded-2xl overflow-hidden border border-slate-800 bg-[#0C152B] min-h-[280px]">
                <img
                  src="/src/assets/images/hero_findiq_command_1797023408233.jpg"
                  alt="FindIQ multimodal object recognition and matching center"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060B18]/90 via-[#060B18]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-cyan-300 font-medium">
                      Multimodal Vector Engine · 5-Signal Scoring
                    </p>
                    <p className="text-sm font-semibold text-white mt-0.5">
                      Image · Semantic Text · Haversine GPS · Date · Attributes
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-column Live Dataset Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            <div className="bg-[#0C152B]/90 border border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-400">{t.totalReports}</p>
              <p className="text-2xl font-bold text-white font-mono tabular-nums mt-1">
                {items.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {items.filter((i) => i.type === 'lost').length} Lost ·{' '}
                {items.filter((i) => i.type === 'found').length} Found
              </p>
            </div>
            <div className="bg-[#0C152B]/90 border border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-400">{t.activeMatches}</p>
              <p className="text-2xl font-bold text-cyan-400 font-mono tabular-nums mt-1">
                {activeMatchCount}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Computed via cosine + Haversine
              </p>
            </div>
            <div className="bg-[#0C152B]/90 border border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-400">{t.pendingVerification}</p>
              <p className="text-2xl font-bold text-amber-400 font-mono tabular-nums mt-1">
                {verifyingCount}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Manual secret check active
              </p>
            </div>
            <div className="bg-[#0C152B]/90 border border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-400">{t.recoveredItems}</p>
              <p className="text-2xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
                {recoveredCount}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Confirmed PIN handoffs
              </p>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section id="capabilities" className="border-t border-slate-800/70 bg-[#080E1E]">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                01. End-to-End Recovery Architecture
              </h2>
              <p className="text-sm sm:text-base text-slate-400 mt-2">
                Built to bridge intake, multimodal similarity ranking, geospatial mapping, and privacy-preserving handoff in one cohesive platform.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-3">
                <Layers className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-semibold text-white">
                  Multimodal Embedding &amp; Duplicate Guard
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Extracts category, brand, color, and material attributes automatically from text and uploaded photos while flagging potential duplicate reports before submission.
                </p>
              </div>
              <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-3">
                <FileSearch className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-semibold text-white">
                  Explainable Bilingual AI Matching
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Displays side-by-side photography, transparent sub-score breakdowns, and clear English &amp; Tamil rationales for every suggested pair.
                </p>
              </div>
              <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-3">
                <MapPin className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-semibold text-white">
                  Interactive Leaflet Geospatial Map
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Visualizes lost and found coordinates, measures Haversine separation in kilometers, and draws direct match vectors across transit hubs and campuses.
                </p>
              </div>
              <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">
                  Privacy-Preserving Verification
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Personal emails, phone numbers, and secret verification answers remain isolated. Only verified owners receive a unique recovery PIN upon approval.
                </p>
              </div>
              <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-3">
                <Compass className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-semibold text-white">
                  Semantic &amp; Image-Based Search
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Query the entire repository using natural language descriptions in English or Tamil, or upload a reference photograph to locate visually similar finds.
                </p>
              </div>
              <div className="bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-3">
                <QrCode className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-semibold text-white">
                  QR Report Sharing &amp; Analytics
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Generate instant scannable QR posters for physical campus noticeboards, monitor real recovery funnels, and export filtered CSV records.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Weighted Formula Section */}
        <section id="scoring" className="border-t border-slate-800/70">
          <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-cyan-400">
                <SlidersHorizontal className="w-4 h-4" />
                <span>Weighted Similarity Formula</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                02. Transparent 5-Signal Scoring
              </h2>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                Every candidate match computes a deterministic weighted score from real embedding cosine distances, Haversine kilometers, date decay, and structured attribute overlap.
              </p>
              <p className="text-xs text-amber-300/90 leading-relaxed">
                {t.similarityDisclaimer}
              </p>
            </div>

            <div className="lg:col-span-7 bg-[#0C152B] border border-slate-800 rounded-xl p-6 space-y-4">
              {[
                { label: t.weightImage, pct: 35, color: 'bg-cyan-400' },
                { label: t.weightText, pct: 30, color: 'bg-blue-500' },
                { label: t.weightLocation, pct: 15, color: 'bg-sky-400' },
                { label: t.weightDate, pct: 10, color: 'bg-indigo-400' },
                { label: t.weightAttributes, pct: 10, color: 'bg-emerald-400' },
              ].map((row) => (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-200 font-medium">{row.label}</span>
                    <span className="font-mono tabular-nums text-cyan-300 font-semibold">
                      {row.pct}%
                    </span>
                  </div>
                  <div className="h-2 bg-[#060B18] rounded-full overflow-hidden">
                    <div
                      className={`h-full ${row.color} rounded-full`}
                      style={{ width: `${row.pct * 2.4}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dataset Preview & Verification */}
        <section id="dataset" className="border-t border-slate-800/70 bg-[#080E1E]">
          <div className="max-w-7xl mx-auto px-6 py-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  03. Live 30-Report Synthetic Benchmark
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  Explore real paired lost &amp; found cases across transit hubs and university campuses.
                </p>
              </div>
              <button
                onClick={() => enterWorkspace('matches')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Inspect All AI Matches
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {items.slice(0, 6).filter((i) => i.type === 'lost').map((item) => (
                <div
                  key={item.id}
                  className="bg-[#0C152B] border border-slate-800 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#060B18] overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-cyan-400">
                        <span className="uppercase font-semibold">{item.type}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400 font-mono">{item.dateOccurred}</span>
                      </div>
                      <h3 className="text-base font-semibold text-white mt-1.5 line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                    <p className="text-xs text-slate-500 pt-2 border-t border-slate-800/80 truncate">
                      {item.locationName}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Verification Callout */}
        <section id="verification" className="border-t border-slate-800/70">
          <div className="max-w-7xl mx-auto px-6 py-16 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                <Globe className="w-4 h-4" />
                <span>Human-in-the-Loop Security</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                04. Privacy-First Ownership Verification
              </h2>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
                Contact emails, phone numbers, and hidden secret verification answers stay isolated in protected subcollections. Only after manual verification approval is a single-use recovery PIN issued.
              </p>
            </div>
            <button
              onClick={() => enterWorkspace('verification')}
              className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Verification Queue
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-[#060B18]">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            FindIQ – AI Smart Lost &amp; Found System · Live Engine: Gemini Multimodal Embeddings &amp; Firebase Firestore
          </p>
          <p>
            Python FastAPI + CLIP + SentenceTransformers + PostgreSQL reference suite included in /backend_python
          </p>
        </div>
      </footer>
    </div>
  );
}

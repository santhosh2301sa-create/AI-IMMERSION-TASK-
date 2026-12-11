import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { QrCode } from 'lucide-react';
import { useFindIQ } from '../lib/store.tsx';
import type { ItemReport } from '../types/findiq.ts';
import { QrShareModal } from './QrShareModal.tsx';

export function MapView() {
  const { items, matches, setSelectedMatchId, setActiveTab } = useFindIQ();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [filterType, setFilterType] = useState<'all' | 'lost' | 'found'>('all');
  const [showVectors, setShowVectors] = useState(true);
  const [selectedItem, setSelectedItem] = useState<ItemReport | null>(items[0] || null);
  const [qrItem, setQrItem] = useState<ItemReport | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [13.025, 80.235],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const visibleItems = items.filter((it) => filterType === 'all' || it.type === filterType);

    for (const item of visibleItems) {
      const color = item.type === 'lost' ? '#F59E0B' : '#06B6D4';
      const marker = L.circleMarker([item.latitude, item.longitude], {
        radius: 8,
        color,
        fillColor: color,
        fillOpacity: 0.75,
        weight: 2,
      });

      marker.bindTooltip(`${item.type.toUpperCase()}: ${item.title}`, {
        direction: 'top',
        offset: [0, -6],
      });

      marker.on('click', () => {
        setSelectedItem(item);
      });

      marker.addTo(group);
    }

    if (showVectors) {
      for (const m of matches.filter((x) => x.status !== 'dismissed')) {
        const lost = items.find((i) => i.id === m.lostItemId);
        const found = items.find((i) => i.id === m.foundItemId);
        if (!lost || !found) continue;
        const line = L.polyline(
          [
            [lost.latitude, lost.longitude],
            [found.latitude, found.longitude],
          ],
          {
            color: '#38BDF8',
            weight: 2,
            dashArray: '5, 6',
            opacity: 0.8,
          },
        );
        line.bindTooltip(`AI Match ${m.overallScore}% (${m.distanceKm} km)`);
        line.addTo(group);
      }
    }
  }, [items, matches, filterType, showVectors]);

  const relatedMatch = selectedItem
    ? matches.find(
        (m) => m.lostItemId === selectedItem.id || m.foundItemId === selectedItem.id,
      )
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Interactive Geospatial Map
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Inspect lost (amber) and found (cyan) coordinates alongside Haversine AI match vectors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#0C152B] border border-slate-800 rounded-lg">
            {(['all', 'lost', 'found'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  filterType === t ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowVectors((v) => !v)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              showVectors
                ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                : 'bg-[#0C152B] border-slate-800 text-slate-400'
            }`}
          >
            {showVectors ? 'Hide Match Vectors' : 'Show Match Vectors'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#0C152B] border border-slate-800 rounded-xl overflow-hidden">
          <div ref={mapContainerRef} className="w-full h-[520px] z-10" />
        </div>

        <div className="lg:col-span-4 bg-[#0C152B] border border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          {selectedItem ? (
            <div className="space-y-4">
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#060B18] border border-slate-800">
                <img
                  src={selectedItem.imageUrl}
                  alt={selectedItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={
                      selectedItem.type === 'lost'
                        ? 'text-amber-400 font-semibold uppercase'
                        : 'text-cyan-400 font-semibold uppercase'
                    }
                  >
                    {selectedItem.type} · {selectedItem.category}
                  </span>
                  <span className="font-mono text-slate-400">{selectedItem.dateOccurred}</span>
                </div>
                <h3 className="text-base font-bold text-white mt-1">{selectedItem.title}</h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  {selectedItem.description}
                </p>
              </div>
              <div className="text-xs text-slate-400 space-y-1 border-t border-slate-800 pt-3">
                <p>Location: {selectedItem.locationName}</p>
                <p className="font-mono">
                  Coords: {selectedItem.latitude.toFixed(4)}, {selectedItem.longitude.toFixed(4)}
                </p>
                <p>Status: {selectedItem.status}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-400">Click any marker on the map to inspect details.</p>
          )}

          {selectedItem && (
            <div className="flex items-center gap-3 pt-4 mt-4 border-t border-slate-800">
              <button
                onClick={() => setQrItem(selectedItem)}
                className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-cyan-500/50 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-cyan-400" />
                QR Share
              </button>
              {relatedMatch && (
                <button
                  onClick={() => {
                    setSelectedMatchId(relatedMatch.id);
                    setActiveTab('matches');
                  }}
                  className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Inspect {relatedMatch.overallScore}% AI Match
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <QrShareModal item={qrItem} onClose={() => setQrItem(null)} />
    </div>
  );
}

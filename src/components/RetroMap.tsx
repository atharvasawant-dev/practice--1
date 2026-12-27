import React, { useEffect, useRef, useState } from 'react';
import { Camera, Compass, LocateFixed, Minus, Palette, Plus, Sparkles } from 'lucide-react';
import { ASSETS } from '../data/seedData';
import type { Quest } from '../types/dropquest';
import { questStatusLabel } from '../services/repository';

interface RetroMapProps {
  quests: Quest[];
  selectedQuestId: string | null;
  focusTarget: { x: number; y: number; key: number } | null;
  playerLocation: { x: number; y: number; label: string } | null;
  onSelectQuest: (quest: Quest) => void;
  onLocate: () => void;
  locating: boolean;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.2;

export function RetroMap({
  quests,
  selectedQuestId,
  focusTarget,
  playerLocation,
  onSelectQuest,
  onLocate,
  locating,
}: RetroMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1.18);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [mapImgFailed, setMapImgFailed] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const visibleQuests = quests.filter((q) => q.status !== 'pending_approval');

  const clampOffset = (nextX: number, nextY: number, currentZoom: number) => {
    const el = containerRef.current;
    if (!el) return { x: nextX, y: nextY };
    const rect = el.getBoundingClientRect();
    // Base map canvas dimensions slightly oversized so panning feels natural on mobile & desktop
    const maxPanX = Math.max(80, ((currentZoom - 0.88) * rect.width) * 0.55);
    const maxPanY = Math.max(60, ((currentZoom - 0.88) * rect.height) * 0.5);
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, nextX)),
      y: Math.max(-maxPanY, Math.min(maxPanY, nextY)),
    };
  };

  useEffect(() => {
    if (!focusTarget || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const targetZoom = Math.max(zoom, 1.32);
    const targetX = ((50 - focusTarget.x) / 100) * rect.width * targetZoom * 0.65;
    const targetY = ((50 - focusTarget.y) / 100) * rect.height * targetZoom * 0.65;
    setZoom(targetZoom);
    setOffset(clampOffset(targetX, targetY, targetZoom));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTarget?.key]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.ox + dx, dragStartRef.current.oy + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStartRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY > 0 ? -0.14 : 0.14;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom + delta).toFixed(2))));
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom));
  };

  const zoomBy = (delta: number) => {
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom + delta).toFixed(2))));
    setZoom(nextZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom));
  };

  const renderQuestIcon = (type: Quest['type']) => {
    if (type === 'treasure') return <Compass className="w-4 h-4" />;
    if (type === 'photo') return <Camera className="w-4 h-4" />;
    return <Palette className="w-4 h-4" />;
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className={`relative w-full h-full overflow-hidden select-none bg-[#08152d] touch-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      aria-label="Interactive retro harbor quest map"
    >
      {/* Pannable & zoomable world plane */}
      <div
        className={`absolute inset-0 flex items-center justify-center ${
          isDragging ? '' : 'transition-transform duration-200 ease-out'
        }`}
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <div className="relative w-[135vw] sm:w-[115vw] md:w-full h-full min-h-[540px] max-w-[1800px] aspect-[16/9]">
          {/* Retro map raster layer */}
          {!mapImgFailed ? (
            <img
              src={ASSETS.retroMap}
              alt="Retro twilight harbor town map"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() => setMapImgFailed(true)}
              className="w-full h-full object-cover pixel-art pointer-events-none"
            />
          ) : (
            <div className="w-full h-full bg-[radial-gradient(circle_at_30%_30%,#1a3a6b,#0a1936_65%,#071126)]" />
          )}

          {/* Subtle cartographic vignette for glass contrast */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,transparent_35%,rgba(5,12,28,0.52)_100%)] pointer-events-none" />

          {/* Quiet street/district labels baked directly into the world */}
          <div className="absolute left-[26%] top-[21%] pointer-events-none font-pixel text-[9px] sm:text-[10px] text-sky-100/55 tracking-wide drop-shadow">
            Fountain Square
          </div>
          <div className="absolute left-[56%] top-[43%] pointer-events-none font-pixel text-[9px] sm:text-[10px] text-sky-100/55 tracking-wide drop-shadow">
            Harbor Avenue
          </div>
          <div className="absolute left-[24%] top-[73%] pointer-events-none font-pixel text-[9px] sm:text-[10px] text-sky-200/45 tracking-wide drop-shadow">
            Boardwalk Pier
          </div>

          {/* Simulated Player Location Dot */}
          {playerLocation && (
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none"
              style={{ left: `${playerLocation.x}%`, top: `${playerLocation.y}%` }}
            >
              <div className="relative flex items-center justify-center">
                <div className="dq-locate-ring absolute w-9 h-9 rounded-full bg-sky-400/35 border border-sky-300/60" />
                <div className="w-4 h-4 rounded-full bg-sky-300 border-2 border-[#071126] shadow-lg" />
              </div>
              <div className="mt-1 px-1.5 py-0.5 rounded bg-[#071126]/85 text-[10px] font-medium text-sky-200 whitespace-nowrap text-center border border-sky-400/30">
                You (preview)
              </div>
            </div>
          )}

          {/* Quest Pins */}
          {visibleQuests.map((quest) => {
            const isSelected = quest.id === selectedQuestId;
            const isLive = quest.status === 'live';
            const isEnded = quest.status === 'ended';

            return (
              <button
                key={quest.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectQuest(quest);
                }}
                aria-label={`${quest.title} at ${quest.shopName}, ${questStatusLabel(quest.status)}`}
                className={`absolute -translate-x-1/2 -translate-y-full z-20 group focus-visible:z-30 ${
                  isSelected ? 'z-30 scale-105' : 'hover:scale-105'
                } transition-transform duration-150 min-w-[44px] min-h-[44px] flex flex-col items-center justify-end`}
                style={{ left: `${quest.mapX}%`, top: `${quest.mapY}%` }}
              >
                {/* Compact pin label */}
                <div
                  className={`mb-1 px-2 py-0.5 rounded-lg text-[11px] font-medium whitespace-nowrap border transition-colors ${
                    isSelected
                      ? 'bg-amber-400 text-[#09142b] border-amber-200 shadow-lg'
                      : 'bg-[#08152d]/88 text-slate-100 border-sky-200/20 group-hover:border-amber-300/60'
                  }`}
                >
                  {quest.shopName}
                </div>

                {/* Pin body */}
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center border-2 transition-colors ${
                    isSelected
                      ? 'bg-amber-400 text-[#08152d] border-white dq-pin-glow-amber'
                      : isLive
                      ? 'bg-[#0f2956]/92 text-amber-300 border-amber-300/80 dq-pin-glow-amber'
                      : isEnded
                      ? 'bg-[#10203d]/85 text-slate-300 border-slate-400/50 dq-pin-glow'
                      : 'bg-[#0f2956]/90 text-sky-200 border-sky-300/70 dq-pin-glow'
                  }`}
                >
                  {quest.winner ? <Sparkles className="w-4 h-4" /> : renderQuestIcon(quest.type)}
                </div>

                {/* Pin stem */}
                <div
                  className={`w-2 h-2 rotate-45 -mt-1 border-r border-b ${
                    isSelected
                      ? 'bg-amber-400 border-white'
                      : isLive
                      ? 'bg-[#0f2956] border-amber-300/80'
                      : 'bg-[#10203d] border-sky-300/50'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Right-side compact map controls (Locate + Zoom) — 44px targets */}
      <div className="absolute right-3 bottom-24 lg:bottom-6 z-20 flex flex-col gap-2">
        <button
          type="button"
          onClick={onLocate}
          disabled={locating}
          aria-label="Locate me on preview map"
          title="Locate (preview simulation)"
          className="dq-glass-strong min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center text-sky-100 hover:text-amber-300 hover:border-amber-300/40 transition-colors active:scale-95 disabled:opacity-60"
        >
          <LocateFixed className={`w-5 h-5 ${locating ? 'text-amber-300' : ''}`} />
        </button>

        <div className="dq-glass-strong rounded-2xl flex flex-col overflow-hidden">
          <button
            type="button"
            onClick={() => zoomBy(0.2)}
            aria-label="Zoom in map"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-200 hover:text-white border-b border-sky-200/15 transition-colors active:bg-white/10"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(-0.2)}
            aria-label="Zoom out map"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-200 hover:text-white transition-colors active:bg-white/10"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

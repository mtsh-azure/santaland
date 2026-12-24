import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Landmark,
  Mail,
  Music,
  Minus,
  Plus,
  Sparkles,
  VolumeX,
  Wind,
  ArrowUp,
} from 'lucide-react';
import type { MemoryFrame, WalkSpeedMode, WonderlandHudState, WonderlandSettings } from '../types/wonderland';
import { computeHolidayCountdown, padTwo, TOTAL_MEMORY_SLOTS } from '../utils/wonderlandLogic';

interface WonderlandHUDProps {
  hud: WonderlandHudState;
  settings: WonderlandSettings;
  activeMemory: MemoryFrame | null;
  onEnterMuseum: () => void;
  onExitMuseum: () => void;
  onOpenLetter: () => void;
  onFireworks: () => void;
  onSantaRide: () => void;
  onHug: () => void;
  onToggleMusic: () => void;
  onSpeedChange: (mode: WalkSpeedMode) => void;
  onZoomChange: (val: number) => void;
  onJoystick: (x: number, y: number) => void;
  onInspectActiveFrame: () => void;
  zoomValue: number;
}

export function WonderlandHUD({
  hud,
  settings,
  activeMemory,
  onEnterMuseum,
  onExitMuseum,
  onOpenLetter,
  onFireworks,
  onSantaRide,
  onHug,
  onToggleMusic,
  onSpeedChange,
  onZoomChange,
  onJoystick,
  onInspectActiveFrame,
  zoomValue,
}: WonderlandHUDProps) {
  const [dockOpen, setDockOpen] = useState(true);
  const [now, setNow] = useState(() => new Date());
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const draggingStick = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = computeHolidayCountdown(now, settings.targetMonth, settings.targetDay);

  const updateStick = (clientX: number, clientY: number) => {
    const el = stickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystick(dx / maxR, -dy / maxR);
  };

  const resetStick = () => {
    draggingStick.current = false;
    setKnobOffset({ x: 0, y: 0 });
    onJoystick(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Bar: Countdown Header + Music Toggle */}
      <div className="flex items-start justify-between gap-4">
        <div
          className="pointer-events-auto rounded-xl border border-[#e6b85c]/25 px-4 py-2.5"
          style={{ backgroundColor: 'rgba(13, 21, 38, 0.84)' }}
        >
          <p className="font-serif text-base font-semibold leading-none text-[#fbf5ea] sm:text-lg">
            {settings.countdownTitle}, {settings.herName}
          </p>
          <p className="mt-1.5 text-xs text-[#d6ccb8] tabular-nums">
            {countdown.isToday
              ? 'Today is Christmas Day'
              : `${countdown.days}d · ${padTwo(countdown.hours)}h · ${padTwo(countdown.minutes)}m · ${padTwo(countdown.seconds)}s`}
          </p>
        </div>

        {/* Center waypoint cue (clean & quiet) */}
        <div className="hidden sm:flex pointer-events-auto items-center gap-3 rounded-xl border border-white/12 px-4 py-2" style={{ backgroundColor: 'rgba(13, 21, 38, 0.82)' }}>
          {hud.zone === 'village' ? (
            <>
              <span
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#e6b85c]/20 text-[#ffe099]"
                style={{ transform: `rotate(${hud.headingToMuseumDeg}deg)` }}
                aria-hidden="true"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </span>
              <span className="whitespace-nowrap text-xs text-[#efe7d8] tabular-nums">
                Museum of Us · {Math.round(hud.distanceToMuseum)} m
              </span>
              <span className="text-xs text-[#a8a29a] tabular-nums">
                {hud.visitedFrameIds.length}/{TOTAL_MEMORY_SLOTS}
              </span>
            </>
          ) : (
            <>
              <span className="whitespace-nowrap text-xs text-[#efe7d8] tabular-nums">
                Museum of Us · {hud.visitedFrameIds.length}/{TOTAL_MEMORY_SLOTS} memories visited
              </span>
              {hud.santaActive && (
                <span className="text-xs text-[#e6b85c]">· Santa outside</span>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMusic}
          aria-label={hud.musicPlaying ? 'Mute music box' : 'Play music box'}
          className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e6b85c]/25 text-[#ffe3a3] transition-colors hover:bg-[#1e2c4a] cursor-pointer"
          style={{ backgroundColor: 'rgba(13, 21, 38, 0.84)' }}
        >
          {hud.musicPlaying ? <Music className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-75" />}
        </button>
      </div>

      {/* Contextual prompt directly above bottom dock */}
      <div className="mt-auto flex flex-col items-center gap-3 pb-1">
        {hud.zone === 'village' && hud.santaActive && (
          <div
            className="pointer-events-none rounded-lg border border-[#e6b85c]/35 px-4 py-1.5 text-xs font-medium text-[#ffe6aa]"
            style={{ backgroundColor: 'rgba(20, 26, 46, 0.88)' }}
          >
            Look up — Santa is flying across the moon
          </div>
        )}

        {hud.zone === 'village' && hud.nearMuseumDoor && (
          <button
            type="button"
            onClick={onEnterMuseum}
            className="pointer-events-auto inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full bg-[#e6b85c] px-5 py-2 text-xs font-semibold text-[#1a1f2d] shadow-lg transition-colors hover:bg-[#f0c772] cursor-pointer"
          >
            <Landmark className="h-4 w-4" />
            <span>Step Inside Museum of Us</span>
          </button>
        )}

        {hud.zone === 'museum' && activeMemory && (
          <button
            type="button"
            onClick={onInspectActiveFrame}
            className="pointer-events-auto inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full border border-[#e6b85c]/55 bg-[#4a1625] px-5 py-2 text-xs font-medium text-[#fff4de] shadow-lg transition-colors hover:bg-[#611e32] cursor-pointer"
          >
            <span>View “{activeMemory.title}”</span>
          </button>
        )}

        {/* Bottom Dock + Joystick Row */}
        <div className="flex w-full items-end justify-between gap-4">
          {/* Virtual Touch/Mouse Joystick */}
          <div
            ref={stickBaseRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              draggingStick.current = true;
              updateStick(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingStick.current) return;
              updateStick(e.clientX, e.clientY);
            }}
            onPointerUp={resetStick}
            onPointerCancel={resetStick}
            role="application"
            aria-label="Move joystick"
            className="pointer-events-auto relative hidden h-20 w-20 shrink-0 touch-none items-center justify-center rounded-full border border-white/20 sm:flex cursor-grab active:cursor-grabbing"
            style={{ backgroundColor: 'rgba(13, 21, 38, 0.72)' }}
          >
            <div
              className="h-8 w-8 rounded-full border border-[#e6b85c]/70 bg-[#f6ebd8]/85 shadow"
              style={{
                transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
              }}
            />
          </div>

          {/* Unified Collapsible Bottom Control Dock */}
          <div className="pointer-events-auto mx-auto flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              aria-expanded={dockOpen}
              className="mb-1.5 inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-white/15 px-3 py-1 text-[11px] font-medium text-[#dfd7c8] hover:text-white cursor-pointer"
              style={{ backgroundColor: 'rgba(13, 21, 38, 0.82)' }}
            >
              {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
            </button>

            {dockOpen && (
              <div
                className="flex max-w-[94vw] flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[#e6b85c]/25 px-3 py-2 shadow-xl"
                style={{ backgroundColor: 'rgba(13, 21, 38, 0.90)' }}
              >
                <button
                  type="button"
                  onClick={hud.zone === 'village' ? onEnterMuseum : onExitMuseum}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#b8324c] px-3.5 py-1.5 text-xs font-medium text-[#fff9f2] transition-colors hover:bg-[#cc3b57] cursor-pointer"
                >
                  <Landmark className="h-3.5 w-3.5" />
                  <span>{hud.zone === 'village' ? 'Museum' : 'Exit Museum'}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenLetter}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#f5ede0] hover:bg-white/12 cursor-pointer"
                >
                  <Mail className="h-3.5 w-3.5 text-[#f2b8c4]" />
                  <span>Letter</span>
                </button>

                <button
                  type="button"
                  onClick={onFireworks}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#f5ede0] hover:bg-white/12 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#ffc978]" />
                  <span>Crackers</span>
                </button>

                <button
                  type="button"
                  onClick={onSantaRide}
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#f5ede0] hover:bg-white/12 cursor-pointer"
                >
                  <Wind className="h-3.5 w-3.5 text-[#9ad1ff]" />
                  <span>Santa</span>
                </button>

                <button
                  type="button"
                  onClick={onHug}
                  aria-label="Send a warm hug"
                  className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#f28da6]/40 bg-[#6e1b2d]/80 px-3 py-1.5 text-xs font-medium text-[#ffe6ec] hover:bg-[#8a2339] cursor-pointer"
                >
                  <Heart className="h-3.5 w-3.5 fill-current text-[#ff9bb5]" />
                  <span>Hug</span>
                </button>

                <div className="mx-0.5 hidden h-5 w-px bg-white/12 sm:block" aria-hidden="true" />

                <div className="flex items-center gap-0.5 rounded-lg bg-[#0b1120] p-0.5">
                  {([1, 2, 3] as WalkSpeedMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onSpeedChange(m)}
                      className={`whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        hud.speedMode === m
                          ? 'bg-[#e6b85c] text-[#1a1f2d]'
                          : 'text-[#bfb7a9] hover:text-white'
                      }`}
                    >
                      {m === 1 ? 'Walk' : `${m}x`}
                    </button>
                  ))}
                </div>

                <div className="hidden items-center gap-1 pl-1 md:flex">
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => onZoomChange(Math.max(0, zoomValue - 0.15))}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-[#dfd7c8] hover:bg-white/10 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => onZoomChange(Math.min(1, zoomValue + 0.15))}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-[#dfd7c8] hover:bg-white/10 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right spacer to keep dock truly centered on desktop */}
          <div className="hidden w-20 shrink-0 sm:block" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

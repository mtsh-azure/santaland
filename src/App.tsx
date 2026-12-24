import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MemoryFrame, WalkSpeedMode, WonderlandHudState, WonderlandSettings } from './types/wonderland';
import { TOTAL_MEMORY_SLOTS } from './utils/wonderlandLogic';
import {
  loadMemories,
  loadSettings,
  loadVisitedFrameIds,
  saveVisitedFrameIds,
} from './utils/storage';
import { CozyAudioBox } from './utils/audioBox';
import { WonderlandEngine } from './scene/WonderlandEngine';
import { GiftIntro } from './components/GiftIntro';
import { WonderlandHUD } from './components/WonderlandHUD';
import { LetterModal } from './components/LetterModal';
import { FrameLightbox } from './components/FrameLightbox';

const INITIAL_HUD: WonderlandHudState = {
  zone: 'village',
  speedMode: 1,
  distanceToMuseum: 20,
  nearMuseumDoor: false,
  activeFrameId: null,
  visitedFrameIds: [],
  santaActive: true,
  hugCount: 0,
  musicPlaying: false,
  headingToMuseumDeg: 0,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WonderlandEngine | null>(null);
  const audioRef = useRef<CozyAudioBox | null>(null);

  // Keeps all already-uploaded photos and letter from localStorage in read-only mode
  const [memories] = useState<MemoryFrame[]>(() => loadMemories());
  const [settings] = useState<WonderlandSettings>(() => loadSettings());
  const [hud, setHud] = useState<WonderlandHudState>(INITIAL_HUD);
  const [zoomValue, setZoomValue] = useState(0.56);

  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return true;
    return new URLSearchParams(window.location.search).get('autostart') !== '1';
  });
  const [letterOpen, setLetterOpen] = useState(false);
  const [lightboxId, setLightboxId] = useState<string | null>(null);

  const initialMemoriesRef = useRef(memories);
  const initialSettingsRef = useRef(settings);

  useEffect(() => {
    if (!mountRef.current) return;
    const audio = new CozyAudioBox();
    audioRef.current = audio;

    const visited = loadVisitedFrameIds();
    const engine = new WonderlandEngine(
      mountRef.current,
      initialMemoriesRef.current,
      initialSettingsRef.current.herName,
      initialSettingsRef.current.hisName,
      visited,
      {
        onHudUpdate: (nextHud) => {
          setHud(nextHud);
          saveVisitedFrameIds(nextHud.visitedFrameIds);
        },
        onSelectFrame: (memoryId) => {
          setLightboxId(memoryId);
        },
      },
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  const handleOpenGift = useCallback(() => {
    setShowIntro(false);
    audioRef.current?.startMusic();
    engineRef.current?.setMusicPlaying(true);
    engineRef.current?.triggerSantaRide();
    audioRef.current?.playHugChime();
  }, []);

  const handleToggleMusic = useCallback(() => {
    if (!audioRef.current) return;
    const playing = audioRef.current.toggleMusic();
    engineRef.current?.setMusicPlaying(playing);
  }, []);

  const handleEnterMuseum = useCallback(() => {
    engineRef.current?.setZone('museum');
    audioRef.current?.playHugChime();
  }, []);

  const handleExitMuseum = useCallback(() => {
    engineRef.current?.setZone('village');
  }, []);

  const handleFireworks = useCallback(() => {
    engineRef.current?.launchFireworks();
    audioRef.current?.playFireworkPop();
  }, []);

  const handleSantaRide = useCallback(() => {
    engineRef.current?.triggerSantaRide();
    audioRef.current?.playHugChime();
  }, []);

  const handleHug = useCallback(() => {
    engineRef.current?.triggerHug();
    audioRef.current?.playHugChime();
  }, []);

  const handleSpeedChange = useCallback((mode: WalkSpeedMode) => {
    engineRef.current?.setSpeedMode(mode);
  }, []);

  const handleZoomChange = useCallback((val: number) => {
    setZoomValue(val);
    engineRef.current?.setZoom(val);
  }, []);

  const handleJoystick = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystick(x, y);
  }, []);

  const activeMemory = useMemo(
    () => (hud.activeFrameId ? memories.find((m) => m.id === hud.activeFrameId) ?? null : null),
    [hud.activeFrameId, memories],
  );

  const lightboxMemory = useMemo(
    () => (lightboxId ? memories.find((m) => m.id === lightboxId) ?? null : null),
    [lightboxId, memories],
  );

  return (
    <main
      className="relative h-screen w-screen overflow-hidden bg-[#0d1628]"
      data-zone={hud.zone}
      data-visited-count={hud.visitedFrameIds.length}
      data-total-memories={TOTAL_MEMORY_SLOTS}
    >
      {/* Isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        data-testid="wonderland-canvas"
        className="absolute inset-0 h-full w-full"
      />

      {showIntro && (
        <GiftIntro herName={settings.herName} onOpen={handleOpenGift} />
      )}

      {!showIntro && (
        <WonderlandHUD
          hud={hud}
          settings={settings}
          activeMemory={activeMemory}
          zoomValue={zoomValue}
          onEnterMuseum={handleEnterMuseum}
          onExitMuseum={handleExitMuseum}
          onOpenLetter={() => setLetterOpen(true)}
          onFireworks={handleFireworks}
          onSantaRide={handleSantaRide}
          onHug={handleHug}
          onToggleMusic={handleToggleMusic}
          onSpeedChange={handleSpeedChange}
          onZoomChange={handleZoomChange}
          onJoystick={handleJoystick}
          onInspectActiveFrame={() => {
            if (activeMemory) setLightboxId(activeMemory.id);
          }}
        />
      )}

      <LetterModal
        open={letterOpen}
        settings={settings}
        onClose={() => setLetterOpen(false)}
      />

      <FrameLightbox
        memory={lightboxMemory}
        herName={settings.herName}
        onClose={() => setLightboxId(null)}
      />
    </main>
  );
}

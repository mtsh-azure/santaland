import { useRef, useState } from 'react';
import { X, Upload, RotateCcw, Image as ImageIcon } from 'lucide-react';
import type { MemoryCategory, MemoryFrame, WonderlandSettings } from '../types/wonderland';
import { countCustomPhotos, TOTAL_SARA_SLOTS, TOTAL_TOGETHER_SLOTS } from '../utils/wonderlandLogic';
import { compressUploadedImage } from '../utils/storage';

interface PhotoManagerModalProps {
  open: boolean;
  memories: MemoryFrame[];
  settings: WonderlandSettings;
  onClose: () => void;
  onUpdateMemory: (id: string, patch: Partial<MemoryFrame>) => void;
  onResetMemories: () => void;
  onSaveSettings: (next: WonderlandSettings) => void;
}

export function PhotoManagerModal({
  open,
  memories,
  settings,
  onClose,
  onUpdateMemory,
  onResetMemories,
  onSaveSettings,
}: PhotoManagerModalProps) {
  const [tab, setTab] = useState<MemoryCategory>('sara');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingSlotRef = useRef<string | null>(null);

  if (!open) return null;

  const counts = countCustomPhotos(memories);
  const visibleSlots = memories.filter((m) => m.category === tab);

  const handlePickFile = (memoryId: string) => {
    setUploadError(null);
    pendingSlotRef.current = memoryId;
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const memoryId = pendingSlotRef.current;
    e.target.value = '';
    if (!file || !memoryId) return;
    try {
      const dataUrl = await compressUploadedImage(file);
      onUpdateMemory(memoryId, { imageUrl: dataUrl, isCustom: true });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload that photo.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(9, 13, 24, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-manager-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#e6b85c]/30 bg-[#141c2f] text-[#f8f3ea] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelected}
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
          <div>
            <h2 id="photo-manager-title" className="font-serif text-xl font-semibold text-[#fbf6ee] sm:text-2xl">
              Museum of Us Photos
            </h2>
            <p className="mt-1 text-xs text-[#c7beae] tabular-nums">
              {TOTAL_SARA_SLOTS} photos of {settings.herName} ({counts.saraCustom} added) ·{' '}
              {TOTAL_TOGETHER_SLOTS} photos together ({counts.togetherCustom} added)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo manager"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#f2e8da] hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Name customization row */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#1a243d] px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-[#d6cebf]">
              <span>Her name</span>
              <input
                type="text"
                value={settings.herName}
                onChange={(e) => onSaveSettings({ ...settings, herName: e.target.value })}
                className="w-28 rounded-md border border-white/15 bg-[#0f1628] px-2.5 py-1 text-xs text-[#fff9f0]"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-[#d6cebf]">
              <span>Your name</span>
              <input
                type="text"
                value={settings.hisName}
                onChange={(e) => onSaveSettings({ ...settings, hisName: e.target.value })}
                className="w-28 rounded-md border border-white/15 bg-[#0f1628] px-2.5 py-1 text-xs text-[#fff9f0]"
              />
            </label>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-[#0f1628] p-1">
            <button
              type="button"
              onClick={() => setTab('sara')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'sara'
                  ? 'bg-[#b8324c] text-[#fff9f2]'
                  : 'text-[#c9c0b2] hover:text-white'
              }`}
            >
              {settings.herName} ({TOTAL_SARA_SLOTS})
            </button>
            <button
              type="button"
              onClick={() => setTab('together')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'together'
                  ? 'bg-[#b8324c] text-[#fff9f2]'
                  : 'text-[#c9c0b2] hover:text-white'
              }`}
            >
              Us Together ({TOTAL_TOGETHER_SLOTS})
            </button>
          </div>
        </div>

        {uploadError && (
          <div className="mx-6 mt-4 rounded-lg border border-rose-400/35 bg-rose-950/60 px-4 py-2 text-xs text-rose-200">
            {uploadError}
          </div>
        )}

        {/* Slot Grid */}
        <div className="grid flex-1 auto-rows-max grid-cols-1 gap-4 overflow-y-auto p-6 sm:grid-cols-2">
          {visibleSlots.map((mem) => (
            <div
              key={mem.id}
              className="flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#1c2640]"
            >
              <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#0f1628]">
                <img
                  src={mem.imageUrl}
                  alt={mem.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-[#fff8ee]">
                    {mem.dateLabel} · {mem.isCustom ? 'Your photo' : 'Sample frame'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handlePickFile(mem.id)}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#e6b85c] px-3 py-1.5 text-xs font-medium text-[#1b1f2e] hover:bg-[#f0c771] cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 p-3.5">
                <input
                  type="text"
                  aria-label={`Title for ${mem.dateLabel}`}
                  value={mem.title}
                  onChange={(e) => onUpdateMemory(mem.id, { title: e.target.value })}
                  placeholder="Memory title"
                  className="w-full rounded-md border border-white/10 bg-[#11182a] px-2.5 py-1.5 text-xs font-medium text-[#fff8ee]"
                />
                <input
                  type="text"
                  aria-label={`Caption for ${mem.dateLabel}`}
                  value={mem.caption}
                  onChange={(e) => onUpdateMemory(mem.id, { caption: e.target.value })}
                  placeholder="Short caption"
                  className="w-full rounded-md border border-white/10 bg-[#11182a] px-2.5 py-1.5 text-xs text-[#cfc6b7]"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#101728] px-6 py-3.5">
          <div className="flex items-center gap-2 text-xs text-[#aba398]">
            <ImageIcon className="h-3.5 w-3.5 text-[#e6b85c]" />
            <span>Photos stay privately in your browser</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetMemories}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-xs text-[#d6cebf] hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Samples</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#b8324c] px-5 py-1.5 text-xs font-medium text-[#fff9f2] hover:bg-[#cf3b57] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { X } from 'lucide-react';
import type { MemoryFrame } from '../types/wonderland';

interface FrameLightboxProps {
  memory: MemoryFrame | null;
  herName: string;
  onClose: () => void;
}

export function FrameLightbox({ memory, herName, onClose }: FrameLightboxProps) {
  if (!memory) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(8, 11, 22, 0.88)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-memory-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#d9ae54] bg-[#24131a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[4/3] w-full bg-[#130c10]">
          <img
            src={memory.imageUrl}
            alt={memory.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory viewer"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-[#fff8ee] hover:bg-black/90 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5">
          <p className="text-xs text-[#e6b85c]">
            {memory.category === 'sara' ? `${herName}'s Gallery` : 'Our Moments'} · {memory.dateLabel}
          </p>
          <h3 id="lightbox-memory-title" className="mt-1 font-serif text-xl font-semibold text-[#fbf6ee]">
            {memory.title}
          </h3>
          <p className="mt-1 text-sm text-[#d6cbbe]">{memory.caption}</p>
        </div>
      </div>
    </div>
  );
}

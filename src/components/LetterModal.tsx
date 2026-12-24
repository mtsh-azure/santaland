import { X, Heart } from 'lucide-react';
import type { WonderlandSettings } from '../types/wonderland';

interface LetterModalProps {
  open: boolean;
  settings: WonderlandSettings;
  onClose: () => void;
}

export function LetterModal({ open, settings, onClose }: LetterModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(9, 13, 24, 0.80)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="love-letter-heading"
      onClick={onClose}
    >
      <div
        className="relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#c9a36a]/55 bg-[#f7efe2] px-7 py-8 text-[#2c1f1a] shadow-2xl sm:px-10 sm:py-10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8f2339] text-[#fff6ea]">
              <Heart className="h-4 w-4 fill-current" />
            </span>
            <div>
              <p className="text-xs text-[#7d5848]">
                A handwritten note · December
              </p>
              <h2 id="love-letter-heading" className="font-serif text-xl font-semibold text-[#2d1a1a] sm:text-2xl">
                {settings.letterTitle}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close letter"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c9b79f] text-[#4b362b] transition-colors hover:bg-[#ebdecb] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-6 h-px bg-[#dfd0ba]" />

        <div>
          <div className="space-y-4 font-serif text-[15px] leading-relaxed text-[#382721] sm:text-base">
            {settings.letterBody.split('\n\n').map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="mt-8">
            <p className="text-sm text-[#6b4f41]">{settings.letterSignOff}</p>
            <p className="font-serif text-xl font-semibold italic text-[#7a1e32]">
              {settings.hisName}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

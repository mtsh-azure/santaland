import { Gift, Heart } from 'lucide-react';

interface GiftIntroProps {
  herName: string;
  onOpen: () => void;
}

export function GiftIntro({ herName, onOpen }: GiftIntroProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(9, 15, 30, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-intro-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#e6b85c]/35 px-8 py-10 text-center shadow-2xl"
        style={{ backgroundColor: 'rgba(20, 26, 44, 0.96)' }}
      >
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-[#e6b85c]/40 bg-[#6e1b2d]">
          <Gift className="h-10 w-10 text-[#ffe099]" strokeWidth={1.6} />
        </div>

        <p className="mb-2 text-xs tracking-wide text-[#e6b85c]">
          A private winter village · made for you
        </p>

        <h1
          id="gift-intro-title"
          className="font-serif text-3xl font-semibold leading-tight text-[#fbf6ee] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          For {herName}
        </h1>

        <p className="mx-auto mt-4 max-w-xs text-sm leading-relaxed text-[#d7cfc2]">
          Walk hand-in-hand through the snow, step inside the Museum of Us, watch
          Santa cross the moonlit sky, and open a letter waiting inside.
        </p>

        <div className="mt-8 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex min-h-[44px] items-center gap-2.5 whitespace-nowrap rounded-full bg-[#b8324c] px-8 py-3 text-sm font-medium text-[#fff9f2] transition-colors hover:bg-[#cf3b57] cursor-pointer"
          >
            <Heart className="h-4 w-4 fill-current" />
            <span>Open Your Gift</span>
          </button>

          <p className="text-xs text-[#a9a4a0]">
            Best enjoyed with the music box chimes on
          </p>
        </div>
      </div>
    </div>
  );
}

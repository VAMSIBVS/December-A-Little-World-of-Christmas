import React, { useEffect } from 'react';
import { useWorld } from '../store/worldStore';

export const WelcomeLetter: React.FC = () => {
  const { entered, welcomeLetterState, dismissWelcomeLetter } = useWorld();

  useEffect(() => {
    if (welcomeLetterState !== 'reading') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        dismissWelcomeLetter();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [welcomeLetterState, dismissWelcomeLetter]);

  if (!entered || welcomeLetterState === 'hidden') {
    return null;
  }

  const isReading = welcomeLetterState === 'reading';
  const isFloating = welcomeLetterState === 'floating';

  return (
    <div
      id="december-welcome-letter-backdrop"
      className={`fixed inset-0 z-30 flex items-center justify-center p-5 transition-colors duration-700 ${
        isReading ? 'pointer-events-auto bg-[#040914]/38' : 'pointer-events-none bg-transparent'
      }`}
      aria-hidden={!isReading}
    >
      <article
        id="december-welcome-letter"
        data-letter-state={welcomeLetterState}
        role="dialog"
        aria-modal={isReading}
        aria-labelledby="welcome-letter-title"
        className={`relative w-full max-w-[392px] rounded-xl px-7 py-7 sm:px-8 sm:py-8 text-[#362211] border border-[#8f6839]/45 ${
          isFloating ? 'animate-letter-drift pointer-events-none' : 'animate-gentle-in'
        }`}
        style={{
          background:
            'linear-gradient(156deg, #f5e9ce 0%, #ebd7b2 54%, #dfc494 100%)',
          boxShadow:
            '0 28px 65px rgba(0, 0, 0, 0.62), inset 0 0 38px rgba(120, 80, 36, 0.24), inset 0 1px 0 rgba(255, 250, 238, 0.65)',
        }}
      >
        {/* Subtle aged-paper grain texture */}
        <div
          className="pointer-events-none absolute inset-0 rounded-xl opacity-[0.07] mix-blend-multiply"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />

        {/* Delicate inner double-ink rule */}
        <div className="pointer-events-none absolute inset-2.5 rounded-lg border border-[#7c562c]/20" />

        {/* Small stamped burgundy wax seal */}
        <div
          className="pointer-events-none absolute top-5 right-6 w-9 h-9 rounded-full flex items-center justify-center shadow-[0_3px_8px_rgba(52,18,16,0.35),inset_0_1px_2px_rgba(255,210,196,0.28)]"
          style={{
            background: 'radial-gradient(circle at 35% 32%, #8e2c34 0%, #5e1921 72%, #441016 100%)',
          }}
          aria-hidden="true"
        >
          <span className="font-display italic text-[13px] tracking-wider text-[#f3dfb8]/90">
            D
          </span>
        </div>

        <div className="relative space-y-4">
          <header className="pr-10">
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#7a542d]/80">
              By the Porch Light
            </p>
            <h2
              id="welcome-letter-title"
              className="font-display italic text-2xl sm:text-[26px] font-medium text-[#2c190a] mt-1"
            >
              Dear friend,
            </h2>
          </header>

          <div className="space-y-2.5 text-[13.5px] leading-[1.68] text-[#3d2613]/92 font-light">
            <p>There is no rush here.</p>
            <p>
              The cabin is warm, the fire is already lit, and snow is falling quietly over the
              lake.
            </p>
            <p>
              Sit by the water whenever you want to breathe, trim the tree, put a record on the
              cabin radio, and if a star slips across the sky—make a wish.
            </p>
          </div>

          <footer className="pt-2 flex items-center justify-between gap-4 border-t border-[#7c562c]/18">
            <span className="font-display italic text-sm text-[#6a4724]/85">
              Take your time,
              <br />
              December
            </span>

            <button
              id="welcome-letter-dismiss"
              onClick={dismissWelcomeLetter}
              className="px-5 py-2 rounded-full border border-[#6c4723]/45 bg-[#6c4723]/12 text-[11px] uppercase tracking-[0.22em] font-medium text-[#2d1a0b] hover:bg-[#6c4723]/22 hover:border-[#5a3918]/70 transition cursor-pointer shadow-[0_1px_4px_rgba(90,57,24,0.12)]"
            >
              Let&apos;s go
            </button>
          </footer>
        </div>
      </article>
    </div>
  );
};

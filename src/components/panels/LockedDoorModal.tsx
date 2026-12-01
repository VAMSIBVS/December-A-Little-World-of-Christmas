import React, { useEffect, useState } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { getTimeUntilChristmasEve } from '../../utils/christmasEve';
import { PanelShell } from './PanelShell';

export const LockedDoorModal: React.FC = () => {
  const [countdown, setCountdown] = useState(() => getTimeUntilChristmasEve());

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getTimeUntilChristmasEve());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <PanelShell
      title={countdown.unlocked ? 'Christmas Eve Door' : 'A Quiet Locked Door'}
      subtitle={
        countdown.unlocked
          ? 'The latch gives softly in the midnight snow'
          : 'Built quietly into the back timber wall of the cabin'
      }
      variant="center"
    >
      <div className="py-2 text-center space-y-6">
        <div className="w-14 h-14 mx-auto rounded-full border border-[#ffd384]/35 bg-[#ffd384]/10 shadow-[0_0_28px_rgba(255,196,104,0.18)] flex items-center justify-center">
          {countdown.unlocked ? (
            <Sparkles className="w-6 h-6 text-[#ffd384]" />
          ) : (
            <Lock className="w-5 h-5 text-[#ffd384]" />
          )}
        </div>

        <div className="space-y-2 max-w-sm mx-auto">
          <p className="font-display text-2xl sm:text-3xl font-light text-[#f5efe6] leading-snug">
            Something special is waiting behind this door.
          </p>
          <p className="text-xs sm:text-sm tracking-[0.18em] uppercase text-[#ffd384]/85 pt-1">
            {countdown.unlocked ? 'Christmas Eve has arrived.' : 'Come back on Christmas Eve.'}
          </p>
        </div>

        {!countdown.unlocked && (
          <div className="pt-1">
            <div className="inline-grid grid-cols-4 gap-2.5 sm:gap-3 px-4 py-3.5 rounded-2xl border border-[#f5efe6]/12 bg-[#0b1323]/80">
              {[
                { label: 'Days', value: pad(countdown.days) },
                { label: 'Hours', value: pad(countdown.hours) },
                { label: 'Mins', value: pad(countdown.minutes) },
                { label: 'Secs', value: pad(countdown.seconds) },
              ].map((cell) => (
                <div key={cell.label} className="min-w-[3.2rem] text-center">
                  <div className="font-display text-2xl sm:text-3xl text-[#f5efe6] tabular-nums">
                    {cell.value}
                  </div>
                  <div className="text-[9px] tracking-[0.22em] uppercase text-[#f5efe6]/50 mt-0.5">
                    {cell.label}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#f5efe6]/45 mt-3">
              Unlocks on December 24
            </p>
          </div>
        )}
      </div>
    </PanelShell>
  );
};

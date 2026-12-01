import React, { useEffect, useState } from 'react';
import { getCountdownTime } from '../../scene/CountdownSign';
import { PanelShell } from './PanelShell';

export const CountdownModal: React.FC = () => {
  const [time, setTime] = useState(() => getCountdownTime());

  useEffect(() => {
    const id = window.setInterval(() => setTime(getCountdownTime()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <PanelShell
      title="Christmas Countdown"
      subtitle={time.isChristmas ? 'December 25 has arrived' : 'Counting every quiet moment until December 25'}
    >
      <div className="py-4 text-center space-y-6">
        {time.isChristmas ? (
          <div className="py-6">
            <div className="font-display text-5xl text-[#ffd384] tracking-wider">Merry Christmas</div>
            <p className="mt-3 text-sm text-[#f5efe6]/75">
              May your winter night be warm, peaceful, and bright.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Days', val: pad(time.days) },
              { label: 'Hours', val: pad(time.hours) },
              { label: 'Minutes', val: pad(time.minutes) },
              { label: 'Seconds', val: pad(time.seconds) },
            ].map((item) => (
              <div
                key={item.label}
                className="py-5 rounded-2xl border border-[#ffd384]/25 bg-[#f5efe6]/[0.03]"
              >
                <div className="font-display text-4xl sm:text-5xl text-[#ffd384]">{item.val}</div>
                <div className="mt-1.5 text-[10px] uppercase tracking-[0.24em] text-[#f5efe6]/60">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="font-display italic text-lg text-[#f5efe6]/70 max-w-md mx-auto">
          “Winter is not a season, it’s a celebration of stillness, light, and warmth shared indoors.”
        </p>
      </div>
    </PanelShell>
  );
};

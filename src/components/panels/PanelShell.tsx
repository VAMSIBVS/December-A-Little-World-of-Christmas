import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useWorld } from '../../store/worldStore';

interface PanelShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  variant?: 'center' | 'drawer-right';
  maxWidthClass?: string;
  theme?: 'default' | 'vintage-radio';
}

export const PanelShell: React.FC<PanelShellProps> = ({
  title,
  subtitle,
  children,
  variant = 'center',
  maxWidthClass = 'max-w-lg',
  theme = 'default',
}) => {
  const { setActivePanel } = useWorld();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePanel(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setActivePanel]);

  if (variant === 'drawer-right') {
    const isVintage = theme === 'vintage-radio';
    return (
      <aside
        className={`fixed top-20 right-5 bottom-20 w-[338px] max-w-[calc(100vw-2.5rem)] z-30 flex flex-col rounded-2xl animate-gentle-in overflow-hidden ${
          isVintage
            ? 'border border-[#c89f5d]/45 shadow-[0_26px_72px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(239,216,174,0.2)]'
            : 'border border-[#ffd384]/30 shadow-[0_24px_70px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,235,196,0.12)]'
        }`}
        style={
          isVintage
            ? {
                background: 'linear-gradient(172deg, #2b1a12 0%, #1d100b 55%, #150c08 100%)',
                boxShadow:
                  '0 26px 72px rgba(0,0,0,0.88), inset 0 0 0 1px rgba(200,159,93,0.14), inset 0 1px 0 rgba(239,216,174,0.18)',
              }
            : {
                backgroundColor: 'rgba(7, 13, 27, 0.88)',
                backdropFilter: 'blur(16px) saturate(135%)',
                WebkitBackdropFilter: 'blur(16px) saturate(135%)',
              }
        }
      >
        <div
          className={`px-5 py-4 flex items-start justify-between gap-3 ${
            isVintage
              ? 'border-b border-[#c89f5d]/25'
              : 'border-b border-[#f5efe6]/15'
          }`}
          style={{
            backgroundColor: isVintage ? 'rgba(42, 23, 15, 0.85)' : 'rgba(11, 20, 40, 0.55)',
          }}
        >
          <div>
            <h2
              className={`font-display text-2xl tracking-wide ${
                isVintage ? 'text-[#efe3c8]' : 'text-[#f5efe6]'
              }`}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className={`text-[11px] mt-0.5 ${
                  isVintage ? 'text-[#d9c49e]/75 italic' : 'text-[#f5efe6]/75'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            onClick={() => setActivePanel(null)}
            className={`p-1.5 rounded-full transition ${
              isVintage
                ? 'text-[#d9c49e]/80 hover:text-[#efe3c8] hover:bg-[#c89f5d]/20'
                : 'text-[#f5efe6]/75 hover:text-[#f5efe6] hover:bg-[#f5efe6]/15'
            }`}
            aria-label="Close panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </aside>
    );
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#040812]/55"
      onClick={() => setActivePanel(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidthClass} max-h-[82vh] flex flex-col rounded-2xl bg-[#070d1b]/90 border border-[#ffd384]/28 shadow-[0_24px_70px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,235,196,0.09)] animate-gentle-in overflow-hidden`}
        style={{
          backdropFilter: 'blur(16px) saturate(135%)',
          WebkitBackdropFilter: 'blur(16px) saturate(135%)',
        }}
      >
        <div className="px-6 py-4 border-b border-[#f5efe6]/14 flex items-start justify-between gap-4 bg-[#091224]/45">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl tracking-wide text-[#f5efe6]">{title}</h2>
            {subtitle && <p className="text-xs text-[#f5efe6]/75 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={() => setActivePanel(null)}
            className="p-1.5 rounded-full text-[#f5efe6]/70 hover:text-[#f5efe6] hover:bg-[#f5efe6]/12 transition"
            aria-label="Close panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

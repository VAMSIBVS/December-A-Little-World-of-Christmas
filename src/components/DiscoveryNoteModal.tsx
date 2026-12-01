import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useWorld } from '../store/worldStore';

export const DiscoveryNoteModal: React.FC = () => {
  const { activeDiscovery, closeDiscovery } = useWorld();

  useEffect(() => {
    if (!activeDiscovery) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDiscovery();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDiscovery, closeDiscovery]);

  if (!activeDiscovery) return null;

  return (
    <div
      id="discovery-note-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#030711]/55 animate-gentle-in"
      style={{
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
      }}
      onClick={closeDiscovery}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={activeDiscovery.title}
        className="w-full max-w-md rounded-2xl bg-[#070f20]/90 border border-[#ffd384]/28 shadow-[0_24px_64px_rgba(0,0,0,0.75)] p-6 sm:p-7 text-[#f5efe6] relative space-y-4"
        style={{
          backdropFilter: 'blur(16px) saturate(125%)',
          WebkitBackdropFilter: 'blur(16px) saturate(125%)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={closeDiscovery}
          aria-label="Close memory note"
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#f5efe6]/55 hover:text-[#ffd384] hover:bg-[#f5efe6]/8 transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 pr-6">
          <div className="text-[10px] tracking-[0.22em] uppercase text-[#ffd384]/80">
            {activeDiscovery.subtitle}
          </div>
          <h2 className="font-display text-2xl text-[#f5efe6]">{activeDiscovery.title}</h2>
        </div>

        <p className="text-sm text-[#f5efe6]/86 leading-relaxed">{activeDiscovery.body}</p>

        {activeDiscovery.signature && (
          <div className="font-display italic text-base text-[#ffd384]/85 text-right pt-1">
            {activeDiscovery.signature}
          </div>
        )}

        <div className="pt-2 flex justify-center">
          <button
            onClick={closeDiscovery}
            className="px-5 py-2 rounded-full border border-[#ffd384]/35 bg-[#ffd384]/12 text-[11px] tracking-[0.18em] uppercase text-[#ffd384] hover:bg-[#ffd384]/22 transition"
          >
            Return to the Snow
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useWorld } from '../store/worldStore';

const QUIET_MOMENTS = [
  'Snow doesn’t hurry — it just arrives.',
  'Somewhere inside, the fire is still warm.',
  'A quiet December night asks nothing of you.',
  'Listen closely — even the pines are resting.',
  'Take a breath. There’s nowhere else you need to be right now.',
  'Warm light in a cold wood is enough.',
  'The lake remembers every winter moonlight.',
];

export const QuietMomentToast: React.FC = () => {
  const {
    entered,
    enteringTransition,
    isCinematic,
    justStayHere,
    activePanel,
    activeDiscovery,
    welcomeLetterState,
    isTabHidden,
  } = useWorld();

  const [message, setMessage] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  const deckRef = useRef<string[]>([]);
  const nextAtRef = useRef<number>(Date.now() + 48_000 + Math.random() * 20_000);
  const hideTimerRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);

  const blocked =
    !entered ||
    enteringTransition ||
    isCinematic ||
    justStayHere ||
    activePanel !== null ||
    activeDiscovery !== null ||
    welcomeLetterState !== 'hidden' ||
    isTabHidden;

  const pickNextMessage = useCallback(() => {
    if (deckRef.current.length === 0) {
      const copy = [...QUIET_MOMENTS];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      deckRef.current = copy;
    }
    return deckRef.current.pop()!;
  }, []);

  const showNow = useCallback(
    (forcedLine?: string) => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);

      setMessage(forcedLine ?? pickNextMessage());
      setVisible(true);

      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 7800);

      clearTimerRef.current = window.setTimeout(() => {
        setMessage(null);
      }, 9000);

      nextAtRef.current = Date.now() + 78_000 + Math.random() * 42_000;
    },
    [pickNextMessage],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as unknown as Record<string, unknown>).__DECEMBER_QUIET_MOMENT__ = {
      showNow: (line?: string) => showNow(line),
      getCurrent: () => ({ message, visible }),
    };
  }, [showNow, message, visible]);

  useEffect(() => {
    if (blocked) {
      setVisible(false);
      return;
    }
    const id = window.setInterval(() => {
      if (Date.now() >= nextAtRef.current && !visible) {
        showNow();
      }
    }, 3000);
    return () => window.clearInterval(id);
  }, [blocked, visible, showNow]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
      if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
    };
  }, []);

  if (!message || blocked) return null;

  return (
    <div
      id="quiet-moment-toast"
      className={`pointer-events-none fixed inset-x-0 bottom-20 z-10 flex justify-center px-4 transition-opacity duration-1000 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <p className="font-display italic text-sm sm:text-base tracking-wide text-[#f5efe6]/72 bg-[#060c1a]/55 border border-[#f5efe6]/10 px-4 py-1.5 rounded-full drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
        {message}
      </p>
    </div>
  );
};

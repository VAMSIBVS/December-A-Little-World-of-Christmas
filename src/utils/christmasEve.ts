export interface ChristmasEveCountdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  unlocked: boolean;
}

/**
 * Unlocks only on local December 24–25 so the secret door stays mysterious until Christmas Eve.
 */
export function isChristmasEveUnlocked(now: Date = new Date()): boolean {
  const month = now.getMonth(); // 11 = December
  const day = now.getDate();
  return month === 11 && (day === 24 || day === 25);
}

export function getTimeUntilChristmasEve(now: Date = new Date()): ChristmasEveCountdown {
  if (isChristmasEveUnlocked(now)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, unlocked: true };
  }

  let year = now.getFullYear();
  const dec26ThisYear = new Date(year, 11, 26, 0, 0, 0, 0);
  if (now >= dec26ThisYear) {
    year += 1;
  }

  const target = new Date(year, 11, 24, 0, 0, 0, 0);
  const diffMs = Math.max(0, target.getTime() - now.getTime());

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, unlocked: false };
}

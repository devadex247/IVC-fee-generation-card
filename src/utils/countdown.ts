export interface CountdownSnapshot {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  daysStr: string;
  hoursStr: string;
  minutesStr: string;
  secondsStr: string;
  status: 'upcoming' | 'live' | 'ended';
}

// December 25th, 2026 at 00:00 WAT (West Africa Time, UTC+01:00 - Lagos, Nigeria)
export const IVC_START_TIMESTAMP = new Date('2026-12-25T00:00:00+01:00').getTime();
export const IVC_END_TIMESTAMP = new Date('2027-01-01T23:59:59+01:00').getTime();

function padTwo(val: number): string {
  return String(Math.max(0, Math.floor(val))).padStart(2, '0');
}

export function getCountdownSnapshot(nowMs: number = Date.now()): CountdownSnapshot {
  const diff = IVC_START_TIMESTAMP - nowMs;

  if (diff <= 0) {
    const isLive = nowMs <= IVC_END_TIMESTAMP;
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      daysStr: '00',
      hoursStr: '00',
      minutesStr: '00',
      secondsStr: '00',
      status: isLive ? 'live' : 'ended',
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    daysStr: padTwo(days),
    hoursStr: padTwo(hours),
    minutesStr: padTwo(minutes),
    secondsStr: padTwo(seconds),
    status: 'upcoming',
  };
}

export interface DurationParts {
  hours: number;
  minutes: number;
  seconds: number;
}

export function splitDuration(totalSeconds: number): DurationParts {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  return {
    hours: Math.floor(safeSeconds / 3600),
    minutes: Math.floor(safeSeconds / 60) % 60,
    seconds: safeSeconds % 60
  };
}

export function secondsUntil(endDate: string): number {
  return Math.floor((new Date(endDate).getTime() - Date.now()) / 1000);
}

// "1س 20د 5ث" style label used by offer countdowns.
export function formatArabicDuration(totalSeconds: number): string {
  const { hours, minutes, seconds } = splitDuration(totalSeconds);
  const hoursLabel = hours > 0 ? `${hours}س ` : "";
  return `${hoursLabel}${minutes}د ${seconds}ث`;
}

// "MM:SS" clock label used by the preparation timer.
export function formatClock(totalSeconds: number): string {
  const { hours, minutes, seconds } = splitDuration(totalSeconds);
  const totalMinutes = hours * 60 + minutes;
  return `${totalMinutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

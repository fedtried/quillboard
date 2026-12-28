/** Average adult silent reading speed in words per minute. Used everywhere so every screen agrees. */
export const DEFAULT_WPM = 238;

export const READING_SPEEDS = [
  { label: 'Slower reader', wpm: 200 },
  { label: 'Average reader', wpm: DEFAULT_WPM },
  { label: 'Faster reader', wpm: 300 },
] as const;

/** "under 1 min", "12 min", "1 h 05 min". Empty text gives "0 min". */
export function formatReadingTime(words: number, wpm = DEFAULT_WPM): string {
  if (!words || words <= 0) return '0 min';
  const minutes = words / wpm;
  if (minutes < 1) return 'under 1 min';
  const total = Math.round(minutes);
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h} h ${String(m).padStart(2, '0')} min`;
}

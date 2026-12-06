import type { IWalkPace } from "../IWalkPace";

/** Read station progress using the paired film second when it is available. */
export function prepareTimedProgress(
  pace: IWalkPace,
  distance: number,
  lag: number,
  travel: (film: number) => number,
): (t: number, film?: number) => number {
  const start: number = pace.progress(0);
  return (t: number, film?: number): number => {
    const local: number = t - lag;
    if (local >= pace.last) return distance;
    if (local <= 0) return start;
    return film === undefined
      ? pace.progress(local)
      : distance * Math.min(1, travel(film));
  };
}

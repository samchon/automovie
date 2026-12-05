import { AutoMovieEngineMath } from "@automovie/engine";

/** Read the first sampled contact and keep its position on the authored interval. */
export function readFirstStrikingContact(
  gap: (t: number) => number,
  start: number,
  end: number,
  step: number,
): number | undefined {
  if (step <= 0) throw new Error("A contact scan step is positive");
  if (gap(start) <= 0) return start;
  let previous: number = start;
  for (let k: number = 1; ; k++) {
    const t: number = Math.min(end, start + k * step);
    if (gap(t) <= 0)
      return AutoMovieEngineMath.bracketedBisection(
        (t: number): boolean => gap(t) > 0,
        previous,
        t,
        (t - previous) / 2 ** 24,
      );
    if (t >= end) return undefined;
    previous = t;
  }
}

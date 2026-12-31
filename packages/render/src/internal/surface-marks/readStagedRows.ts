import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Read a motion for each picture, and as much oftener as its marks need to join in a track.
 *
 * @param partsBetween Into how many even parts the time between two readings has to be divided.
 * @returns The readings, and whether every movement got as many as it needs.
 */
export function readStagedRows<T>(
  read: (second: number) => T,
  { start, end }: IAutoMovieMotionInterval,
  partsBetween: (from: T, to: T) => number,
): { readonly rows: readonly T[]; readonly whole: boolean } {
  if (start === end) return { rows: [read(start)], whole: true };
  const count: number = Math.max(
    1,
    Math.ceil((end - start) / AutoMovieGeometryMotionSampling.FRAME_STEP),
  );
  const rows: T[] = [read(start)];
  let whole: boolean = true;
  let from: number = start;
  for (let step: number = 1; step <= count; ++step) {
    const to: number = step === count ? end : start + ((end - start) * step) / count;
    const next: T = read(to);
    const needed: number = partsBetween(rows.at(-1)!, next);
    if (needed > MOST) whole = false;
    const parts: number = Math.min(MOST, needed);
    for (let part: number = 1; part < parts; ++part)
      rows.push(read(from + ((to - from) * part) / parts));
    rows.push(next);
    from = to;
  }
  return { rows, whole };
}

/**
 * Most readings for one picture.
 *
 * A part is a sixth of the width of a solid, or half of a thin one, so this one goes at least ten times its own
 * width within a picture. A faster one is told and its track shows gaps, because each reading poses all bodies.
 */
const MOST: number = 64;

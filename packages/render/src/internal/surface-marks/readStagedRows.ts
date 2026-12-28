import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMotionSampling,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedSample,
} from "@automovie/interface";

/**
 * Read a motion so often that no link goes farther than `move` between two readings, up to a
 * most. That is half the least side of what presses, so the marks of two readings overlap in
 * a track.
 */
export function readStagedRows(
  read: (second: number) => IAutoMovieStagedSample,
  { start, end }: IAutoMovieMotionInterval,
  move: number,
): readonly IAutoMovieStagedSample[] {
  if (start === end) return [read(start)];
  const count: number = Math.max(
    1,
    Math.ceil((end - start) / AutoMovieGeometryMotionSampling.FRAME_STEP),
  );
  const out: IAutoMovieStagedSample[] = [read(start)];
  for (let step: number = 1; step <= count; ++step) {
    const [from, to]: readonly [number, number] = [step - 1, step].map(
      (one): number => one === count ? end : start + ((end - start) * one) / count,
    ) as [number, number];
    const next: IAutoMovieStagedSample = read(to);
    const parts: number = Math.min(
      MOST,
      Math.ceil(wayOf(out.at(-1)!, next) / move) || 1,
    );
    for (let part: number = 1; part < parts; ++part)
      out.push(read(from + ((to - from) * part) / parts));
    out.push(next);
  }
  return out;
}

/** Most readings in one step, for a link that moves faster than its marks are seen. */
const MOST: number = 8;

/** The greatest way of a link between two samples, metres. */
function wayOf(
  { bodies }: IAutoMovieStagedSample,
  next: IAutoMovieStagedSample,
): number {
  let way: number = 0;
  for (const [number, a] of bodies.entries()) {
    const b: IAutoMovieStagedSample["bodies"][number] = next.bodies[number]!;
    if (a.type !== "present" || b.type !== "present") continue;
    for (let at: number = 0; at < a.frames.length; at += 7)
      way = Math.max(way, AutoMovieGeometryMath.hypot(
        a.frames[at]! - b.frames[at]!,
        a.frames[at + 1]! - b.frames[at + 1]!,
        a.frames[at + 2]! - b.frames[at + 2]!,
      ));
  }
  return way;
}

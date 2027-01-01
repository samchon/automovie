import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseTrack } from "./ILooseTrack";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { readMover } from "./readMover";

/**
 * Take the points of one part out of the frames, in the axes of what leads or of the world.
 *
 * World tracks can read each accepted step in place. Only a change of axes needs writable copies.
 *
 * @param mover Number of the link among what leads, or -1 for the world.
 * @param framesRead Both carrier frames already read for a rejected single-frame standing fit.
 */
export function trackMatter(
  { movers }: ILooseCase,
  { first, count }: ILooseMatter,
  mover: number,
  spans: readonly (readonly ILooseFrame[])[],
  workspace?: ILooseWorkspace,
  framesRead?: readonly Float64Array[],
): readonly ILooseTrack[] {
  return spans.flatMap((frames, span) => frames.map((
    { start, end, states, jumps },
  ): ILooseTrack => ({
    // The two sides of an impact share one second.
    start, end, span, ...(jumps && { jumps }),
    states: states.map(({ second, places, speeds }, at) => {
      workspace?.work.debit("operations");
      const from: number = 3 * first;
      const to: number = 3 * (first + count);
      if (mover < 0) return { second, places: places.subarray(from, to), speeds: speeds.subarray(from, to) };
      workspace?.doubles(6 * count);
      workspace?.work.debit("operations", count);
      const own: Float64Array = places.slice(from, to);
      const rates: Float64Array = speeds.slice(from, to);
      enterFrame(framesRead?.[at] ?? readMover(movers[mover], null, second, at === 0 ? "right" : "left"), own, rates);
      return { second, places: own, speeds: rates };
    }),
  })));
}

/** Write places and speeds of the world as those that a frame in motion sees. */
export function enterFrame(
  frame: Float64Array,
  places: Float64Array,
  speeds: Float64Array,
): void {
  const wx = frame[15];
  const wy = frame[16];
  const wz = frame[17];
  for (let at: number = 0; at < places.length; at += 3) {
    const x = places[at] - frame[0];
    const y = places[at + 1] - frame[1];
    const z = places[at + 2] - frame[2];
    const u: number = speeds[at] - frame[12] - (wy * z - wz * y);
    const v: number = speeds[at + 1] - frame[13] - (wz * x - wx * z);
    const w: number = speeds[at + 2] - frame[14] - (wx * y - wy * x);
    for (let axis: number = 0; axis < 3; ++axis) {
      places[at +
        axis] =
        frame[3 +
        axis] * x + frame[6 +
        axis] * y + frame[9 +
        axis] * z;
      speeds[at +
        axis] =
        frame[3 +
        axis] * u + frame[6 +
        axis] * v + frame[9 +
        axis] * w;
    }
  }
}

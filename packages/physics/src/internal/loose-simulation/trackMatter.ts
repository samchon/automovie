import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseTrack } from "./ILooseTrack";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import { enterFrame } from "./enterFrame";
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

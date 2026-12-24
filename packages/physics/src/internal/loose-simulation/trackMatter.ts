import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseTrack } from "./ILooseTrack";
import { readMover } from "./readMover";

/**
 * Take the points of one part out of the frames, in the axes of what leads or of the world.
 *
 * A frame of small steps keeps fewer states than it has steps. Its parts are then those between these states,
 * because nothing finer is known of it.
 *
 * @param mover Number of the link among what leads, or -1 for the world.
 */
export function trackMatter(
  { movers }: ILooseCase,
  { first, count }: ILooseMatter,
  mover: number,
  spans: readonly (readonly ILooseFrame[])[],
): readonly ILooseTrack[] {
  return spans.flatMap((frames, span) => frames.map((
    { start, end, count: parts, states },
  ): ILooseTrack => ({
    start, end, span, count: Math.min(parts, states.length - 1),
    states: states.map(({ second, places, speeds }, at) => {
      const own: Float64Array = places.slice(3 * first, 3 * (first + count));
      const rates: Float64Array = speeds.slice(3 * first, 3 * (first + count));
      if (mover >= 0)
        enterFrame(readMover(movers[mover], null, second, at === 0 ? "right" : "left"), own, rates);
      return { second, places: own, speeds: rates };
    }),
  })));
}

/** Write places and speeds of the world as those that a frame in motion sees. */
function enterFrame(
  frame: Float64Array,
  places: Float64Array,
  speeds: Float64Array,
): void {
  const [wx, wy, wz]: readonly number[] = [frame[15], frame[16], frame[17]];
  for (let at: number = 0; at < places.length; at += 3) {
    const [x, y, z]: readonly number[] = [0, 1, 2].map(
      (axis) => places[at + axis] - frame[axis],
    );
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

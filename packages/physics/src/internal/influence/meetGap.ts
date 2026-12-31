import { SPARE } from "../free-flight/SPARE";
import type { IFrameGap } from "./IFrameGap";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound how far the speed of a place on a link against that of a frame at the same place can differ, metres per second.
 *
 * @param far Greatest distance between that place and the frame in the state that is read, metres.
 * @param moved How far a frame on the link in that place differs.
 * @param water How far the other frame differs.
 * @returns The change through the place of the root, and that through its speeds.
 */
export function meetGap(
  far: number,
  moved: IFrameGap,
  water: IFrameGap,
): { readonly placed: number; readonly sped: number } {
  const shift: number = (moved.place + water.place) * (1 + SPARE);
  return {
    placed: (moved.drift + water.drift + sizeTimes(water.sway, far) + sizeTimes(water.turning, shift)) * (1 + SPARE),
    sped: (moved.slip + water.slip + sizeTimes(water.spin, (far + shift) * (1 + SPARE))) * (1 + SPARE),
  };
}

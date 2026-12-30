import type { IGapTurn } from "./IGapTurn";
import { turnGapAxes } from "./turnGapAxes";

/** The frame of a moving surface at a share of the time. */
export function placeGapTurn(
  motion: Omit<IGapTurn, "off">,
  share: number,
  frame: Float64Array = new Float64Array(12),
): Float64Array {
  const { middle, start, way, size }: Omit<IGapTurn, "off"> = motion;
  const axes: Float64Array = turnGapAxes(motion, share, frame);
  for (let i: number = 0; i < 9; ++i) frame[i] = axes[i]! * size[Math.floor(i / 3)]!;
  for (let axis: number = 0; axis < 3; ++axis)
    frame[9 + axis] =
      start[axis]! +
      way[axis]! * share -
      (frame[axis]! * middle[0]! + frame[3 + axis]! * middle[1]! + frame[6 + axis]! * middle[2]!);
  return frame;
}

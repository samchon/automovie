import { lowerSum } from "../clearance/lowerSum";
import { turnDirection } from "../clearance/turnDirection";
import { upperSum } from "../clearance/upperSum";

/** Enclose a placed local ball, including the clearance of its link. */
export function writeBallBox(
  poses: Float64Array,
  at: number,
  balls: Float64Array,
  base: number,
  radius: number,
  offset: Float64Array,
  boxes: Float64Array,
  box: number,
): void {
  const x = balls[base]!, y = balls[base + 1]!, z = balls[base + 2]!;
  const turned = (x !== 0 || y !== 0 || z !== 0)
    && (poses[at + 3] !== 0 || poses[at + 4] !== 0 || poses[at + 5] !== 0);
  // Cover the two cross products before adding a possibly much larger origin.
  if (turned && radius < Infinity) {
    const size = Math.abs(x) + Math.abs(y) + Math.abs(z);
    // Every partial sum of a turn by a unit quaternion stays below eight times this size.
    if (8 * size === Infinity) radius = Infinity;
    else {
      turnDirection(poses, at, 1, x, y, z, offset);
      radius = upperSum(radius, 128 * (Number.EPSILON * size + Number.MIN_VALUE));
    }
  }
  if (radius === Infinity) {
    boxes.fill(-Infinity, box, box + 3);
    boxes.fill(Infinity, box + 3, box + 6);
    return;
  }
  for (let axis = 0; axis < 3; ++axis) {
    const center = turned ? offset[axis]! : balls[base + axis]!;
    const origin = poses[at + axis]!;
    boxes[box + axis] = lowerSum(origin, lowerSum(center, -radius));
    boxes[box + axis + 3] = upperSum(origin, upperSum(center, radius));
  }
}

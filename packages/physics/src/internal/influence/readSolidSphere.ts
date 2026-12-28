import type { IAutoMovieRigSolid } from "@automovie/interface";

import { FRAME } from "./FRAME";
import { readPoint } from "./readPoint";
import { writeStillFrame } from "./writeStillFrame";

/**
 * Read a sphere around a solid, in the axes of its link.
 *
 * @returns Middle and radius in metres, or `null` for a ground.
 */
export function readSolidSphere(
  solid: IAutoMovieRigSolid,
): [x: number, y: number, z: number, radius: number] | null {
  if (solid.kind === "terrain") return null;
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame(solid.transform, frame, 0);
  const at = (
    x: number,
    y: number,
    z: number,
    radius: number,
  ): [number, number, number, number] =>
    [...readPoint(frame, 0, { x, y, z }), radius];
  if (solid.kind === "sphere") return at(0, 0, 0, solid.radius);
  if (solid.kind === "capsule")
    return at(0, 0, 0, solid.radius + solid.halfLength);
  if (solid.kind === "cylinder")
    return at(0, 0, 0, Math.sqrt(solid.radius * solid.radius + solid.halfLength * solid.halfLength));
  if (solid.kind === "box") {
    const { x, y, z } = solid.halfExtents;
    return at(0, 0, 0, Math.sqrt(x * x + y * y + z * z));
  }
  const points: ArrayLike<number> = solid.kind === "mesh"
    ? solid.positions
    : solid.points.flatMap(({ x, y, z }) => [x, y, z]);
  const low: number[] = [Infinity, Infinity, Infinity];
  const high: number[] = [-Infinity, -Infinity, -Infinity];
  for (let k: number = 0; k < points.length; ++k) {
    low[k % 3] = Math.min(low[k % 3], points[k]);
    high[k % 3] = Math.max(high[k % 3], points[k]);
  }
  const middle: readonly number[] = low.map(
    (value, axis) => (value + high[axis]) / 2,
  );
  let most: number = 0;
  for (let k: number = 0; k < points.length; k += 3) {
    const dx: number = points[k] - middle[0];
    const dy: number = points[k + 1] - middle[1];
    const dz: number = points[k + 2] - middle[2];
    most = Math.max(most, dx * dx + dy * dy + dz * dz);
  }
  return at(middle[0], middle[1], middle[2], Math.sqrt(most));
}

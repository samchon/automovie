import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { writeAttitude } from "./writeAttitude";

/**
 * Read a stored movement at a second as a frame in motion.
 *
 * The turning speed is twice the rate of the stored quaternion times its inverse, which
 * holds for a quaternion of any length.
 *
 * @param side Whose rates count at a knot: those before it or those after it.
 */
export function readMoveFrame(
  { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  second: number,
  out: Float64Array,
  at: number,
  side: "left" | "right" = "right",
): void {
  const values: Float64Array = new Float64Array(7);
  const rates: Float64Array = new Float64Array(7);
  Cubic.readStagedCurve(place, second, side, values, rates, 0);
  Cubic.readStagedCurve(attitude, second, side, values, rates, 3);
  const [px, py, pz, x, y, z, w] = values;
  const [vx, vy, vz, dx, dy, dz, dw] = rates;
  out[at] = px;
  out[at + 1] = py;
  out[at + 2] = pz;
  writeAttitude(x, y, z, w, out, at + 3);
  out[at + 12] = vx;
  out[at + 13] = vy;
  out[at + 14] = vz;
  const s: number = 2 / (x * x + y * y + z * z + w * w);
  out[at + 15] = s * (w * dx - dw * x + y * dz - z * dy);
  out[at + 16] = s * (w * dy - dw * y + z * dx - x * dz);
  out[at + 17] = s * (w * dz - dw * z + x * dy - y * dx);
}

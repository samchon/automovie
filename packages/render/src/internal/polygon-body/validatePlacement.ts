import type { IAutoMovieHumanBonePlacement } from "@automovie/interface";

/** Check placement tuples using the drawing's squared-quaternion tolerance. */
export function validatePlacement(placement: IAutoMovieHumanBonePlacement): void {
  const p: IAutoMovieHumanBonePlacement["position"] = placement.position;
  const q: IAutoMovieHumanBonePlacement["rotation"] = placement.rotation;
  if (
    p.length !== 3 ||
    q.length !== 4 ||
    Math.abs(q[0] ** 2 + q[1] ** 2 + q[2] ** 2 + q[3] ** 2 - 1) > 1e-6
  )
    throw new Error(`Invalid or duplicate polygon placement: ${placement.bone}`);
}

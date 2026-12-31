import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import { boundCurveMotion } from "./boundCurveMotion";

/** Bound the stored quaternion of a movement over `[from, to)`, in which it has no knot, with the range of its length. */
export function boundAttitude(
  attitude: AutoMoviePhysicsInfluencePreparing.IMove["attitude"],
  from: number,
  to: number,
): ReturnType<typeof boundCurveMotion> & {
  /** Its least length. Not above 0 where it may lose it. */
  readonly shortest: number;

  /** Its greatest length. */
  readonly longest: number;
} {
  const spin: ReturnType<typeof boundCurveMotion> = boundCurveMotion(attitude, from, to);
  const begun: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, from, "right", begun);
  const [x, y, z, w]: Float64Array = begun;
  const length: number = Math.sqrt(x! * x! + y! * y! + z! * z! + w! * w!);
  const blur: number = 2 * SPARE * spin.reach;
  const way: number = upperProduct(spin.speed, upperSum(to, -from));
  return { ...spin, shortest: lowerSum(length - blur, -way), longest: upperSum(length + blur, way) };
}

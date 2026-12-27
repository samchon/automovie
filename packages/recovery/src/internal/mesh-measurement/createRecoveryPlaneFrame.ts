import {
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMoviePlaneFrame,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";

/**
 * Build a right-handed orthonormal cutting frame from finite Cartesian
 * tuples.
 *
 * Only the directions of the normal and the reference count, not their lengths.
 * The part of the unit reference in the plane is the sine of its angle to the
 * normal, and its rounding error is a few units in the last place. The reference
 * is refused where that error is as large as the sine itself.
 */
export function createRecoveryPlaneFrame(
  origin: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  reference: AutoMovieVector3Tuple,
  normalPath: string = "$input.normal",
): IAutoMovieResult<IAutoMoviePlaneFrame, IAutoMovieRecoveryError.IAdmission, null> {
  if (AutoMovieGeometrySolidVector.norm(normal) === 0)
    return refuseRecoveryAdmission(normalPath, normal, "A nonzero plane normal.",
      "Cutting plane normal is zero", "Supply the registered sweep direction.");
  const n: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple(
    normal,
  );
  const direction: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple(
    reference,
  );
  const projected: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    direction,
    AutoMovieGeometrySolidVector.scale(
      n,
      AutoMovieGeometrySolidVector.dot(direction, n),
    ),
  );
  const sine: number = AutoMovieGeometrySolidVector.norm(projected);
  if (sine <= 4 * Number.EPSILON)
    return refuseRecoveryAdmission("$input.reference", { reference, sine },
      "A reference direction that differs from the normal by more than rounding.",
      "Plane reference is parallel to its normal", "Choose a reference direction away from the normal.");
  const v: AutoMovieVector3Tuple = AutoMovieGeometryVector3.normalizeTuple(
    projected,
  );
  return {
    success: true,
    value: { origin, n, u: AutoMovieGeometrySolidVector.cross(v, n), v },
  };
}

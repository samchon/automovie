import {
  AutoMovieEngineSolidVector,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";

/**
 * Build a right-handed orthonormal cutting frame from finite Cartesian
 * tuples.
 */
export function createRecoveryPlaneFrame(
  origin: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  reference: AutoMovieVector3Tuple,
): IAutoMoviePlaneFrame {
  if (AutoMovieEngineSolidVector.norm(normal) === 0) throw new Error("Cutting plane normal is zero");
  const n: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    normal,
  );
  const projected: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    reference,
    AutoMovieEngineSolidVector.scale(
      n,
      AutoMovieEngineSolidVector.dot(reference, n),
    ),
  );
  if (AutoMovieEngineSolidVector.norm(projected) < 1e-6)
    throw new Error("Plane reference is parallel to its normal");
  const v: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    projected,
  );
  return { origin, n, u: AutoMovieEngineSolidVector.cross(v, n), v };
}

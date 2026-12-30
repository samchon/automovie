import { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShapePairContact,
  IAutoMoviePreparePhysicalGeometry,
} from "@automovie/interface";

interface IGap {
  near: number;
  far: number;
  distance: number;
}

/**
 * Read one witness and the directed gap of the same placed pair.
 *
 * For a binary64 prediction, the exact gap fits iff its least binary64
 * upper bound fits. Inspection also needs the lower endpoint for depth.
 */
export function readPhysicalContact(
  a: IAutoMoviePreparePhysicalGeometry.ICollider,
  b: IAutoMoviePreparePhysicalGeometry.ICollider,
  prediction: number,
  gap: IGap = { near: 0, far: 0, distance: 0 },
  read: ReturnType<typeof AutoMovieGeometryPhysics.prepareShapePairContact> =
    AutoMovieGeometryPhysics.prepareShapePairContact(a.shape, b.shape),
): IAutoMoviePhysicalShapePairContact | null {
  const hit: IAutoMoviePhysicalShapePairContact | null =
    read(a.pose, b.pose, prediction, gap);
  return hit !== null && gap.far <= prediction ? hit : null;
}

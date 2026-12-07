import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShapeHull,
} from "@automovie/interface";

/**
 * A hull's face planes packed four numbers each, the normal then the offset, in
 * the hull's own frame: the same for every posed frame of the same hull (a fit
 * frames a fresh pose's colliders, the planes do not move with it).
 */
export function prepareHumanShapeFramingPlanes(shape: IAutoMoviePhysicalShapeHull): Float64Array {
  const faces: IAutoMoviePhysicalHullFaces.IHull["faces"] =
    AutoMovieEnginePhysics.physicalShapeHull(shape).faces;
  const packed: Float64Array = new Float64Array(4 * faces.length);
  faces.forEach(
    (face: IAutoMoviePhysicalHullFaces.IFace, index: number): void => {
      packed[4 * index] = face.normal.x;
      packed[4 * index + 1] = face.normal.y;
      packed[4 * index + 2] = face.normal.z;
      packed[4 * index + 3] = face.offset;
    },
  );
  return packed;
}

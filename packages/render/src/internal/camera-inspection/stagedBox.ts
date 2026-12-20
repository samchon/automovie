import { AutoMovieCoreStaging } from "@automovie/core";
import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type {
  IAutoMovieStageSetPiece,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The world box of one staged piece: its model's rest extent with all eight
 * corners carried through its staged transform.
 */
export function stagedBox(
  piece: IAutoMovieStageSetPiece,
  rest: IAutoMovieSubjectBox,
): IAutoMovieSubjectBox {
  const matrix: number[] = AutoMovieCoreStaging.setPieceMatrix(piece);
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const x of [rest.min.x, rest.max.x])
    for (const y of [rest.min.y, rest.max.y])
      for (const z of [rest.min.z, rest.max.z]) {
        const corner: IAutoMovieVector3 = AutoMovieGeometryMatrix4.transformPoint(
          matrix,
          { x, y, z },
        );
        min.x = Math.min(min.x, corner.x);
        min.y = Math.min(min.y, corner.y);
        min.z = Math.min(min.z, corner.z);
        max.x = Math.max(max.x, corner.x);
        max.y = Math.max(max.y, corner.y);
        max.z = Math.max(max.z, corner.z);
      }
  return { min, max };
}

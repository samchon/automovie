import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";
import { humanInteractionMeshSideAt } from "./humanInteractionMeshSideAt";
import { humanInteractionMeshSideTriple } from "./humanInteractionMeshSideTriple";

/*
 * A side's oriented determinant divided by the reference face area.
 * Parameter x: The points, x then y then z by point.
 * Parameter side: The side.
 * Returns: Metres; positive where the side is kept.
 */
export function humanInteractionMeshSideValue(x: Float64Array, side: IHumanInteractionMeshSideSide): number {
  const [a, b, c, d] = side.corners;
  const p: IAutoMovieVector3 = humanInteractionMeshSideAt(x, a);
  return (
    humanInteractionMeshSideTriple(
      AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(x, b), p),
      AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(x, c), p),
      AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(x, d), p),
    ) / side.area
  );
}

import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";
import { humanInteractionMeshSideAt } from "./humanInteractionMeshSideAt";

/*
 * The gradient of a side's signed altitude for the barrier model.
 * Parameter x: The points, x then y then z by point.
 * Parameter side: The side.
 * Returns: Its twelve sparse Cartesian derivatives.
 */
export function humanInteractionMeshSideGradient(x: Float64Array, side: IHumanInteractionMeshSideSide): IGradient {
  const [a, b, c, d] = side.corners;
  const e1: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(x, b), humanInteractionMeshSideAt(x, a));
  const e2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(x, c), humanInteractionMeshSideAt(x, a));
  const e3: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(x, d), humanInteractionMeshSideAt(x, a));
  const gb: IAutoMovieVector3 = AutoMovieEngineVector3.cross(e2, e3);
  const gc: IAutoMovieVector3 = AutoMovieEngineVector3.cross(e3, e1);
  const gd: IAutoMovieVector3 = AutoMovieEngineVector3.cross(e1, e2);
  const ga: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(AutoMovieEngineVector3.add(gb, gc), gd),
    -1,
  );
  return {
    index: side.corners.flatMap((i: number): number[] => [
      3 * i,
      3 * i + 1,
      3 * i + 2,
    ]),
    coef: [ga, gb, gc, gd].flatMap((g: IAutoMovieVector3): number[] => [
      g.x / side.area,
      g.y / side.area,
      g.z / side.area,
    ]),
  };
}

/*
 * The indexed gradient of one signed altitude.
 */
interface IGradient {
  /*
   * The affine coordinate index of each entry.
   */
  index: number[];

  /*
   * The derivative of the altitude at each coordinate.
   */
  coef: number[];
}

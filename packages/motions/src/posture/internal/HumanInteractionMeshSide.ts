import { AutoMovieEngineVector3, AutoMovieEngineCurve } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";

/*
 * A side's oriented determinant divided by the reference face area.
 * Parameter x: The points, x then y then z by point.
 * Parameter side: The side.
 * Returns: Metres; positive where the side is kept.
 */
export function humanInteractionMeshSideValue(x: Float64Array, side: IHumanInteractionMeshSideSide): number {
  const [a, b, c, d] = side.corners;
  const p: IAutoMovieVector3 = at(x, a);
  return (
    triple(
      AutoMovieEngineVector3.subtract(at(x, b), p),
      AutoMovieEngineVector3.subtract(at(x, c), p),
      AutoMovieEngineVector3.subtract(at(x, d), p),
    ) / side.area
  );
}

/*
 * The gradient of a side's signed altitude for the barrier model.
 * Parameter x: The points, x then y then z by point.
 * Parameter side: The side.
 * Returns: Its twelve sparse Cartesian derivatives.
 */
export function humanInteractionMeshSideGradient(x: Float64Array, side: IHumanInteractionMeshSideSide): IGradient {
  const [a, b, c, d] = side.corners;
  const e1: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at(x, b), at(x, a));
  const e2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at(x, c), at(x, a));
  const e3: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at(x, d), at(x, a));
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
 * Largest admissible fraction of a Cartesian step.
 * Parameter x: The orientation-preserving iterate.
 * Parameter step: The proposed Cartesian displacement.
 * Parameter sides: The recorded elements.
 * Returns: One, or the first conservative compression event on the step.
 */
export function humanInteractionMeshSideLimit(
  x: Float64Array,
  step: Float64Array,
  sides: readonly IHumanInteractionMeshSideSide[],
): number {
  let fraction: number = 1;
  for (const side of sides) {
    const [a, b, c, d] = side.corners;
    const origin: IAutoMovieVector3 = at(x, a);
    const move: IAutoMovieVector3 = at(step, a);
    const e1: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at(x, b), origin);
    const e2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at(x, c), origin);
    const e3: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(at(x, d), origin);
    const f1: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      e1,
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(at(step, b), move), fraction),
    );
    const f2: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      e2,
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(at(step, c), move), fraction),
    );
    const f3: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      e3,
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(at(step, d), move), fraction),
    );
    const initial: number = triple(e1, e2, e3);
    const floor: number = (1 - COMPRESSION) * initial;
    const coefficients: number[] = [
      initial - floor,
      (triple(f1, e2, e3) + triple(e1, f2, e3) + triple(e1, e2, f3)) / 3 -
        floor,
      (triple(e1, f2, f3) + triple(f1, e2, f3) + triple(f1, f2, e3)) / 3 -
        floor,
      triple(f1, f2, f3) - floor,
    ];
    if (coefficients.every((v: number): boolean => v > 0)) continue;
    const scale: number = Math.max(...coefficients.map(Math.abs));
    const root: number | undefined = AutoMovieEngineCurve.rootsCubicBernstein64(
      coefficients.map((v: number): number => v / scale),
    )[0];
    if (root !== undefined) fraction *= root;
    if (fraction === 0) break;
  }
  return fraction;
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

/*
 * Fraction of an element's current volume it may lose in one feasible step
 * (Li et al. 2020 technical supplement §4).
 */
const COMPRESSION: number = 0.8;

/*
 * The oriented determinant of three tetrahedron edge vectors.
 */
function triple(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): number {
  return AutoMovieEngineVector3.dot(a, AutoMovieEngineVector3.cross(b, c));
}

/*
 * A point of the array.
 */
function at(x: Float64Array, i: number): IAutoMovieVector3 {
  return { x: x[3 * i]!, y: x[3 * i + 1]!, z: x[3 * i + 2]! };
}

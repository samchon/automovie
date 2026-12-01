import { AutoMovieEngineVector3, AutoMovieEngineCurve } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";
import { humanInteractionMeshSideAt } from "./humanInteractionMeshSideAt";
import { humanInteractionMeshSideTriple } from "./humanInteractionMeshSideTriple";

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
    const origin: IAutoMovieVector3 = humanInteractionMeshSideAt(x, a);
    const move: IAutoMovieVector3 = humanInteractionMeshSideAt(step, a);
    const e1: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(x, b), origin);
    const e2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(x, c), origin);
    const e3: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(x, d), origin);
    const f1: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      e1,
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(step, b), move), fraction),
    );
    const f2: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      e2,
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(step, c), move), fraction),
    );
    const f3: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      e3,
      AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(humanInteractionMeshSideAt(step, d), move), fraction),
    );
    const initial: number = humanInteractionMeshSideTriple(e1, e2, e3);
    const floor: number = (1 - COMPRESSION) * initial;
    const coefficients: number[] = [
      initial - floor,
      (humanInteractionMeshSideTriple(f1, e2, e3) + humanInteractionMeshSideTriple(e1, f2, e3) + humanInteractionMeshSideTriple(e1, e2, f3)) / 3 -
        floor,
      (humanInteractionMeshSideTriple(e1, f2, f3) + humanInteractionMeshSideTriple(f1, e2, f3) + humanInteractionMeshSideTriple(f1, f2, e3)) / 3 -
        floor,
      humanInteractionMeshSideTriple(f1, f2, f3) - floor,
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
 * Fraction of an element's current volume it may lose in one feasible step
 * (Li et al. 2020 technical supplement §4).
 */
const COMPRESSION: number = 0.8;

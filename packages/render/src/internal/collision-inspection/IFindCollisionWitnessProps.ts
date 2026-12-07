import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { CollisionSolidResult } from "./CollisionSolidResult";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";

/*
 * Inputs, solids and outcomes of the witness search.
 */
/**
 * The pair, its surfaces and solids, the allowance law and the work budget.
 */
export interface IFindCollisionWitnessProps {
  /**
   * The candidate pair.
   */
  readonly pair: Pick<IAutoMovieSceneCollision.IFinding, "first" | "second">;
  /**
   * Lazy drawn surfaces by part.
   */
  readonly surfaces: AutoMovieRenderInspectionGeometry.IResult["surfaces"];
  /**
   * Memoized solid of a part.
   */
  readonly solidOf: (id: string) => CollisionSolidResult;
  /**
   * Allowed depth for a witness on the mover's surface labelled `moverJoint`
   * inside the holder near `holderJoint`.
   */
  readonly allowance: (
    mover: string,
    moverJoint: string | undefined,
    holderJoint: string | undefined,
  ) => number;
  /**
   * Comparisons and triangle visits the frame may still spend.
   */
  readonly budget: ICollisionWitnessBudget;
}

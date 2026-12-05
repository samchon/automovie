import type { IHumanQuadraticInteriorSessionPoint } from "./IHumanQuadraticInteriorSessionPoint";
import type { IHumanQuadraticPreparationOwner } from "./IHumanQuadraticPreparationOwner";
import type { IHumanQuadraticPreparationScaling } from "./IHumanQuadraticPreparationScaling";

/**
 * One caller's session of solves.
 */
export interface IHumanQuadraticInteriorSessionSession extends IHumanQuadraticPreparationOwner {
  /**
   * The variables' and cost's scales of the session's first solve, which
   * every later solve of the session is scaled by
   * (`IHumanQuadraticPreparationScaling`).
   */
  scaling?: IHumanQuadraticPreparationScaling;

  /**
   * The last converged solve's primal-dual point, for a next program of the
   * same rows; the caller clears it for programs of other rows.
   */
  point?: IHumanQuadraticInteriorSessionPoint;
}

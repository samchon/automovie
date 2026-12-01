
import type { IHumanQuadraticWorkspaceWork } from "./IHumanQuadraticWorkspaceWork";
import type { IHumanQuadraticPreparationScaling } from "./IHumanQuadraticPreparationScaling";
import type { IHumanQuadraticPreparationOwner } from "./IHumanQuadraticPreparationOwner";
import type { IHumanQuadraticInteriorSessionPoint } from "./IHumanQuadraticInteriorSessionPoint";

/*
 * One caller's session of solves.
 */
export interface IHumanQuadraticInteriorSessionSession extends IHumanQuadraticPreparationOwner {
  /*
   * The variables' and cost's scales of the session's first solve, which
   * every later solve of the session is scaled by
   * (`IHumanQuadraticPreparationScaling`).
   */
  scaling?: IHumanQuadraticPreparationScaling;

  /*
   * The solver's scratch, kept for programs of the same sizes.
   */
  work?: ISessionWork;

  /*
   * The last converged solve's primal-dual point, for a next program of the
   * same rows; the caller clears it for programs of other rows.
   */
  point?: IHumanQuadraticInteriorSessionPoint;
}

type ISessionWork = { n: number; m: number; work: IHumanQuadraticWorkspaceWork };

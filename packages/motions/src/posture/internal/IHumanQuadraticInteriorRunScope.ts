import type { IHumanQuadraticWorkspaceWork } from "./IHumanQuadraticWorkspaceWork";
import type { IHumanQuadraticInteriorRunFixed } from "./IHumanQuadraticInteriorRunFixed";
import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";
import type { IHumanQuadraticInteriorSessionSession } from "./HumanQuadraticInteriorSession";

/*
 * The program's arrays a solve reads and writes, from the interior solve.
 */
export interface IHumanQuadraticInteriorRunScope {
  /*
   * The equilibrated program.
   */
  s: IHumanQuadraticBandScaled;
  /*
   * The caller's session, absent for a solve alone.
   */
  session: IHumanQuadraticInteriorSessionSession | undefined;
  /*
   * The variables.
   */
  n: number;
  /*
   * The rows.
   */
  m: number;
  /*
   * Each row's first coefficient index.
   */
  start: IHumanQuadraticBandScaled["start"];
  /*
   * Each coefficient's variable.
   */
  cols: IHumanQuadraticBandScaled["cols"];
  /*
   * Each coefficient.
   */
  vals: IHumanQuadraticBandScaled["vals"];
  /*
   * Each row's weight, negative for a hard row.
   */
  weight: IHumanQuadraticBandScaled["weight"];
  /*
   * The ends, two per row.
   */
  ends: number;
  /*
   * Whether an end is live.
   */
  live: Uint8Array;
  /*
   * Whether an end is soft.
   */
  soft: Uint8Array;
  /*
   * Whether an end is an equality's.
   */
  free: Uint8Array;
  /*
   * Each end's bound.
   */
  bound: Float64Array;
  /*
   * The complementarity pairs.
   */
  pairs: number;
  /*
   * The variables.
   */
  x: Float64Array;
  /*
   * Each end's slack.
   */
  t: Float64Array;
  /*
   * Each end's multiplier.
   */
  lambda: Float64Array;
  /*
   * Each soft end's excess.
   */
  e: Float64Array;
  /*
   * Each soft end's excess multiplier.
   */
  nu: Float64Array;
  /*
   * Each row's value.
   */
  value: Float64Array;
  /*
   * Each row's product with the step.
   */
  along: Float64Array;
  /*
   * Each end's primal residual.
   */
  primal: Float64Array;
  /*
   * Each soft end's weight residual.
   */
  excess: Float64Array;
  /*
   * Each end's reduced stiffness.
   */
  stiff: Float64Array;
  /*
   * Each end's reduced residual.
   */
  rho: Float64Array;
  /*
   * Each end's multiplier step.
   */
  dLambda: Float64Array;
  /*
   * Each end's slack step.
   */
  dT: Float64Array;
  /*
   * Each soft end's excess step.
   */
  dE: Float64Array;
  /*
   * Each soft end's excess multiplier step.
   */
  dNu: Float64Array;
  /*
   * The predictor's slack products.
   */
  secondT: Float64Array;
  /*
   * The predictor's excess products.
   */
  secondE: Float64Array;
  /*
   * The stationarity residual.
   */
  dual: Float64Array;
  /*
   * The reduced system's right side.
   */
  rhs: Float64Array;
  /*
   * The variables' step.
   */
  dx: Float64Array;
  /*
   * The scratch.
   */
  work: IHumanQuadraticWorkspaceWork;
  /*
   * The variables single hard equations fix, held at their values.
   */
  fixed: IHumanQuadraticInteriorRunFixed;
}

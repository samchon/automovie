import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import type { IHumanQuadraticWorkspaceWork } from "./IHumanQuadraticWorkspaceWork";

/*
 * Fixed-size scratch owned by one prepared model and overwritten on every
 * solve. Returned iterates always transfer independently of this owner.
 */
export interface IHumanQuadraticWorkspaceMemory {
  /*
   * Read-only initial factor for this fixed P/A and unchanged
   * free/equality/interval classifications; Model invalidates it on any
   * changed scaled classification.
   */
  initialFactor?: IHumanQuadraticWorkspaceFactor;

  /*
   * Initial m-entry row steps from current scaled bound classes and fixed
   * RHO0; adaptation never mutates this baseline.
   */
  rho: Float64Array;

  /*
   * Initial m-entry soft thresholds from current scaled weights and baseline
   * rho; adaptation never mutates this baseline.
   */
  thresholds: Float64Array;

  /*
   * Model sets this after a changed scaled row class or weight; the next
   * solve fully rebuilds both baseline vectors before reading them.
   */
  resetSteps: boolean;

  /*
   * Optional distinct m-entry adaptation buffers; every use overwrites both
   * completely from current base, bounds and weights.
   */
  adapted?: IMemoryAdapted;

  /*
   * M-entry rho*z-y, emitted by the preceding prox step and rebuilt after any
   * rho change.
   */
  rowRhs: Float64Array;

  /*
   * Current soft upper ends plus their thresholds; initial row production and
   * every adaptation overwrite all soft entries.
   */
  softUpper: Float64Array;

  /*
   * Current soft lower ends minus their thresholds, with the same
   * current-bound/rho lifetime as softUpper.
   */
  softLower: Float64Array;

  /*
   * Distinct disposable rhs, xt, previous multipliers and factor storage.
   */
  work: IHumanQuadraticWorkspaceWork;

  /*
   * Only a discarded ADMM or polishing candidate, never returned state; every
   * entry is reset or overwritten before reuse.
   */
  spare?: IMemorySpare;
}

type IMemorySpare = { x: Float64Array; z: Float64Array; y: Float64Array };

type IMemoryAdapted = { rho: Float64Array; thresholds: Float64Array };

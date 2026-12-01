import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";

/*
 * One retained adaptive ADMM factor keyed by its exact row steps.
 */
export interface IHumanQuadraticWorkspaceAdaptive {
  /*
   * Identity shared only by exactly equal scaled P/A pairs with matching
   * dimensions and band.
   */
  p: Float64Array[];

  /*
   * Positive proximal diagonal used by the retained reduced system.
   */
  sigma: number;

  /*
   * Copied row steps, independent of the solve's next adaptation.
   */
  rho: Float64Array;

  /*
   * Read-only factor until replacement rotates it into mutable storage.
   */
  matrices: IHumanQuadraticWorkspaceFactor;
}

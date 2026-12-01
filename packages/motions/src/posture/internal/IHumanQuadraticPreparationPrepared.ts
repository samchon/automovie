import type { IHumanQuadraticPreparationScaling } from "./IHumanQuadraticPreparationScaling";
import type { IHumanQuadraticPreparationCore } from "./IHumanQuadraticPreparationCore";

/*
 * Copied dependencies and current immutable preparation for one owner.
 */
export interface IHumanQuadraticPreparationPrepared {
  /*
   * Original curvature, including its supplied row lengths.
   */
  p: Float64Array[];

  /*
   * Original linear term, since it controls cost equilibration.
   */
  q: Float64Array;

  /*
   * Original ordered nonzero coefficients, parallel to core.cols.
   */
  vals: Float64Array;

  /*
   * Equilibrated matrices, compression and scales.
   */
  core: IHumanQuadraticPreparationCore;

  /*
   * The variables' and cost's scales the core was built on (`scaled`'s
   * `fixed`), copied; absent for the ten passes.
   */
  fixed?: IHumanQuadraticPreparationScaling;

  /*
   * Disposable n-entry scaling work, fully reset before use and excluded from
   * returned scaled cores.
   */
  scaling: IPreparedScaling;
}

interface IPreparedScaling {
  /*
   * Current column-scale proposals, overwritten from curvature norms before
   * each pass.
   */
  dx: Float64Array;

  /*
   * Current curvature norms, reset to positive zero before each reduction.
   */
  curvature: Float64Array;
}

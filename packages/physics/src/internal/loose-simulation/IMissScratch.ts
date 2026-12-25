import type { ILooseStrained } from "./ILooseStrained";

/** Substep-scoped reusable scratch buffers for {@link missMeshes}. */
export interface IMissScratch {
  readonly present: ILooseStrained;
  readonly past: ILooseStrained;
  readonly points: number[];
  lags: Float64Array;
  misses: Float64Array;
  wanted: Float64Array;
  far: Float64Array;
}

/** Reusable 4-column feasible basis saved across queries on the same contacts. */
export interface ILoadWarmBasis {
  readonly owners: Int32Array;
  readonly forces: Float64Array;
  readonly push: Float64Array;
  readonly demand: Float64Array;
  readonly shares: Float64Array;
  valid: boolean;
}

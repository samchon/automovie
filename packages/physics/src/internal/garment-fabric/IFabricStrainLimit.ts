/** Spectral penalty on extensions near the support's all-direction limit, in squared stretch. */
export interface IFabricStrainLimit {
  /** Where the penalty starts. */
  readonly start: number;
  /** Where a face that passed the limit is led back to, inside of it. */
  readonly target: number;
  /** The limit itself. */
  readonly end: number;
  readonly stiffness: number;
}

import type { IFluidCheckpoint } from "./IFluidCheckpoint";

/** The working state of a fluid domain replay at its current step. */
export interface IFluidReplay extends IFluidCheckpoint {
  /** Steps the arrays and ledgers hold; Infinity while an advance runs. */
  step: number;

  /** Cubic metres in the current depths, unknown after loading a checkpoint. */
  volume: number | null;

  /** First step known to repeat forever, or Infinity until one is seen. */
  stationary: number;

  /** Written over in every step. Step zero needs none of these arrays. */
  work?: {
    readonly fluxX: Float64Array;
    readonly fluxZ: Float64Array;
    readonly donorX: Int32Array;
    readonly donorZ: Int32Array;
    readonly sourceCell: Float64Array;
    readonly drainCell: Float64Array;
    readonly scale: Float64Array;
  };
}

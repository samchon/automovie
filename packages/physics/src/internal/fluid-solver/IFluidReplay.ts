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
    readonly activeCells: Int32Array;
    readonly touchedCells: Int32Array;
    readonly touchedX: Int32Array;
    readonly touchedZ: Int32Array;
    readonly dirtySource: Int32Array;
    readonly dirtyDrain: Int32Array;
    readonly cellStamp: Uint32Array;
    readonly xFaceStamp: Uint32Array;
    readonly zFaceStamp: Uint32Array;
    readonly sourceStamp: Uint32Array;
    readonly drainStamp: Uint32Array;
    activeCount: number;
    workStep: number;
    stamp: number;
  };
}

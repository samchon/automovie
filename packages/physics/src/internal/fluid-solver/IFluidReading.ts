import type { IFluidCheckpoint } from "./IFluidCheckpoint";

/** One solved step as its reader holds it. */
export interface IFluidReading {
  /** The step of the state, which is the last reachable one for any later step. */
  readonly step: number;

  /**
   * The state itself and no copy of it. Never write to its arrays, and copy what must
   * outlive the next read of the same reader, which can overwrite them.
   */
  readonly fluid: IFluidCheckpoint & {
    /** Cubic metres in the depths, or `null` until somebody measures them. */
    volume: number | null;
  };
}

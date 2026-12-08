import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

export interface IWorldRootAdmitted {
  readonly success: true;
  readonly fps: number;
  readonly witness: IAutoMovieRetainedWorldRootComparison.IWitness;
  readonly projection: string | null;
}

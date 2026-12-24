import type {
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryOpenContinuation,
  IAutoMovieRecoveryOpenReconstruction,
} from "@automovie/interface";

import { reconstructRecoveryOpenRun } from "../internal/artifact-reconstruction/reconstructRecoveryOpenRun";

/** Describes and reconstructs open runs from saved section authority. */
export namespace AutoMovieRecoveryOpenRun {
  /**
   * Reconstructs open surfaces in metres from saved cubics.
   *
   * Supply complete adjacent incidence, positive sampling spacing in
   * millimetres and at least four vertices per run. Malformed admission throws.
   * Later generation failures remain in the run report.
   */
  export function reconstructOpen(
    bundle: IAutoMovieRecoveryMeshSections,
    graph: IAutoMovieRecoveryOpenContinuation,
  ): IAutoMovieRecoveryOpenReconstruction.IResult {
    return reconstructRecoveryOpenRun(bundle, graph);
  }
}

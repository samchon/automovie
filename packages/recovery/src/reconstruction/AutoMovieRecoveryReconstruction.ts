import type { AutoMovieGeometryMetaball } from "@automovie/geometry";
import type {
  IAutoMovieReconstructRecovery,
  IAutoMovieRecoveryMetaball,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryReconstructedModel,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { reconstructRecoveryModel } from "../internal/artifact-reconstruction/reconstructRecoveryModel";
import { compareMetaballs as compareFields } from "../internal/metaball-fitting/compareMetaballs";
import { reconstructMetaballs as replayFields } from "../internal/metaball-fitting/reconstructMetaballs";

/** Compiles coefficient charts and reconstructs saved recovery records. */
export namespace AutoMovieRecoveryReconstruction {
  /**
   * Replay version-one JSON in metres. Spacing and budgets apply per part.
   * Cancellation is polled before each extraction. Saved partial coverage
   * and cancellation remain visible alongside new extraction diagnostics.
   */
  export function reconstructMetaballs(
    json: string,
    options: AutoMovieGeometryMetaball.IOptions & Pick<IAutoMovieRecoveryOptions, "cancelled">,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball.IReplay> {
    return replayFields(json, options);
  }

  /**
   * Measure registered face and edge samples in both directions by ID.
   *
   * An empty `source.components` or `replay.artifact.parts` yields `refused`.
   * With valid, nonempty lists, a missing saved component or field yields
   * `partial` even when both meshes remain available for measurement.
   * The maximum in millimetres is sampled, without a continuous bound.
   */
  export function compareMetaballs(
    source: IAutoMovieRecoveryMetaball.ISource,
    replay: IAutoMovieRecoveryMetaball.IReplay,
    toleranceMm: number,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryMetaball.IComparison[]> {
    return compareFields(source, replay, toleranceMm);
  }

  /**
   * Reconstructs a saved cubic bundle with its declared operator.
   *
   * Hermite conversion uses saved phase widths. Unsupported coverage yields
   * `partial` . Admission, callback and cancellation failures return
   * diagnostics without a model.
   */
  export function reconstructModel(
    input: IAutoMovieReconstructRecovery.IModelInput,
    options: IAutoMovieRecoveryOptions = undefined!,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryReconstructedModel> {
    return reconstructRecoveryModel(input, options);
  }
}

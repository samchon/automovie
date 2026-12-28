import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageFeaturesMatching,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoverySceneTriangulation,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
} from "../internal/contracts";

import {
  initializeRecoverySceneSeed,
} from "../internal/camera-tracks/initializeRecoverySceneSeed";
import {
  matchRecoveryImageFeatures,
} from "../internal/camera-tracks/matchRecoveryImageFeatures";
import {
  triangulateRecoverySceneTrack,
} from "../internal/camera-tracks/triangulateRecoverySceneTrack";

/**
 * Links features and triangulates tracks across registered views.
 *
 * @see [Every way and when it fits](https://github.com/samchon/automovie/blob/master/packages/recovery/README.md#choose-a-way)
 */
export namespace AutoMovieRecoveryTrackLineage {
  /**
   * Triangulate a track from observations in already registered views. The
   * point and depths use the common map gauge, and its pixel errors and
   * parallax are measured against declared limits. Repeated views, unregistered
   * observations or insufficient support produce reasons without a point.
   */
  export function triangulateSceneTrack(
    observations: readonly IAutoMovieRecoveryMapObservation[],
    poses: readonly (IAutoMovieRecoveryMapPose | null)[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoverySceneTriangulation {
    return triangulateRecoverySceneTrack(
      observations,
      poses,
      charts,
      policy,
      budget,
    );
  }

  /**
   * Match two admitted descriptor populations by unique reciprocal nearest
   * choices and a strict first-to-second distance ratio. Fewer than two target
   * descriptors yield no match or comparison work. A nonempty search checks its
   * comparison cap before traversal. Returned matches keep their source feature
   * indices and original pixel coordinates. Populations of two extractors are
   * refused, because distances between their descriptors mean nothing.
   */
  export function matchImageFeatures(
    first: Pick<IAutoMovieRecoveryImageFeaturesExtraction.IResult, "extractor" | "points">,
    second: Pick<IAutoMovieRecoveryImageFeaturesExtraction.IResult, "extractor" | "points">,
    ratio: number,
    maxPairs: number,
  ): IAutoMovieResult<
    IAutoMovieRecoveryImageFeaturesMatching.IResult,
    IAutoMovieRecoveryError.IUndecided | IAutoMovieRecoveryError.IAdmission,
    null
  > {
    return matchRecoveryImageFeatures(first, second, ratio, maxPairs);
  }

  /**
   * Qualify the relative pose of two views, the reference first. Without
   * `views` they are views zero and one. Supply all admitted charts, the
   * matches of the pair in either direction and the globally linked tracks.
   * Only direct reciprocal pairs that survive global identity lineage enter the
   * seed's conditional pose evidence.
   */
  export function initializeSceneSeed(
    input: IAutoMovieRecoveryCameraSceneInput,
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    pairs: readonly IAutoMovieRecoveryTrackPair[],
    tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
    checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
    views?: readonly [number, number] | undefined,
  ): IAutoMovieResult<
    IAutoMovieRecoveryCameraPairEstimate,
    IAutoMovieRecoveryError,
    IAutoMovieRecoveryCameraPairEstimate | null
  > {
    return initializeRecoverySceneSeed(
      input,
      features,
      charts,
      pairs,
      tracks,
      checkpoint,
      views,
    );
  }
}

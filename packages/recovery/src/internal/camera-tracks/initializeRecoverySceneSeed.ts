import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
} from "../contracts";

import {
  createRecoveryCameraEstimate,
} from "../camera-estimation/createRecoveryCameraEstimate";

/**
 * Measure the relative pose of two views from the reciprocal matches that
 * survive in the linked tracks. The first of the views is the reference.
 */
export function initializeRecoverySceneSeed(
  input: IAutoMovieRecoveryCameraSceneInput,
  features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
  charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
  pairs: readonly IAutoMovieRecoveryTrackPair[],
  tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
  checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
  views: readonly [number, number] = [0, 1],
): IAutoMovieResult<IAutoMovieRecoveryCameraPairEstimate, IAutoMovieRecoveryError, IAutoMovieRecoveryCameraPairEstimate | null> {
  const [reference, partner] = views;
  const seedKeys: Set<string> = new Set();
  for (const track of tracks) {
    function observe(
      view: number,
    ): IAutoMovieRecoveryMapObservation | undefined {
      return track.observations.find(
        ({ viewIndex }: IAutoMovieRecoveryMapObservation): boolean => viewIndex === view,
      );
    }
    const first: IAutoMovieRecoveryMapObservation | undefined = observe(
      reference,
    ),
      second: IAutoMovieRecoveryMapObservation | undefined = observe(partner);
    if (first && second)
      seedKeys.add(`${first.featureIndex}:${second.featureIndex}`);
  }
  const pair: IAutoMovieRecoveryTrackPair | undefined = pairs.find(
    ({ first, second }: IAutoMovieRecoveryTrackPair): boolean =>
      (first === reference && second === partner) || (first === partner && second === reference),
  );
  if (!pair)
    throw new Error("camera-scene: the matches of the seed views are required");
  // Each direction names its query feature first, so a turned pair only swaps them.
  const [forward, reverse] =
    pair.first === reference
      ? [pair.forward, pair.reverse]
      : [pair.reverse, pair.forward];
  const reverseKeys: Set<string> = new Set(
    reverse.map(
      (match: (typeof reverse)[number]): string =>
        `${match.secondIndex}:${match.firstIndex}`,
    ),
  );
  const seedInput: IAutoMovieRecoveryCameraPairInput = {
    schema: "automovie-recovery-camera-pair-v1",
    objectId: input.objectId,
    rigidity: input.rigidity,
    views: [input.views[reference]!, input.views[partner]!],
    policy: input.seedPolicy,
    budget: input.seedBudget,
  };
  return createRecoveryCameraEstimate(
    seedInput,
    [features[reference]!, features[partner]!],
    forward.filter(
      (match: (typeof forward)[number]): boolean =>
        seedKeys.has(`${match.firstIndex}:${match.secondIndex}`) &&
        reverseKeys.has(`${match.firstIndex}:${match.secondIndex}`),
    ),
    [charts[reference]!, charts[partner]!],
    checkpoint,
  );
}

import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
} from "@automovie/interface";

import { createRecoveryCameraEstimate } from "./createRecoveryCameraEstimate";

/*
 * Estimate the explicit seed using only globally admitted direct reciprocal
 * links. This reconstructs pose support under the complete identity policy
 * instead of deleting landmarks after a prior local-map fit has influenced its
 * cameras.
 */
export function initializeRecoverySceneSeed(
  input: IAutoMovieRecoveryCameraSceneInput,
  features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
  charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
  pairs: readonly IAutoMovieRecoveryTrackPair[],
  tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
  checkpoint: (phase: string, completed: number, total: number) => void,
): IAutoMovieRecoveryCameraPairEstimate {
  const seedKeys: Set<string> = new Set();
  for (const track of tracks) {
    const first: IAutoMovieRecoveryMapObservation | undefined =
      track.observations.find(
        (observation: IAutoMovieRecoveryMapObservation): boolean =>
          observation.viewIndex === 0,
      );
    const second: IAutoMovieRecoveryMapObservation | undefined =
      track.observations.find(
        (observation: IAutoMovieRecoveryMapObservation): boolean =>
          observation.viewIndex === 1,
      );
    if (first && second)
      seedKeys.add(`${first.featureIndex}:${second.featureIndex}`);
  }
  const pair: (typeof pairs)[number] | undefined = pairs.find(
    (item: (typeof pairs)[number]): boolean =>
      item.first === 0 && item.second === 1,
  );
  if (!pair) throw new Error("camera-scene: explicit seed matches required");
  const reverseKeys: Set<string> = new Set(
    pair.reverse.map(
      (match: (typeof pair.reverse)[number]): string =>
        `${match.secondIndex}:${match.firstIndex}`,
    ),
  );
  const seedInput: IAutoMovieRecoveryCameraPairInput = {
    schema: "automovie-recovery-camera-pair-v1",
    objectId: input.objectId,
    rigidity: input.rigidity,
    cohort: input.cohort,
    views: input.views.slice(0, 2),
    policy: input.seedPolicy,
    budget: input.seedBudget,
  };
  return createRecoveryCameraEstimate(
    seedInput,
    features.slice(0, 2),
    pair.forward.filter(
      (match: (typeof pair.forward)[number]): boolean =>
        seedKeys.has(`${match.firstIndex}:${match.secondIndex}`) &&
        reverseKeys.has(`${match.firstIndex}:${match.secondIndex}`),
    ),
    [charts[0]!, charts[1]!],
    checkpoint,
  );
}

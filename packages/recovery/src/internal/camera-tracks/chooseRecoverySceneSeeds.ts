import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
} from "../contracts";

import type { IRecoverySceneSeed } from "./IRecoverySceneSeed";
import { initializeRecoverySceneSeed } from "./initializeRecoverySceneSeed";

/**
 * Measure the view pairs from which a scene can start and put the pair first
 * that fixes its points best.
 *
 * Two rays that meet at an angle `a` fix the distance of their point with a
 * relative error of `sigma / sin(a)`, where `sigma` is the angular error of a
 * pixel. Each point then carries information in proportion to `sin(a)^2`, and a
 * pair is worth its number of inliers times this square at the median angle. A
 * pair from one place is worth nothing, however many points it shares.
 *
 * Pairs are measured in descending order of shared tracks, up to the caller's
 * `maxSeedPairs`. A pair with fewer shared tracks than the seed policy asks for
 * cannot qualify; if there is no other, the one that shares most is measured
 * for its refusal. A pair that the input names is the only one.
 *
 * @param open Views that may take part.
 * @param measured Estimates by view pair, kept between calls.
 * @returns Seeds in the order to try them, refused ones last. An interruption
 *   returns those measured so far, the interrupted one last.
 */
export function chooseRecoverySceneSeeds(
  input: IAutoMovieRecoveryCameraSceneInput,
  features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
  charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
  pairs: readonly IAutoMovieRecoveryTrackPair[],
  tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
  open: ReadonlySet<number>,
  measured: Map<string, IAutoMovieRecoveryCameraPairEstimate>,
  checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
): IAutoMovieResult<IRecoverySceneSeed[], IAutoMovieRecoveryError, IRecoverySceneSeed[]> {
  const seeds: IRecoverySceneSeed[] = [];
  for (
    const views of
    input.seedViews === undefined
      ? listPairs(input, pairs, tracks, open)
      : [input.seedViews]
  ) {
    const key: string = views.join();
    let estimate: IAutoMovieRecoveryCameraPairEstimate | undefined = measured.get(
      key,
    );
    if (estimate === undefined) {
      const result: ReturnType<typeof initializeRecoverySceneSeed> =
        initializeRecoverySceneSeed(
          input,
          features,
          charts,
          pairs,
          tracks,
          checkpoint,
          views,
        );
      if (!result.success)
        return {
          ...result,
          value: result.value === null ? seeds : [...seeds, { views, estimate: result.value }],
        };
      estimate = result.value;
      measured.set(key, estimate);
    }
    seeds.push({ views, estimate });
  }
  return {
    success: true,
    value: seeds.sort(
      (one: IRecoverySceneSeed, other: IRecoverySceneSeed): number =>
        weigh(other.estimate) - weigh(one.estimate),
    ),
  };
}

/** The pairs worth measuring, most shared tracks first. */
function listPairs(
  input: IAutoMovieRecoveryCameraSceneInput,
  pairs: readonly IAutoMovieRecoveryTrackPair[],
  tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
  open: ReadonlySet<number>,
): (readonly [number, number])[] {
  const shared: Map<string, number> = new Map();
  for (const { observations } of tracks)
    for (const { viewIndex: first } of observations)
      for (const { viewIndex: second } of observations)
        if (first !== second) {
          const key: string = `${first}:${second}`;
          shared.set(key, (shared.get(key) ?? 0) + 1);
        }
  const candidates: { views: readonly [number, number]; count: number }[] = pairs
    .filter(({ first, second }: IAutoMovieRecoveryTrackPair): boolean => open.has(first) && open.has(second))
    .map((
      { first, second }: IAutoMovieRecoveryTrackPair,
    ): (typeof candidates)[number] => ({
      views: [first, second],
      count: shared.get(`${first}:${second}`) ?? 0,
    }))
    .sort((
      one: (typeof candidates)[number],
      other: (typeof candidates)[number],
    ): number => other.count - one.count);
  const able: typeof candidates = candidates.filter(
    ({ count }: (typeof candidates)[number]): boolean => count >= input.seedPolicy.minimumInliers,
  );
  return (able.length > 0 ? able.slice(0, input.budget.maxSeedPairs) : candidates.slice(0, 1)).map(
    ({ views }: (typeof candidates)[number]): readonly [number, number] => views,
  );
}

/** Information of a pair on the distances of its points; below zero if refused. */
function weigh(estimate: IAutoMovieRecoveryCameraPairEstimate): number {
  if (!estimate.success) return -1;
  const sine = AutoMovieGeometryMath.sin(
    estimate.consensus.medianParallaxRadians!,
  );
  return estimate.consensus.inliers * (sine * sine);
}

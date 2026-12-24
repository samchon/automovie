import type {
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoverySceneAttempt,
  IAutoMovieRecoverySceneLandmark,
  IAutoMovieRecoverySceneRegistration,
} from "@automovie/interface";

/**
 * Express the estimate of an arranged scene in the caller's order of views.
 *
 * @param order Caller's index of each arranged view.
 */
export function restoreRecoveryCameraScene(
  estimate: IAutoMovieRecoveryCameraSceneEstimate,
  order: readonly number[],
): IAutoMovieRecoveryCameraSceneEstimate {
  function name(view: number): number {
    return order[view]!;
  }
  function list(views: readonly number[]): number[] {
    return views.map(name).sort((one: number, other: number): number => one - other);
  }
  const place: number[] = [];
  order.forEach((to: number, from: number): void => {
    place[to] = from;
  });
  function restore<Item>(items: readonly Item[]): Item[] {
    return place.map((from: number): Item => items[from]!);
  }
  return {
    ...estimate,
    sources: restore(estimate.sources),
    poses: restore(estimate.poses),
    featureCounts: restore(estimate.featureCounts),
    seedViews: [name(estimate.seedViews[0]), name(estimate.seedViews[1])],
    registeredViews: list(estimate.registeredViews),
    unregisteredViews: list(estimate.unregisteredViews),
    registration: restore(estimate.registration).map(
      (row: IAutoMovieRecoverySceneRegistration, viewIndex: number): IAutoMovieRecoverySceneRegistration => ({
        ...row,
        viewIndex,
      }),
    ),
    attempts: estimate.attempts.map(
      (attempt: IAutoMovieRecoverySceneAttempt): IAutoMovieRecoverySceneAttempt => ({
        ...attempt,
        viewIndex: name(attempt.viewIndex),
      }),
    ),
    landmarks: estimate.landmarks.map(
      (landmark: IAutoMovieRecoverySceneLandmark): IAutoMovieRecoverySceneLandmark => ({
        ...landmark,
        observations: landmark.observations
          .map(
            (observation: IAutoMovieRecoveryMapObservation): IAutoMovieRecoveryMapObservation => ({
              ...observation,
              viewIndex: name(observation.viewIndex),
            }),
          )
          .sort(
            (one: IAutoMovieRecoveryMapObservation, other: IAutoMovieRecoveryMapObservation): number =>
              one.viewIndex - other.viewIndex,
          ),
        supportingViews: [name(landmark.supportingViews[0]), name(landmark.supportingViews[1])],
      }),
    ),
    others: estimate.others.map(
      (other: IAutoMovieRecoveryCameraSceneEstimate): IAutoMovieRecoveryCameraSceneEstimate =>
        restoreRecoveryCameraScene(other, order),
    ),
  };
}

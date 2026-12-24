import type {
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSource,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoverySceneAttempt,
  IAutoMovieRecoverySceneLandmark,
  IAutoMovieRecoverySceneRegistration,
} from "@automovie/interface";

import type { IRecoveryCameraViewSelection } from "./IRecoveryCameraViewSelection";

/**
 * Express the estimate of an arranged scene in the caller's order of views.
 *
 * @param order Caller's index of each arranged view.
 * @param given All views of the caller when some were left out of the scene.
 * Those come back without a pose, with the reason why they were left out.
 */
export function restoreRecoveryCameraScene(
  estimate: IAutoMovieRecoveryCameraSceneEstimate,
  order: readonly number[],
  given: Pick<IRecoveryCameraViewSelection, "named" | "unusable"> = {
    named: [],
    unusable: new Map(),
  },
): IAutoMovieRecoveryCameraSceneEstimate {
  function name(view: number): number {
    return order[view]!;
  }
  function list(views: readonly number[]): number[] {
    return views.map(name).sort(
      (one: number, other: number): number => one - other,
    );
  }
  const place: Map<number, number> = new Map(
    order.map((to: number, from: number): [number, number] => [to, from]),
  );
  const count: number = order.length + given.unusable.size;
  function restore<Item>(
    items: readonly Item[],
    absent: (view: number) => Item,
  ): Item[] {
    return Array.from({ length: count }, (_: unknown, view: number): Item => {
      const from: number | undefined = place.get(view);
      return from === undefined ? absent(view) : items[from]!;
    });
  }
  return {
    ...estimate,
    sources: restore(estimate.sources, (
      view: number,
    ): IAutoMovieRecoveryCameraSource => {
      const { id, sourceSha256, pixelProvenance, width, height, camera } = given.named[view]!;
      return {
        id,
        sourceSha256,
        pixelProvenance,
        width,
        height,
        camera: {
          ...camera,
          focalPx: [...camera.focalPx],
          principalPointPx: [...camera.principalPointPx],
        },
      };
    }),
    poses: restore(estimate.poses, (): null => null),
    featureCounts: restore(estimate.featureCounts, (): number => 0),
    seedViews: [name(estimate.seedViews[0]), name(estimate.seedViews[1])],
    registeredViews: list(estimate.registeredViews),
    unregisteredViews: [...list(estimate.unregisteredViews), ...given.unusable.keys()].sort(
      (one: number, other: number): number => one - other,
    ),
    registration: restore(
      estimate.registration,
      (viewIndex: number): IAutoMovieRecoverySceneRegistration => ({
        viewIndex,
        status: "not-attempted",
        candidates: 0,
        lastAttempt: null,
        reasons: [given.unusable.get(viewIndex)!],
      }),
    ).map(
      (
        row: IAutoMovieRecoverySceneRegistration,
        viewIndex: number,
      ): IAutoMovieRecoverySceneRegistration => ({
        ...row,
        viewIndex,
      }),
    ),
    attempts: estimate.attempts.map(
      (
        attempt: IAutoMovieRecoverySceneAttempt,
      ): IAutoMovieRecoverySceneAttempt => ({
        ...attempt,
        viewIndex: name(attempt.viewIndex),
      }),
    ),
    landmarks: estimate.landmarks.map(
      (
        landmark: IAutoMovieRecoverySceneLandmark,
      ): IAutoMovieRecoverySceneLandmark => ({
        ...landmark,
        observations: landmark.observations
          .map(
            (
              observation: IAutoMovieRecoveryMapObservation,
            ): IAutoMovieRecoveryMapObservation => ({
              ...observation,
              viewIndex: name(observation.viewIndex),
            }),
          )
          .sort(
            (
              one: IAutoMovieRecoveryMapObservation,
              other: IAutoMovieRecoveryMapObservation,
            ): number =>
              one.viewIndex - other.viewIndex,
          ),
        supportingViews: [name(landmark.supportingViews[0]), name(landmark.supportingViews[1])],
      }),
    ),
    others: estimate.others.map(
      (
        other: IAutoMovieRecoveryCameraSceneEstimate,
      ): IAutoMovieRecoveryCameraSceneEstimate =>
        restoreRecoveryCameraScene(other, order, given),
    ),
  };
}

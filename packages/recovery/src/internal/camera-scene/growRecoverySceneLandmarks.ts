import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoverySceneGrowth,
  IAutoMovieRecoverySceneTrackRefusal,
  IAutoMovieRecoverySceneTriangulation,
  IAutoMovieRecoverySceneWork,
  IAutoMovieRecoveryTrackLinkage,
} from "../contracts";

import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import {
  triangulateRecoverySceneTrack,
} from "../camera-tracks/triangulateRecoverySceneTrack";
import { checkRecoverySceneBudget } from "./checkRecoverySceneBudget";

/** Propose new landmarks and observations from the supplied registered poses. */
export function growRecoverySceneLandmarks(
  tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
  initial: readonly IAutoMovieRecoveryMapLandmark[],
  poses: readonly (IAutoMovieRecoveryMapPose | null)[],
  charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraSceneBudget,
  work: IAutoMovieRecoverySceneWork,
  checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
): IAutoMovieResult<IAutoMovieRecoverySceneGrowth, IAutoMovieRecoveryError.IInterruption, null> {
  const landmarks: IAutoMovieRecoveryMapLandmark[] = initial.map(
    (
      landmark: IAutoMovieRecoveryMapLandmark,
    ): IAutoMovieRecoveryMapLandmark => ({
      id: landmark.id,
      point: [...landmark.point],
      observations: landmark.observations.map(
        (
          observation: IAutoMovieRecoveryMapObservation,
        ): IAutoMovieRecoveryMapObservation => ({
          ...observation,
          pixel: [...observation.pixel],
        }),
      ),
    }),
  );
  const byId: Map<number, IAutoMovieRecoveryMapLandmark> = new Map(
    landmarks.map(
      (
        landmark: IAutoMovieRecoveryMapLandmark,
      ): [number, IAutoMovieRecoveryMapLandmark] => [landmark.id, landmark],
    ),
  );
  if (byId.size !== landmarks.length)
    throw new Error("camera-scene: duplicate accepted track identity");
  let addedLandmarks: number = 0,
    addedObservations: number = 0;
  const refusedTracks: IAutoMovieRecoverySceneTrackRefusal[] = [];
  for (const track of tracks) {
    const polled: ReturnType<typeof checkpoint> = checkpoint();
    if (polled?.success === false) return polled;
    const observations: IAutoMovieRecoveryMapObservation[] =
      track.observations.filter(
        (observation: IAutoMovieRecoveryMapObservation): boolean =>
          poses[observation.viewIndex] !== null,
      );
    const existing: IAutoMovieRecoveryMapLandmark | undefined = byId.get(
      track.id,
    );
    if (existing) {
      const retained: Set<number> = new Set(
        existing.observations.map(
          (observation: IAutoMovieRecoveryMapObservation): number =>
            observation.viewIndex,
        ),
      );
      for (const observation of observations) {
        if (retained.has(observation.viewIndex)) continue;
        const projected: IAutoMovieRecoveryMapProjection | null =
          projectRecoveryMapPoint(
            poses[observation.viewIndex]!,
            existing.point,
            charts[observation.viewIndex]!.matrix,
          );
        if (
          projected !== null &&
          AutoMovieGeometryMath.hypot(
            projected.pixel[0] - observation.pixel[0],
            projected.pixel[1] - observation.pixel[1],
          ) <= policy.maximumReprojectionErrorPx
        ) {
          existing.observations.push({
            ...observation,
            pixel: [...observation.pixel],
          });
          retained.add(observation.viewIndex);
          addedObservations++;
        }
      }
      continue;
    }
    if (observations.length < 2) continue;
    const spent: ReturnType<typeof checkRecoverySceneBudget> =
      checkRecoverySceneBudget(work, budget, "triangulations");
    if (spent !== undefined) return spent;
    work.triangulations++;
    const candidate: IAutoMovieRecoverySceneTriangulation =
      triangulateRecoverySceneTrack(
        observations,
        poses,
        charts,
        policy,
        budget,
      );
    if (candidate.point === null) {
      work.triangulationRefusals++;
      refusedTracks.push({ id: track.id, reasons: candidate.reasons });
      continue;
    }
    const landmark: IAutoMovieRecoveryMapLandmark = {
      id: track.id,
      point: candidate.point,
      observations: observations.map(
        (
          observation: IAutoMovieRecoveryMapObservation,
        ): IAutoMovieRecoveryMapObservation => ({
          ...observation,
          pixel: [...observation.pixel],
        }),
      ),
    };
    landmarks.push(landmark);
    byId.set(track.id, landmark);
    addedLandmarks++;
    addedObservations += observations.length;
  }
  const count: number = landmarks.reduce(
    (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
      sum + landmark.observations.length,
    0,
  );
  if (landmarks.length > budget.maxTracks || count > budget.maxObservations)
    throw new Error(
      "camera-scene: proposed retained support exceeds admitted limits",
    );
  return {
    success: true,
    value: { landmarks, addedLandmarks, addedObservations, refusedTracks },
  };
}

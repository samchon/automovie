import type {
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraSceneInput,
} from "@automovie/interface";

import { createRecoveryMapInput } from "./createRecoveryMapInput";

/** Build five blank calibrated views for the analytic visibility chain. */
export function createRecoverySceneInput(
  width: number = 640,
  height: number = 480,
): IAutoMovieRecoveryCameraSceneInput {
  const base: IAutoMovieRecoveryCameraMapInput = createRecoveryMapInput(1, 1);
  const views: IAutoMovieRecoveryCameraSceneInput["views"] = Array.from(
    { length: 5 },
    (
      _: unknown,
      at: number,
    ): IAutoMovieRecoveryCameraSceneInput["views"][number] => ({
      ...base.views[0]!,
      id: `scene-view-${at}`,
      sourceSha256: String(at).repeat(64),
      width,
      height,
      rgb8: new Uint8Array(width * height * 3),
      camera: {
        ...base.views[0]!.camera,
        focalPx: [700 + 30 * at, 760 - 20 * at],
        skewPx: 7 - 9 * at,
        principalPointPx: [310 + 5 * at, 235 - 3 * at],
      },
    }),
  );
  return {
    ...base,
    schema: "automovie-recovery-camera-scene-input-v1",
    objectId: "analytic-visibility-chain",
    views,
    seedBudget: {
      ...base.seedBudget,
      maxFeatures: 96,
      maxDescriptorPairs: 9216,
    },
    budget: {
      ...base.budget,
      maxPixels: 640 * 480 * 5,
      maxDescriptorPairs: 100000,
      maxTracks: 100,
      maxObservations: 300,
      maxLinearEntries: 25000,
      maxViews: 5,
      maxCameraAttempts: 20,
      maxTotalResectionTrials: 2048,
      maxTriangulations: 1024,
      maxJointFits: 32,
      maxLinearWork: 10000000000,
      maxResidentLinearEntries: 250000,
    },
  };
}

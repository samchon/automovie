import type {
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraSceneInput,
} from "@automovie/interface";

/**
 * State the request for a camera map as a request for a camera scene. A map
 * request limits each stage but not the whole run, so the limits on the whole
 * run are the largest exact integer.
 */
export function openRecoveryCameraMap(
  input: IAutoMovieRecoveryCameraMapInput,
): IAutoMovieRecoveryCameraSceneInput {
  return {
    ...input,
    schema: "automovie-recovery-camera-scene-input-v1",
    budget: {
      ...input.budget,
      maxViews: Number.MAX_SAFE_INTEGER,
      maxCameraAttempts: Number.MAX_SAFE_INTEGER,
      maxTotalResectionTrials: Number.MAX_SAFE_INTEGER,
      maxTriangulations: Number.MAX_SAFE_INTEGER,
      maxJointFits: Number.MAX_SAFE_INTEGER,
      maxLinearWork: Number.MAX_SAFE_INTEGER,
      maxResidentLinearEntries: Number.MAX_SAFE_INTEGER,
    },
  };
}

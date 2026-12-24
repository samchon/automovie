import type {
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraSceneInput,
} from "@automovie/interface";

/**
 * State the request for a camera map as a request for a camera scene.
 */
export function openRecoveryCameraMap(
  input: IAutoMovieRecoveryCameraMapInput,
): IAutoMovieRecoveryCameraSceneInput {
  return {
    ...input,
    schema: "automovie-recovery-camera-scene-input-v1",
  };
}

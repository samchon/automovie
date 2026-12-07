import {
  AutoMovieEngineCamera,
  AutoMovieEngineProjection,
} from "@automovie/engine";
import type {
  IAutoMovieResolvedCamera,
  IAutoMovieShot,
} from "@automovie/interface";

/**
 * Prepare a shot camera's keypoint projection by time, deferring a preparation
 * error to the first read.
 */
export function prepareSidecarCamera(
  props: Parameters<typeof AutoMovieEngineProjection.preparePoseKeypointCamera>[0],
  motion: IAutoMovieShot["cameraMotion"],
): (t: number) => AutoMovieEngineProjection.IPoseKeypointCamera {
  try {
    const { camera } = props;
    const projectThrough =
      AutoMovieEngineProjection.preparePoseKeypointCamera(props);
    const cameraAt: (t: number) => IAutoMovieResolvedCamera =
      AutoMovieEngineCamera.prepareResolveCameraAt(
        camera.transform,
        motion,
        camera.id,
      );
    if (motion !== null) return (t) => projectThrough(cameraAt(t));
    const fixed: AutoMovieEngineProjection.IPoseKeypointCamera =
      projectThrough(cameraAt(0));
    return () => fixed;
  } catch (error) {
    // Surface camera preparation errors after the actor's pose and rig.
    return (): never => {
      throw error;
    };
  }
}

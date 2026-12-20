import { AutoMovieCoreCamera, AutoMovieCoreProjection } from "@automovie/core";
import type {
  IAutoMovieResolvedCamera,
  IAutoMovieShotDisplay,
} from "@automovie/interface";

/**
 * Prepare a shot camera's keypoint projection by time, deferring a preparation
 * error to the first read.
 */
export function prepareSidecarCamera(
  props: Parameters<typeof AutoMovieCoreProjection.preparePoseKeypointCamera>[0],
  motion: IAutoMovieShotDisplay["cameraMotion"],
): (t: number) => AutoMovieCoreProjection.IPoseKeypointCamera {
  try {
    const { camera } = props;
    const projectThrough =
      AutoMovieCoreProjection.preparePoseKeypointCamera(props);
    const cameraAt: (t: number) => IAutoMovieResolvedCamera =
      AutoMovieCoreCamera.prepareResolveCameraAt(
        camera.transform,
        motion,
        camera.id,
      );
    if (motion !== null) return (t) => projectThrough(cameraAt(t));
    const fixed: AutoMovieCoreProjection.IPoseKeypointCamera =
      projectThrough(cameraAt(0));
    return () => fixed;
  } catch (error) {
    // Surface camera preparation errors after the actor's pose and rig.
    return (): never => {
      throw error;
    };
  }
}

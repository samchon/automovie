import { AutoMovieCoreAir, AutoMovieCoreGravity } from "@automovie/core";
import type {
  IAutoMovieMotionHumanThrowObjectLaunch,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A launch's drag-free path.
 * Parameter launch: The launch.
 * Returns: The reader of its point, world metres, at seconds after the release.
 */
export function preparePath(
  launch: IAutoMovieMotionHumanThrowObjectLaunch.ILaunch,
): (t: number) => IAutoMovieVector3 {
  const projectile = AutoMovieCoreAir.prepareProjectile({
    origin: launch.point,
    velocity: launch.velocity,
    gravity: AutoMovieCoreGravity.down(),
  });
  return (t: number): IAutoMovieVector3 => projectile(t).position;
}

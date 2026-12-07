import type {
  IAutoMovieMotionHumanThrowObjectLaunch,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProjectile,
} from "@automovie/interface";

/**
 * The launch a throw publishes for its prop (`IHumanActionPlan.launches`),
 * the same release point and velocity the catcher reads; none for an
 * empty-handed throw.
 * Parameter prop: The thrown prop, or undefined.
 * Parameter attitude: How it turns in flight; its release rotation kept when
 * absent.
 * Parameter launch: The throw's launch.
 * Returns: The published launches.
 */
export function launches(
  prop: string | undefined,
  attitude: IAutoMovieProjectile.IAttitude | undefined,
  launch: IAutoMovieMotionHumanThrowObjectLaunch.ILaunch,
): IAutoMovieMotionPropLaunch[] {
  return prop === undefined
    ? []
    : [
        {
          prop,
          time: launch.time,
          point: launch.point,
          velocity: launch.velocity,
          ...(attitude === undefined ? {} : { attitude }),
        },
      ];
}

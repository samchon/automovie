import type { IAutoMovieMotionHumanReachCourseStage } from "@automovie/interface";

/** State a path's sideways component for the other side of the body. */
export function mirrorCourse(
  component: IAutoMovieMotionHumanReachCourseStage.IComponent,
): IAutoMovieMotionHumanReachCourseStage.IComponent {
  if (typeof component === "number") return -component;
  const { from, to, waves } = component;
  return {
    from: -from,
    ...(to === undefined ? {} : { to: -to }),
    ...(waves === undefined
      ? {}
      : { waves: waves.map((wave) => ({ ...wave, amplitude: -wave.amplitude })) }),
  };
}

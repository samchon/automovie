import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanToolWork,
} from "@automovie/interface";

/**
 * Face the tool's work. A surface keeps its own normal. A bare point faces the
 * performer, pitched for the tool.
 */
export function faceHumanToolWork(
  tool: IAutoMovieMotionHumanToolWork.Kind,
  on: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionFrameTarget {
  return on.type === "world"
    ? {
        type: "proportional",
        of: { type: "between", a: on, b: { type: "root" }, share: 0, axes: "root" },
        pitch: POINT_PITCH[tool],
      }
    : on;
}

/**
 * Degrees the frame on a bare point pitches down from level.
 *
 * A hammer meets it from above and a screwdriver from the performer's side. A
 * saw slopes at the middle of the 20 to 60 degrees a blade may take.
 *
 * @see Disston, Tool Manual for School Shops (1927): 45 degrees to crosscut, 60 to rip
 */
const POINT_PITCH: Readonly<Record<IAutoMovieMotionHumanToolWork.Kind, number>> = {
  hammer: 0,
  saw: 40,
  screwdriver: -90,
  stir: 90,
};

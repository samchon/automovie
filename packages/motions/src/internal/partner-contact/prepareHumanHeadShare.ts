import type { IAutoMovieMotionHumanJoints } from "@automovie/interface";

/*
 * Head phrases: the head moved on the neck by joint angles, with no target to
 * look at (a nod, a shake, a tilt to one side).
 *
 * Each angle is shared half by the neck and half by the head, the two joints of
 * the cervical chain the rig has. A head aimed at something is the gaze
 * primitive's.
 */

/**
 * A head angle shared between the neck and the head.
 * Parameter axis: Which of the clinical `[flexion, abduction, twist]`.
 * Returns: The reader of the two joints' angles from the whole angle, degrees.
 */
export function prepareHumanHeadShare(
  axis: 0 | 1 | 2,
): (degrees: number) => IAutoMovieMotionHumanJoints.Angles {
  const on: (degrees: number) => [number, number, number] =
    axis === 0
      ? (degrees: number): [number, number, number] => [degrees, 0, 0]
      : axis === 1
        ? (degrees: number): [number, number, number] => [0, degrees, 0]
        : (degrees: number): [number, number, number] => [0, 0, degrees];
  return (degrees: number): IAutoMovieMotionHumanJoints.Angles => ({
    neck: on(HUMAN_HEAD_NECK * degrees),
    head: on((1 - HUMAN_HEAD_NECK) * degrees),
  });
}

/**
 * The neck's share of a head angle; the head joint takes the rest.
 */
const HUMAN_HEAD_NECK: number = 0.5;

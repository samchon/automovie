import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { formationCourseFrame } from "../../../../../packages/motions/src/ensemble/internal/formationCourseFrame";

/**
 * A steered course's frame keeps the heading of its last moving span at or
 * before the second, else of the first after it, read from spans found once per
 * course instead of scanned at every read.
 *
 * Scenarios:
 *
 * 1. A course that waits, walks, stands, turns and stands to its end, and one that
 *    never moves, is read before, at, between and after every sample, in
 *    shuffled order, against the original span scan.
 * 2. A one-sample course keeps heading zero.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the heading rule and the scenarios list the standing and moving stretches it covers.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the formation's own course reader on typed in-memory samples.
 * @evidence contracts/development/testing.md#independent-expectations The original backward-then-forward span scan, written out here, is the reference for every heading, compared as identical doubles.
 */
export function test_motions_ensemble_course_frame_headings(): void {
  function course(
    points: readonly [number, number, number][],
  ): IAutoMovieMotionHumanFormation.ICourse {
    return {
      kind: "course",
      samples: points.map(
        ([seconds, x, z]): IAutoMovieMotionHumanFormation.ISample => ({
          seconds,
          x,
          y: 0,
          z,
        }),
      ),
    };
  }
  const walking: IAutoMovieMotionHumanFormation.ICourse = course([
    [0, 0, 0],
    [0.5, 0, 0],
    [1, 0, 0.6],
    [1.5, 0.2, 1.2],
    [2, 0.2, 1.2],
    [2.5, 0.2, 1.2],
    [3, -0.4, 1.4],
    [3.5, -0.4, 1.4],
    [4, -0.4, 1.4],
  ]);
  const still: IAutoMovieMotionHumanFormation.ICourse = course([
    [0, 1, 1],
    [1, 1, 1],
    [2, 1, 1],
  ]);
  for (const frame of [walking, still]) {
    const times: number[] = frame.samples
      .flatMap(({ seconds }): number[] => [
        seconds - 0.2,
        seconds,
        seconds + 0.25,
      ])
      .reverse();
    for (const seconds of [
      ...times,
      ...times.slice().sort((a: number, b: number): number => a - b),
    ])
      TestValidator.predicate(
        `the heading at ${seconds} s`,
        Object.is(
          formationCourseFrame(frame, seconds).heading,
          scanned(frame, seconds),
        ),
      );
  }
  TestValidator.equals(
    "a one-sample course",
    formationCourseFrame(course([[0, 2, 3]]), 1).heading,
    0,
  );
}

/* The original reader's heading: the nearest moving span, scanned per read. */
function scanned(
  frame: IAutoMovieMotionHumanFormation.ICourse,
  seconds: number,
): number {
  const s: readonly IAutoMovieMotionHumanFormation.ISample[] = frame.samples;
  let i: number = 0;
  let hi: number = Math.max(0, s.length - 2);
  while (i < hi) {
    const mid: number = (i + hi + 1) >> 1;
    if (s[mid]!.seconds <= seconds) i = mid;
    else hi = mid - 1;
  }
  function heading(k: number): number | null {
    const p: IAutoMovieMotionHumanFormation.ISample = s[k]!;
    const q: IAutoMovieMotionHumanFormation.ISample = s[k + 1]!;
    return Math.hypot(q.x - p.x, q.z - p.z) < 1e-9
      ? null
      : (Math.atan2(q.x - p.x, q.z - p.z) * 180) / Math.PI;
  }
  let yaw: number | null = null;
  for (let k: number = Math.min(i, s.length - 2); k >= 0 && yaw === null; --k)
    yaw = heading(k);
  for (
    let k: number = Math.min(i, s.length - 2) + 1;
    k < s.length - 1 && yaw === null;
    ++k
  )
    yaw = heading(k);
  return yaw ?? 0;
}

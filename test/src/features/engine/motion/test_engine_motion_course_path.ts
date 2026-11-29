import type { IAutoMovieMotionCourse } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { MotionCourseFailure } from "../../../../../packages/engine/src/motion/internal/motionCourseFailure";
import { motionCoursePath } from "../../../../../packages/engine/src/motion/internal/motionCoursePath";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** Projection, square root and trigonometry at this fixture's metre scale. */
const PATH_ROUNDING: number = 128 * Number.EPSILON;

/**
 * A graded leg uses path distance and a reverse turn uses travel direction, as
 * the engine course lays its rows (moved from the archetype course, #4329).
 *
 * Scenarios:
 *
 * 1. A 4 m straight rising 3 m, a reversed right quarter turn of radius 2 and a 1
 *    m straight lay 5 + π + 1 m of path; half way up the slope the root is 2 m
 *    on and 1.5 m up, and the reverse arc ends facing north.
 * 2. A near-vertical grade whose slope squared overflows still has its
 *    representable length, and half of it projects exactly.
 * 3. Large and subnormal grades keep both projections and the descent's sign.
 * 4. A second leg whose station overflows or rounds onto the first's refuses on
 *    `course.legs[1]`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes a graded leg, reverse turn, scaled projection and distinct finite station boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Lays and samples actual course rows over ordinary, very steep, large and subnormal inputs. Both total overflow and a next station that rounds to the previous station must refuse on `course.legs[1]`.
 * @evidence contracts/development/testing.md#independent-expectations A 3-4-5 grade takes five metres, and a quarter circle of radius two takes pi metres. Similar triangles give the intermediate projections and retain the authored signs even when intermediate products leave binary64.
 */
export function test_engine_motion_course_path(): void {
  const course: IAutoMovieMotionCourse.ICourse = {
    start: { x: 1, z: 2, heading: 90 },
    cruise: 1,
    legs: [
      { kind: "straight", length: 4, rise: 3 },
      { kind: "turn", radius: 2, angle: -90, reverse: true },
      { kind: "straight", length: 1 },
    ],
  };
  const laid: motionCoursePath.ILayResult = motionCoursePath.lay(course);
  const [slope, reverse, exit] = laid.rows;
  TestValidator.predicate(
    "a 3–4 grade adds five metres of path before a quarter circle",
    nclose(laid.length, 6 + Math.PI, PATH_ROUNDING) &&
      nclose(reverse!.from, 5, PATH_ROUNDING) &&
      nclose(exit!.progress, 5 - Math.PI, PATH_ROUNDING),
  );
  const halfway: motionCoursePath.IPose = motionCoursePath.advance(slope!, 2.5);
  TestValidator.predicate(
    "half way uphill covers two metres east and rises one and a half metres",
    vclose(halfway, { x: 3, y: 1.5, z: 2 }, PATH_ROUNDING) &&
      halfway.heading === 90,
  );
  TestValidator.predicate(
    "the reverse arc backs west and south while facing turns from east to north",
    vclose(exit!, { x: 3, y: 3, z: 0 }, PATH_ROUNDING) &&
      nclose(exit!.heading, 0, PATH_ROUNDING),
  );

  function grade(run: number, rise: number): motionCoursePath.ILayResult {
    return motionCoursePath.lay({
      ...course,
      start: { x: 0, z: 0, heading: 0 },
      legs: [{ kind: "straight", length: run, rise }],
    });
  }
  const nearVertical: motionCoursePath.ILayResult = grade(2 ** -300, 2 ** 300);
  TestValidator.equals(
    "a steep grade can have representable length even when its slope squared overflows",
    nearVertical.length,
    2 ** 300,
  );
  const projected: motionCoursePath.IPose = motionCoursePath.advance(
    nearVertical.rows[0]!,
    2 ** 299,
  );
  TestValidator.equals(
    "half the steep leg",
    [projected.y, projected.z],
    [2 ** 299, 2 ** -301],
  );

  const large: number = 2 ** 600;
  const descent: motionCoursePath.ILayResult = grade(3 * large, -4 * large);
  const middle: motionCoursePath.IPose = motionCoursePath.advance(
    descent.rows[0]!,
    2.5 * large,
  );
  TestValidator.predicate(
    "large products retain both projections and the descending sign",
    nclose(middle.y / large, -2, PATH_ROUNDING) &&
      nclose(middle.z / large, 1.5, PATH_ROUNDING),
  );
  const tiny: number = Number.MIN_VALUE;
  const short: motionCoursePath.ILayResult = grade(3 * tiny, 4 * tiny);
  const subnormal: motionCoursePath.IPose = motionCoursePath.advance(
    short.rows[0]!,
    2 * tiny,
  );
  TestValidator.equals(
    "tiny products recover the two rounded subnormal projections",
    [subnormal.y, subnormal.z],
    [2 * tiny, tiny],
  );

  for (const secondLength of [1, 2 ** 1023]) {
    let refused: string | undefined;
    try {
      motionCoursePath.lay({
        ...course,
        start: { x: 0, z: 0, heading: 0 },
        legs: [
          { kind: "straight", length: 2 ** 1023 },
          { kind: "straight", length: secondLength },
        ],
      });
    } catch (error) {
      if (!(error instanceof MotionCourseFailure)) throw error;
      refused = error.failure.axis;
    }
    TestValidator.equals(
      "each leg needs a distinct finite station",
      refused,
      "course.legs[1]",
    );
  }
}

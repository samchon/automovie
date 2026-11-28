import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMark } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../internal/throwsError";

/**
 * Kinematic inspection marks: `markRomOvershoot(entries)` flags each joint past
 * its range at `<path>/rom`; `markBalance(props)` draws the centre at
 * `<path>/com`, flagged when it lies outside the base of support, and that
 * base, the XZ convex hull of the support points, at `<path>/support`.
 *
 * Scenarios:
 *
 * 1. Overshoots 0, 5 and Infinity: marks for the second and third only, kind
 *    "rom", label "range overshoot", colour 0x556b2f, flagged, at the joint.
 * 2. Negative overshoots, -1 and the least negative double, are refused.
 * 3. Support on (0,0,0), (1,0,0), (0,0,1) and a fourth point inside: the base is a
 *    closed polyline of the three hull points; the centre (0.2, 1, 0.2) is
 *    unflagged, (2, 1, 2) flagged.
 * 4. One support point draws a point and two a segment; none is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers ROM markings and support hull marks, including no-fault entries, flagged centres and malformed inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the ROM and balance mark owners with direct entries and support points, then inspects paths, flags, shapes and errors.
 * @evidence contracts/development/testing.md#independent-expectations Only strictly positive or infinite overshoots in the fixture mark the joint. The three outer points define the support triangle. A point inside and one outside distinguish flagging, while one or two support points have known dimensionality.
 */
export function test_engine_kinematics_inspection_marks(): void {
  const at = { x: 1, y: 2, z: 3 };

  // 1.
  const marks: IAutoMovieMark[] =
    AutoMovieEngineKinematics.markAutoMovieRomOvershoot([
      { path: "a", at, overshoot: 0 },
      { path: "b", at, overshoot: 5 },
      { path: "c", at, overshoot: Infinity },
    ]);
  TestValidator.equals(
    "paths",
    marks.map((m: IAutoMovieMark): string => m.path),
    ["b/rom", "c/rom"],
  );
  TestValidator.equals("mark", marks[0], {
    path: "b/rom",
    kind: "rom",
    label: "range overshoot",
    color: 0x556b2f,
    shape: { type: "points", points: [1, 2, 3] },
    flagged: true,
    anchor: null,
  });

  // 2.
  for (const overshoot of [-1, -Number.MIN_VALUE])
    TestValidator.predicate(
      `${overshoot}`,
      throwsError(
        (): unknown =>
          AutoMovieEngineKinematics.markAutoMovieRomOvershoot([
            { path: "a", at, overshoot },
          ]),
        "markAutoMovieRomOvershoot",
      ),
    );

  // 3.
  const support = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 0.1, y: 0, z: 0.1 },
  ];
  const inside: IAutoMovieMark[] =
    AutoMovieEngineKinematics.markAutoMovieBalance({
      path: "body",
      centre: { x: 0.2, y: 1, z: 0.2 },
      support,
    });
  TestValidator.equals(
    "com",
    [inside[0]!.path, inside[0]!.kind, inside[0]!.color, inside[0]!.flagged],
    ["body/com", "com", 0x6b8e23, false],
  );
  const base = inside[1]!.shape;
  TestValidator.predicate(
    "base",
    inside[1]!.path === "body/support" &&
      base.type === "polyline" &&
      base.closed === true &&
      base.points.length === 9,
  );
  TestValidator.equals(
    "outside",
    AutoMovieEngineKinematics.markAutoMovieBalance({
      path: "body",
      centre: { x: 2, y: 1, z: 2 },
      support,
    })[0]!.flagged,
    true,
  );

  // 4.
  TestValidator.equals(
    "one and two",
    [
      AutoMovieEngineKinematics.markAutoMovieBalance({
        path: "b",
        centre: at,
        support: support.slice(0, 1),
      })[1]!.shape.type,
      AutoMovieEngineKinematics.markAutoMovieBalance({
        path: "b",
        centre: at,
        support: support.slice(0, 2),
      })[1]!.shape.type,
    ],
    ["points", "segments"],
  );
  TestValidator.predicate(
    "none",
    throwsError(
      (): unknown =>
        AutoMovieEngineKinematics.markAutoMovieBalance({
          path: "b",
          centre: at,
          support: [],
        }),
      "no support point",
    ),
  );
}

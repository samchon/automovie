import {
  AutoMovieEngineMotionSupport,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieLinkBody,
  IAutoMovieMotionSupport,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineMotionSupport` forms an entity's centre of mass over its link
 * bodies, the polygon of its planted contacts, and the static stability margin
 * of a point over that polygon.
 *
 * Scenarios:
 *
 * 1. Two point masses of 2 and 6 kg give 8 kg at the weighted mean; no mass is
 *    refused.
 * 2. Link bodies carried by their links' frames give their declared centres in
 *    the world; a massless body is skipped whatever its centre, and a body
 *    with mass but no declared centre is refused by link.
 * 3. A square of contacts with an interior one gives the square's four
 *    corners as the polygon.
 * 4. The margin over the square `[−1, 1]²` is 1 at its centre, 0.5 halfway to
 *    an edge, 0 on an edge, −1 a unit beyond an edge and −√2 beyond a corner;
 *    over a segment or a single contact it is minus the distance, 0 on it; an
 *    empty polygon gives `-Infinity`.
 * 5. A walking quadruped's three planted hooves keep its centre inside, and
 *    the margin is the distance to the nearest edge worked by hand.
 * 6. Rotating and translating contacts and point together keeps the margin,
 *    and mirroring them keeps it too.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the centre of mass, link-body placement and refusal, the hull, each margin case and the rigid-motion and mirror invariance.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `centre`, `masses`, `polygon` and `margin` directly on literal masses, link bodies and contacts.
 * @evidence contracts/development/testing.md#independent-expectations Expected centres are weighted means worked by hand, margins are point-to-line and point-to-segment distances of the literal squares, segments and triangle, and invariance compares against the untransformed margin.
 */
export function test_engine_motion_support_margin(): void {
  // 1. Point masses.
  const total: IAutoMovieMotionSupport.IMass = value(
    AutoMovieEngineMotionSupport.centre([
      { mass: 2, centre: { x: 0, y: 0, z: 0 } },
      { mass: 6, centre: { x: 4, y: 2, z: 0 } },
    ]),
  );
  TestValidator.predicate(
    "two point masses",
    total.mass === 8 && vclose(total.centre, { x: 3, y: 1.5, z: 0 }, 1e-15),
  );
  TestValidator.predicate(
    "no mass is refused",
    AutoMovieEngineMotionSupport.centre([]).success === false,
  );

  // 2. Link bodies in their links' frames.
  const frames: Record<"trunk" | "neck", IAutoMovieTransform> = {
    trunk: {
      translation: { x: 1, y: 1.2, z: 0 },
      rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 90),
      scale: { x: 1, y: 1, z: 1 },
    },
    neck: {
      translation: { x: 1, y: 1.5, z: 0.8 },
      rotation: AutoMovieEngineQuaternion.identity(),
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const bodies: IAutoMovieLinkBody<"trunk" | "neck">[] = [
    body("trunk", 400, { x: 0, y: 0, z: 0.1 }),
    body("neck", 50, { x: 0, y: 0.2, z: 0 }),
  ];
  const placed: IAutoMovieMotionSupport.IMass[] = value(
    AutoMovieEngineMotionSupport.masses(
      bodies,
      (link: "trunk" | "neck"): IAutoMovieTransform => frames[link],
    ),
  );
  TestValidator.predicate(
    "link bodies carried by their frames",
    placed[0]!.mass === 400 &&
      vclose(placed[0]!.centre, { x: 1.1, y: 1.2, z: 0 }, 1e-12) &&
      vclose(placed[1]!.centre, { x: 1, y: 1.7, z: 0.8 }, 1e-12),
  );
  TestValidator.predicate(
    "a body with mass but no declared centre is refused",
    AutoMovieEngineMotionSupport.masses(
      [{ ...bodies[0]!, body: { mass: 400, centerOfMass: null } }],
      (link: "trunk" | "neck"): IAutoMovieTransform => frames[link],
    ).success === false,
  );
  const skipped: IAutoMovieMotionSupport.IMass[] = value(
    AutoMovieEngineMotionSupport.masses(
      [{ ...bodies[0]!, body: { mass: 0, centerOfMass: null } }, bodies[1]!],
      (link: "trunk" | "neck"): IAutoMovieTransform => frames[link],
    ),
  );
  TestValidator.predicate(
    "a massless body is skipped whatever its centre",
    skipped.length === 1 &&
      skipped[0]!.mass === 50 &&
      vclose(skipped[0]!.centre, { x: 1, y: 1.7, z: 0.8 }, 1e-12),
  );

  // 3. The support polygon.
  const square: IAutoMovieVector3[] = AutoMovieEngineMotionSupport.polygon([
    { x: -1, y: 0, z: -1 },
    { x: 1, y: 0.1, z: -1 },
    { x: 0.2, y: 0, z: 0.3 },
    { x: 1, y: 0, z: 1 },
    { x: -1, y: 0.05, z: 1 },
  ]);
  TestValidator.predicate(
    "the square's corners",
    square.length === 4 &&
      square.every(
        (v: IAutoMovieVector3): boolean =>
          Math.abs(v.x) === 1 && Math.abs(v.z) === 1,
      ),
  );

  // 4. Margins.
  for (const [name, x, z, expected] of [
    ["centre", 0, 0, 1],
    ["halfway", 0.5, 0, 0.5],
    ["on an edge", 1, 0.3, 0],
    ["beyond an edge", 2, 0, -1],
    ["beyond a corner", 2, 2, -Math.SQRT2],
  ] as const)
    TestValidator.predicate(
      `square margin ${name}`,
      nclose(
        AutoMovieEngineMotionSupport.margin(square, { x, y: 0.7, z }),
        expected,
        1e-15,
      ),
    );
  const segment: IAutoMovieVector3[] = AutoMovieEngineMotionSupport.polygon([
    { x: 0, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
  ]);
  TestValidator.predicate(
    "segment margins",
    nclose(
      AutoMovieEngineMotionSupport.margin(segment, { x: 1, y: 0, z: 0.5 }),
      -0.5,
      1e-15,
    ) &&
      AutoMovieEngineMotionSupport.margin(segment, { x: 1, y: 0, z: 0 }) === 0 &&
      nclose(
        AutoMovieEngineMotionSupport.margin(segment, { x: 3, y: 0, z: 0 }),
        -1,
        1e-15,
      ),
  );
  TestValidator.predicate(
    "a single contact and an empty polygon",
    nclose(
      AutoMovieEngineMotionSupport.margin([{ x: 1, y: 0, z: 1 }], {
        x: 4,
        y: 0,
        z: 5,
      }),
      -5,
      1e-15,
    ) &&
      AutoMovieEngineMotionSupport.margin([], { x: 0, y: 0, z: 0 }) ===
        -Infinity,
  );

  // 5. A walking quadruped on three hooves: fore pair and one hind hoof.
  const hooves: IAutoMovieVector3[] = AutoMovieEngineMotionSupport.polygon([
    { x: 0.25, y: 0, z: 0.8 },
    { x: -0.25, y: 0, z: 0.8 },
    { x: 0.25, y: 0, z: -0.8 },
  ]);
  // The hypotenuse from (−0.25, 0.8) to (0.25, −0.8) runs along (0.5, −1.6),
  // so its line through the origin is 1.6 x + 0.5 z = 0.
  const hypotenuse: number =
    Math.abs(1.6 * 0.05 + 0.5 * 0.1) / Math.hypot(1.6, 0.5);
  TestValidator.predicate(
    "a walk's centre inside three hooves",
    nclose(
      AutoMovieEngineMotionSupport.margin(hooves, { x: 0.05, y: 1, z: 0.1 }),
      Math.min(hypotenuse, 0.25 - 0.05, 0.8 - 0.1),
      1e-15,
    ),
  );

  // 6. Rigid motion and mirror.
  const contacts: IAutoMovieVector3[] = [
    { x: 0.3, y: 0, z: 0.9 },
    { x: -0.35, y: 0, z: 0.7 },
    { x: 0.2, y: 0, z: -0.8 },
    { x: -0.3, y: 0, z: -0.75 },
  ];
  const turn: number = 0.7;
  function moved(v: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: v.x * Math.cos(turn) + v.z * Math.sin(turn) + 3,
      y: v.y + 0.4,
      z: -v.x * Math.sin(turn) + v.z * Math.cos(turn) - 2,
    };
  }
  for (const probe of [
    { x: 0, y: 1, z: 0 },
    { x: 0.5, y: 1, z: 0.2 },
    { x: -1, y: 1, z: 2 },
  ]) {
    const plain: number = AutoMovieEngineMotionSupport.margin(
      AutoMovieEngineMotionSupport.polygon(contacts),
      probe,
    );
    TestValidator.predicate(
      `rigid motion keeps the margin at (${probe.x}, ${probe.z})`,
      nclose(
        AutoMovieEngineMotionSupport.margin(
          AutoMovieEngineMotionSupport.polygon(contacts.map(moved)),
          moved(probe),
        ),
        plain,
        1e-12,
      ),
    );
    TestValidator.predicate(
      `mirroring keeps the margin at (${probe.x}, ${probe.z})`,
      nclose(
        AutoMovieEngineMotionSupport.margin(
          AutoMovieEngineMotionSupport.polygon(
            contacts.map(
              (v: IAutoMovieVector3): IAutoMovieVector3 => ({ ...v, x: -v.x }),
            ),
          ),
          { ...probe, x: -probe.x },
        ),
        plain,
        1e-12,
      ),
    );
  }
}

/*
 * A link body with a declared centre and no colliders.
 */
function body<Link extends string>(
  link: Link,
  mass: number,
  centre: IAutoMovieVector3,
): IAutoMovieLinkBody<Link> {
  return {
    link,
    body: { mass, centerOfMass: centre },
    shapes: [],
    parts: [],
  };
}

/*
 * The value of a successful support result.
 */
function value<Value>(
  result:
    | IAutoMovieMotionSupport.ISuccess<Value>
    | IAutoMovieMotionSupport.IFailure,
): Value {
  if (result.success === false) throw new Error(result.reason);
  return result.value;
}

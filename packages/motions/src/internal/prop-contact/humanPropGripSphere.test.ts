import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieVector3,
} from "@automovie/interface";

import { softPanel } from "../test/engine/softPanel";
import { testAffordance } from "../test/motions/testAffordance";
import { humanPropGripSphere } from "./humanPropGripSphere";

const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

/** The flesh of an apple, 8 cm across, resting on the prop's origin. */
const RADIUS: number = 0.04;
const CENTRE: IAutoMovieVector3 = { x: 0, y: RADIUS, z: 0 };

function sphere(
  radius: number = RADIUS,
  position: IAutoMovieVector3 = CENTRE,
  id: string = "flesh",
): IAutoMoviePhysicalShapeSphere {
  return { id, kind: "sphere", material: "wood", radius, transform: { position, rotation: ID } };
}

function box(id: string, position: IAutoMovieVector3): IAutoMoviePhysicalShapeBox {
  return {
    id,
    kind: "box",
    material: "wood",
    transform: { position, rotation: ID },
    halfExtents: { x: 0.002, y: 0.01, z: 0.002 },
  };
}

/** A stalk and a leaf above the flesh: rigid colliders that are not the grip. */
const STALK: IAutoMoviePhysicalShapeBox = box("stalk", { x: 0, y: 2 * RADIUS + 0.01, z: 0 });
const LEAF: IAutoMoviePhysicalShapeBox = box("leaf", { x: 0.01, y: 2 * RADIUS + 0.012, z: 0 });

/** A round power handle centred where the flesh is, as wide as the flesh. */
function grip(
  extra: Partial<IAutoMovieAffordance> = {},
  translation: IAutoMovieVector3 = CENTRE,
): IAutoMovieAffordance {
  return testAffordance("grip", "handle", translation, ID, {
    grip: "power",
    symmetry: "round",
    aperture: 2 * RADIUS,
    ...extra,
  });
}

function apple(
  overrides: Partial<IAutoMovieMotionHumanProp> = {},
  shapes: readonly IAutoMoviePhysicalShape[] = [sphere(), STALK, LEAF],
): IAutoMovieMotionHumanProp {
  return {
    subject: "apple",
    frame: { position: { x: 0, y: 0.9, z: 0.3 }, rotation: ID },
    points: {},
    affordances: [grip()],
    shapes,
    ...overrides,
  };
}

/**
 * Pin the spherical grasp of a compound prop.
 *
 * Scenarios:
 *
 * 1. A round power grip as wide as the prop's one sphere and centred on it
 *    names that sphere, whatever other rigid colliders the prop has, read from
 *    the `grip` site or from a site the caller gives.
 * 2. A prop that is not carried as a rigid thing (a fixture, a worn or
 *    self-moving prop, one under air drag, a soft one) has none.
 * 3. A site that is not a round power handle exactly spanning the sphere at
 *    its centre has none.
 * 4. A lone sphere, two spheres, no sphere or a malformed radius has none.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each admitted and refused prop.
 * @evidence contracts/development/testing.md#behavioral-verification Each case calls the reader on a whole prop and reads only its result.
 * @evidence contracts/development/testing.md#independent-expectations The sphere is the flesh the test declares; each refusal changes one declared field from it.
 */
describe("humanPropGripSphere", () => {
  test("names the one sphere a round power grip spans exactly among the prop's rigid colliders", () => {
    const expected = { centre: CENTRE, radius: RADIUS };
    assert.deepEqual(humanPropGripSphere(apple()), expected);
    assert.deepEqual(humanPropGripSphere(apple({}, [STALK, sphere(), LEAF])), expected);
    assert.deepEqual(humanPropGripSphere(apple({}, [sphere(), STALK])), expected);
    // A site the caller names is read in place of the `grip` site.
    const named: IAutoMovieAffordance = { ...grip(), id: "flesh" };
    assert.deepEqual(humanPropGripSphere(apple({ affordances: [named] }), named), expected);
  });

  test("refuses a prop that is not carried as one rigid thing", () => {
    const refused: readonly Partial<IAutoMovieMotionHumanProp>[] = [
      { fixed: true },
      {
        worn: {
          subject: "picker",
          bone: "rightHand",
          offset: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
        },
      },
      { motion: () => ({ position: { x: 0, y: 0.9, z: 0.3 }, rotation: ID }) },
      { body: { mass: 0.15, centerOfMass: null, drag: { coefficient: 0.47, area: Math.PI * RADIUS ** 2 } } },
      { soft: softPanel({ columns: 2, rows: 2 }) },
    ];
    for (const overrides of refused)
      assert.equal(humanPropGripSphere(apple(overrides)), undefined, Object.keys(overrides)[0]);
    // A fixture declared movable stays admitted, as does a body without drag.
    assert.deepEqual(humanPropGripSphere(apple({ fixed: false })), { centre: CENTRE, radius: RADIUS });
    assert.deepEqual(
      humanPropGripSphere(apple({ body: { mass: 0.15, centerOfMass: null } })),
      { centre: CENTRE, radius: RADIUS },
    );
  });

  test("refuses a site that is not a round power handle spanning the sphere at its centre", () => {
    const refused: readonly (readonly IAutoMovieAffordance[] | undefined)[] = [
      undefined,
      [],
      [{ ...grip(), id: "stalk" }],
      [{ ...grip(), kind: "bar" }],
      [grip({ symmetry: "half" })],
      [grip({ symmetry: "none" })],
      [grip({ symmetry: undefined })],
      [grip({ grip: "precision" })],
      [grip({ grip: undefined })],
      [grip({ aperture: 2 * RADIUS + 0.001 })],
      [grip({ aperture: RADIUS })],
      [grip({ aperture: undefined })],
      [grip({}, { x: 0.001, y: RADIUS, z: 0 })],
      [grip({}, { x: 0, y: RADIUS + 0.001, z: 0 })],
      [grip({}, { x: 0, y: RADIUS, z: -0.001 })],
    ];
    for (const [i, affordances] of refused.entries())
      assert.equal(humanPropGripSphere(apple({ affordances })), undefined, `site ${i}`);
  });

  test("refuses a lone sphere, two spheres, no sphere and a malformed radius", () => {
    const shapes: readonly (readonly IAutoMoviePhysicalShape[] | undefined)[] = [
      undefined,
      [],
      [sphere()],
      [sphere(), sphere(RADIUS, CENTRE, "core")],
      [sphere(), STALK, sphere(RADIUS, { x: 0, y: 3 * RADIUS, z: 0 }, "second")],
      [STALK, LEAF],
    ];
    for (const [i, declared] of shapes.entries())
      assert.equal(humanPropGripSphere(apple({ shapes: declared })), undefined, `shapes ${i}`);
    for (const radius of [0, -RADIUS, Number.NaN, Number.POSITIVE_INFINITY])
      assert.equal(
        humanPropGripSphere(apple({ affordances: [grip({ aperture: 2 * radius })] }, [sphere(radius), STALK])),
        undefined,
        `radius ${radius}`,
      );
  });
});

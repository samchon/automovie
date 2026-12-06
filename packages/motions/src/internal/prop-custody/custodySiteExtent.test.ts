import type {
  IAutoMovieMotionHumanProp,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { custodySiteExtent } from "./custodySiteExtent";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
// A half turn about x flips the site plane's normal.
const FLIPPED: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };

function site(rotation: IAutoMovieQuaternion): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z: 0 }, rotation, scale: { x: 1, y: 1, z: 1 } };
}

function prop(shapes?: readonly IAutoMoviePhysicalShape[]): IAutoMovieMotionHumanProp {
  return { subject: "prop", frame: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY }, points: {}, shapes };
}

// A ball spanning y 0.2..0.4 and a block spanning y -0.2..0.2.
const SHAPES: readonly IAutoMoviePhysicalShape[] = [
  {
    kind: "sphere",
    id: "ball",
    material: "wood",
    radius: 0.1,
    transform: { position: { x: 0, y: 0.3, z: 0 }, rotation: IDENTITY },
  },
  {
    kind: "box",
    id: "block",
    material: "wood",
    halfExtents: { x: 0.1, y: 0.2, z: 0.1 },
    transform: { position: { x: 0.5, y: 0, z: 0 }, rotation: IDENTITY },
  },
];

describe("custodySiteExtent", () => {
  test("measures the deepest and highest shape on each side of the plane", () => {
    assert.ok(Math.abs(custodySiteExtent(prop(SHAPES), site(IDENTITY), "below") - 0.2) < 1e-12);
    assert.ok(Math.abs(custodySiteExtent(prop(SHAPES), site(IDENTITY), "above") - 0.4) < 1e-12);
  });

  test("swaps the sides under a flipped site", () => {
    assert.ok(Math.abs(custodySiteExtent(prop(SHAPES), site(FLIPPED), "below") - 0.4) < 1e-12);
    assert.ok(Math.abs(custodySiteExtent(prop(SHAPES), site(FLIPPED), "above") - 0.2) < 1e-12);
  });

  test("occupies nothing on a side no shape reaches, nor without shapes", () => {
    assert.equal(custodySiteExtent(prop([SHAPES[0]!]), site(IDENTITY), "below"), 0);
    assert.equal(custodySiteExtent(prop(), site(IDENTITY), "above"), 0);
  });
});

import type { IAutoMovieMotionHumanProp } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { drag } from "./drag";

describe("drag", () => {
  test("joins a declared quadratic drag with the body's mass", () => {
    assert.deepEqual(
      drag({
        ...BARE,
        body: {
          mass: 0.4,
          centerOfMass: null,
          drag: { coefficient: 0.47, area: 0.01 },
        },
      }),
      { coefficient: 0.47, area: 0.01, mass: 0.4 },
    );
  });

  test("declares none for a body without drag or a prop without a body", () => {
    assert.equal(
      drag({ ...BARE, body: { mass: 0.02, centerOfMass: null } }),
      undefined,
    );
    assert.equal(drag(BARE), undefined);
  });
});

const BARE: IAutoMovieMotionHumanProp = {
  subject: "rock",
  frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  points: {},
};

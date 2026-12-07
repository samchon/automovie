import type { IAutoMovieProjectile } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareHumanProjectileWindow } from "./prepareHumanProjectileWindow";

describe("prepareHumanProjectileWindow", () => {
  test("certifies a root clear of the swept box by more than its reach and radius", () => {
    // Over 1 s from (0, 2, 0) at (4, 0, 0) under (0, -10, 0) the sphere's
    // centre stays in x in [0, 4], y in [-3, 2], z in [0, 0].
    const clear = prepareHumanProjectileWindow(FLIGHT, 1, 0.1)!;
    assert.equal(clear({ x: 2, y: 0, z: 1.2 }, 1), true);
    assert.equal(clear({ x: 2, y: 0, z: 1.1 }, 1), false);
    assert.equal(clear({ x: 5.2, y: 0, z: 0 }, 1), true);
    assert.equal(clear({ x: 2, y: 3.1, z: 0 }, 1), false);
    assert.equal(clear({ x: 2, y: -4.2, z: 0 }, 1), true);
  });

  test("encloses the apex a rising flight reaches inside the window", () => {
    // Rising at 10 m/s under 10 m/s^2, the apex is 5 m up at 1 s, inside a
    // 2 s window although both ends lie at the start height.
    const clear = prepareHumanProjectileWindow(
      { ...FLIGHT, velocity: { x: 0, y: 10, z: 0 } },
      2,
      0,
    )!;
    assert.equal(clear({ x: 0, y: 6.5, z: 0 }, 1), false);
    assert.equal(clear({ x: 0, y: 25.5, z: 0 }, 1), true);
  });

  test("certifies nothing for a reach that is not positive", () => {
    const clear = prepareHumanProjectileWindow(FLIGHT, 1, 0.1)!;
    assert.equal(clear({ x: 100, y: 0, z: 0 }, 0), false);
  });

  test("prepares no certificate for drag, an open or empty window, or a negative radius", () => {
    assert.equal(
      prepareHumanProjectileWindow(
        { ...FLIGHT, drag: { coefficient: 0.47, area: 0.01, mass: 0.4 } },
        1,
        0.1,
      ),
      undefined,
    );
    assert.equal(prepareHumanProjectileWindow(FLIGHT, Infinity, 0.1), undefined);
    assert.equal(prepareHumanProjectileWindow(FLIGHT, 0, 0.1), undefined);
    assert.equal(prepareHumanProjectileWindow(FLIGHT, 1, -0.1), undefined);
  });

  test("prepares no certificate when the box leaves the scalar scan's range", () => {
    assert.equal(
      prepareHumanProjectileWindow(
        { ...FLIGHT, velocity: { x: Number.MAX_VALUE / 2, y: 0, z: 0 } },
        1,
        0,
      ),
      undefined,
    );
  });
});

const FLIGHT: IAutoMovieProjectile = {
  origin: { x: 0, y: 2, z: 0 },
  velocity: { x: 4, y: 0, z: 0 },
  gravity: { x: 0, y: -10, z: 0 },
};

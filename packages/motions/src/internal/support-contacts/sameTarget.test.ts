import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameTarget } from "./sameTarget";

describe("sameTarget", (): void => {
  type Target = IAutoMovieMotionHumanSupport.IContact["target"];
  const rung: Target = { kind: "prop", subject: "ladder", point: "rung3" };
  const point: Target = {
    kind: "point",
    frame: "world",
    at: { x: 1, y: 0.5, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
  };

  test("matches the same target object, absent targets and the floor marker", (): void => {
    assert.equal(sameTarget(undefined, undefined), true);
    assert.equal(sameTarget("on", "on"), true);
    assert.equal(sameTarget(rung, rung), true);
    assert.equal(sameTarget(undefined, rung), false);
    assert.equal(sameTarget("on", rung), false);
  });

  test("matches a prop by its subject and point", (): void => {
    assert.equal(sameTarget(rung, { kind: "prop", subject: "ladder", point: "rung3" }), true);
    assert.equal(sameTarget(rung, { kind: "prop", subject: "ladder", point: "rung4" }), false);
    assert.equal(sameTarget(rung, { kind: "prop", subject: "stool", point: "rung3" }), false);
  });

  test("matches a point by its place and normal exactly", (): void => {
    assert.equal(
      sameTarget(point, { kind: "point", frame: "world", at: { x: 1, y: 0.5, z: 0 }, normal: { x: 0, y: 1, z: 0 } }),
      true,
    );
    assert.equal(
      sameTarget(point, { kind: "point", frame: "world", at: { x: 1, y: 0.5, z: 1e-12 }, normal: { x: 0, y: 1, z: 0 } }),
      false,
    );
    assert.equal(sameTarget(point, { kind: "point", frame: "world", at: { x: 1, y: 0.5, z: 0 } }), false);
  });

  test("never matches targets of different kinds", (): void => {
    assert.equal(sameTarget(rung, point), false);
    assert.equal(sameTarget(point, rung), false);
  });
});

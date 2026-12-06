import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareRotation } from "./prepareRotation";

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;

describe("prepareRotation", () => {
  it("has no turn when neither posture turns", () => {
    assert.equal(prepareRotation(undefined, undefined), undefined);
  });

  it("turns from the identity when only the second posture turns", () => {
    const quarter = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    const half = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(45);
    const about = { x: 1, y: 2, z: 3 };
    const read = prepareRotation(undefined, { about, turn: quarter })!(0.5);
    assert.deepEqual(read.about, about);
    for (const k of ["x", "y", "z", "w"] as const) assert.ok(close(read.turn[k], half[k]), k);
  });

  it("moves the pivot between both postures' pivots", () => {
    const id = AutoMovieEngineQuaternion.identity();
    const read = prepareRotation(
      { about: { x: 0, y: 0, z: 0 }, turn: id },
      { about: { x: 2, y: 0, z: 0 }, turn: id },
    )!(0.5);
    assert.deepEqual(read.about, { x: 1, y: 0, z: 0 });
  });
});

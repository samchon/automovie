import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { mean } from "./mean";

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-12;
const turn = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

describe("mean", () => {
  it("averages positions", () => {
    const id = { x: 0, y: 0, z: 0, w: 1 };
    const m = mean([
      { position: { x: 0, y: 0, z: 0 }, rotation: id },
      { position: { x: 2, y: 4, z: -2 }, rotation: id },
    ]);
    assert.deepEqual(m.position, { x: 1, y: 2, z: -1 });
  });

  it("reads the mid turn of two turns about one axis", () => {
    const m = mean([
      { position: { x: 0, y: 0, z: 0 }, rotation: turn(-20) },
      { position: { x: 0, y: 0, z: 0 }, rotation: turn(20) },
    ]);
    const id = { x: 0, y: 0, z: 0, w: 1 };
    for (const k of ["x", "y", "z", "w"] as const) assert.ok(close(m.rotation[k], id[k]), k);
  });

  it("treats a quaternion and its negation as the same turn", () => {
    const q = turn(30);
    const negated = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
    const m = mean([
      { position: { x: 0, y: 0, z: 0 }, rotation: q },
      { position: { x: 0, y: 0, z: 0 }, rotation: negated },
    ]);
    for (const k of ["x", "y", "z", "w"] as const) assert.ok(close(m.rotation[k], q[k]), k);
  });
});

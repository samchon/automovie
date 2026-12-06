import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frameHumanSurface } from "./frameHumanSurface";

const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-12;

describe("frameHumanSurface", () => {
  test("keeps the point and gives no turn for the world's own +Y and +Z", () => {
    const position = { x: 0.3, y: 1.2, z: -0.4 };
    const frame = frameHumanSurface(position, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 });
    assert.equal(frame.position, position);
    const { x, y, z, w } = frame.rotation;
    assert.ok(near(Math.abs(w), 1) && near(x, 0) && near(y, 0) && near(z, 0));
  });

  test("turns a quarter about +X when +Y lies along world +Z and +Z along world -Y", () => {
    const { x, y, z, w } = frameHumanSurface({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: -1, z: 0 }).rotation;
    const s: number = Math.sign(w);
    assert.ok(near(s * x, Math.SQRT1_2) && near(y, 0) && near(z, 0) && near(s * w, Math.SQRT1_2));
  });

  test("turns a half about +Y when +Z lies along world -Z", () => {
    const { x, y, z, w } = frameHumanSurface({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }).rotation;
    assert.ok(near(x, 0) && near(Math.abs(y), 1) && near(z, 0) && near(w, 0));
  });
});

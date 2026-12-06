import type { IAutoMovieMotionHumanFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFramePoint } from "./prepareHumanFramePoint";

const frame = (yaw: number) => ({ origin: { x: 1, y: 2, z: 3 }, yaw }) as IAutoMovieMotionHumanFrame;
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-12;

describe("prepareHumanFramePoint", () => {
  test("adds the local point to the origin on an unturned frame", () => {
    assert.deepEqual(prepareHumanFramePoint(frame(0))({ x: 0.5, y: -1, z: 2 }), { x: 1.5, y: 1, z: 5 });
  });

  test("reverses the horizontal axes on a frame turned half round, keeping the height", () => {
    const p = prepareHumanFramePoint(frame(180))({ x: 0.5, y: -1, z: 2 });
    assert.ok(near(p.x, 0.5) && p.y === 1 && near(p.z, 1));
  });

  test("keeps the horizontal distance from the origin at any turn", () => {
    const p = prepareHumanFramePoint(frame(37))({ x: 0.3, y: 0, z: 0.4 });
    assert.ok(near(Math.hypot(p.x - 1, p.z - 3), 0.5) && p.y === 2);
  });
});

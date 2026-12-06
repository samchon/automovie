import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanFrameRelative } from "./prepareHumanFrameRelative";
import { prepareHumanFrameWorld } from "./prepareHumanFrameWorld";

const close = (a: IAutoMovieVector3, b: IAutoMovieVector3): boolean =>
  Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.y - b.y) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;

describe("prepareHumanFrameRelative", () => {
  test("moves the origin to zero and turns the horizontal offset by the frame's cosine and sine", () => {
    // A quarter turn (cos 0, sin 1): world +X from the origin reads local +Z.
    const relative = prepareHumanFrameRelative({ x: 1, y: 0.5, z: 2 }, 0, 1);
    assert.ok(close(relative({ x: 2, y: 1.5, z: 2 }), { x: 0, y: 1, z: 1 }));
    assert.ok(close(relative({ x: 1, y: 0.5, z: 2 }), { x: 0, y: 0, z: 0 }));
  });

  test("inverts prepareHumanFrameWorld at the same heading", () => {
    const yaw: number = 0.7;
    const origin: IAutoMovieVector3 = { x: -0.4, y: 0.2, z: 3 };
    const world = prepareHumanFrameWorld(Math.cos(yaw), Math.sin(yaw));
    const relative = prepareHumanFrameRelative(origin, Math.cos(yaw), Math.sin(yaw));
    for (const local of [{ x: 0.3, y: 1, z: -0.2 }, { x: 0, y: 0, z: 1 }, { x: -2, y: -1, z: 0.5 }])
      assert.ok(close(relative(world(origin, local)), local));
  });

  test("keeps horizontal distances, as a rotation must", () => {
    const relative = prepareHumanFrameRelative({ x: 0, y: 0, z: 0 }, Math.cos(1.1), Math.sin(1.1));
    const p: IAutoMovieVector3 = relative({ x: 3, y: 7, z: 4 });
    assert.ok(Math.abs(Math.hypot(p.x, p.z) - 5) < 1e-12);
  });
});

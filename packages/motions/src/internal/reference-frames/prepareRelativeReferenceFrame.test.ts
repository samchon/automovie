import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRelativeReferenceFrame } from "./prepareRelativeReferenceFrame";

const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-12;

describe("prepareRelativeReferenceFrame", () => {
  const context = {} as IAutoMovieMotionHumanActionContext;

  test("gives an unturned target's offset from an unturned base", () => {
    const relative = prepareRelativeReferenceFrame(context, {
      target: { type: "world", transform: { position: { x: 3, y: 1, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      in: { type: "world", transform: { position: { x: 1, y: 1, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    })(0);
    assert.ok(near(relative.position.x, 2) && near(relative.position.y, 0) && near(relative.position.z, -3));
    assert.ok(near(Math.abs(relative.rotation.w), 1));
  });

  test("reads a point ahead of a base turned a quarter about +Y on the base's own axes", () => {
    const half: number = Math.PI / 4;
    const turn = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
    const relative = prepareRelativeReferenceFrame(context, {
      target: { type: "world", transform: { position: { x: 1, y: 0, z: 0 }, rotation: turn } },
      in: { type: "world", transform: { position: { x: 0, y: 0, z: 0 }, rotation: turn } },
    })(0);
    // The base's +Z points along world +X, so world +X is the base's +Z.
    assert.ok(near(relative.position.x, 0) && near(relative.position.y, 0) && near(relative.position.z, 1));
    assert.ok(near(Math.abs(relative.rotation.w), 1));
  });
});

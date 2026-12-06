import { ORIGIN } from "../../reference-frames/ORIGIN";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { path } from "./path";

describe("path", () => {
  test("moves the position at the velocity over the interval, unturned", () => {
    assert.deepEqual(
      path({ start: 1, end: 1.5 }, { x: 0.1, y: 1.2, z: 0 }, { x: 0, y: 0, z: 2 }),
      {
        type: "affine",
        interval: { start: 1, end: 1.5 },
        origin: { position: { x: 0.1, y: 1.2, z: 0 }, rotation: ORIGIN.rotation },
        velocity: { x: 0, y: 0, z: 2 },
      },
    );
  });
});

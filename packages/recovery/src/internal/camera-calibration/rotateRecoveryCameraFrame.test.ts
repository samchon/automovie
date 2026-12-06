import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotateRecoveryCameraFrame } from "./rotateRecoveryCameraFrame";

describe("rotateRecoveryCameraFrame", (): void => {
  test("left-multiplies an already rotated frame in row-major order", (): void => {
    const halfTurnAboutX: number[] = [1, 0, 0, 0, -1, 0, 0, 0, -1];
    const updated: number[] = rotateRecoveryCameraFrame(halfTurnAboutX, [0, 0, Math.PI / 2]);
    // The camera's X column turns to Y and its negative Y column turns to X.
    const expected: number[] = [0, 1, 0, 1, 0, 0, 0, 0, -1];
    assert.ok(updated.every((value, at) => Math.abs(value - expected[at]!) <= 1e-14));
    assert.deepEqual(halfTurnAboutX, [1, 0, 0, 0, -1, 0, 0, 0, -1]);
  });
});

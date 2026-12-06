import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { atPoint } from "./atPoint";

const ROOT: IAutoMovieVector3 = { x: 1, y: 0, z: 1 };

function near(actual: number | undefined, expected: number): void {
  assert.ok(
    actual !== undefined && Math.abs(actual - expected) <= 1e-12,
    `${actual} against ${expected}`,
  );
}

test("faces a fixed yaw whatever the root", () => {
  assert.equal(atPoint({ type: "yaw", yaw: 35 }, ROOT, 0), 35);
});

test("faces a world point from the root by its floor bearing", () => {
  near(atPoint({ type: "toward", toward: { x: 1, y: 2, z: 3 } }, ROOT, 0), 0);
  near(atPoint({ type: "toward", toward: { x: 2, y: 0, z: 1 } }, ROOT, 0), 90);
  near(atPoint({ type: "toward", toward: { x: 0, y: 0, z: 0 } }, ROOT, 0), -135);
});

test("keeps the current yaw on the point itself and none without a facing", () => {
  assert.equal(atPoint({ type: "toward", toward: { x: 1, y: 5, z: 1 } }, ROOT, 70), 70);
  assert.equal(atPoint(undefined, ROOT, 70), undefined);
});

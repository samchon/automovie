import type { IAutoMovieMotionHumanSustainedForce } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { valueAt } from "./valueAt";

test("reads a constant force's value at any second", () => {
  const value = { x: 0, y: -9.8, z: 0 };
  const force = { force: { type: "value", value } } as unknown as IAutoMovieMotionHumanSustainedForce;
  assert.equal(valueAt(force, 0), value);
  assert.equal(valueAt(force, 12.5), value);
});

test("reads a ruled force at the requested second", () => {
  const seconds: number[] = [];
  const force = {
    force: {
      type: "rule",
      read: (t: number) => {
        seconds.push(t);
        return { x: t, y: 0, z: 0 };
      },
    },
  } as unknown as IAutoMovieMotionHumanSustainedForce;
  assert.deepEqual(valueAt(force, 1.25), { x: 1.25, y: 0, z: 0 });
  assert.deepEqual(seconds, [1.25]);
});

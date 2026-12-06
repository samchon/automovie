import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMix } from "./prepareMix";

describe("prepareMix", (): void => {
  const mix: (w: number) => readonly [number, number, number] = prepareMix(
    [0, 10, -4],
    [8, 10, 4],
  );

  test("returns either end exactly at weights zero and one", (): void => {
    assert.deepEqual(mix(0), [0, 10, -4]);
    assert.deepEqual(mix(1), [8, 10, 4]);
  });

  test("mixes each component linearly", (): void => {
    assert.deepEqual(mix(0.25), [2, 10, -2]);
    assert.deepEqual(mix(0.5), [4, 10, 0]);
  });
});

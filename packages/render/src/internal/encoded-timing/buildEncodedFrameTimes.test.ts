import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildEncodedFrameTimes } from "./buildEncodedFrameTimes";

describe("encoded frame times", () => {
  test("samples two seconds at 30 fps without the endpoint", () => {
    const times: number[] = buildEncodedFrameTimes(30, 2);
    assert.equal(times.length, 60);
    assert.equal(times[0], 0);
    assert.equal(times[1], 1 / 30);
    assert.equal(times[59], 59 / 30);
  });

  test("rounds the encoded count without sampling a short tail", () => {
    assert.deepEqual(buildEncodedFrameTimes(4, 0.55), [0, 0.25]);
  });

  test("gives an empty sequence for zero rate or duration", () => {
    assert.deepEqual(buildEncodedFrameTimes(0, 2), []);
    assert.deepEqual(buildEncodedFrameTimes(30, 0), []);
  });
});

import { AutoMovieRenderScrub } from "@automovie/render";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

describe("encoded frame times", () => {
  test("samples two seconds at 30 fps without the endpoint", () => {
    const times: number[] = AutoMovieRenderScrub.frameTimes(30, 2);
    assert.equal(times.length, 60);
    assert.equal(times[0], 0);
    assert.equal(times[1], 1 / 30);
    assert.equal(times[59], 59 / 30);
  });

  test("rounds the encoded count without sampling a short tail", () => {
    assert.deepEqual(AutoMovieRenderScrub.frameTimes(4, 0.55), [0, 0.25]);
  });

  test("gives an empty sequence for zero rate or duration", () => {
    assert.deepEqual(AutoMovieRenderScrub.frameTimes(0, 2), []);
    assert.deepEqual(AutoMovieRenderScrub.frameTimes(30, 0), []);
  });
});

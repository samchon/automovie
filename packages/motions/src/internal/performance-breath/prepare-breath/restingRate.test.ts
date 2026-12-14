import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreRandom } from "@automovie/core";


import { restingRate } from "./restingRate";

test("draws a rate within the adult band of 12 to 20 a minute (Cretikos et al. 2008)", () => {
  for (let k: number = 0; k < 64; ++k) {
    const rate: number = restingRate(AutoMovieCoreRandom.createRandom(`rate${k}`));
    assert.ok(rate >= 12 && rate <= 20, `rate ${rate}`);
  }
});

test("draws the same rate from the same stream", () => {
  assert.equal(
    restingRate(AutoMovieCoreRandom.createRandom("same")),
    restingRate(AutoMovieCoreRandom.createRandom("same")),
  );
});

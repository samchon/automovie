import assert from "node:assert/strict";
import { test } from "node:test";

import {
  motionVariationSource,
} from "../../../../../tooling/test-runner/src/support/motions/motionVariationSource";
import {
  prepareHumanVariationDrawNormals,
} from "./prepareHumanVariationDrawNormals";

test(
  "draws reproducibly from independent seeded streams and respects distribution bounds",
  () => {
    const normal = prepareHumanVariationDrawNormals(1);
    function sample(seed: string, key: string): number {
      return normal(motionVariationSource({ seed }).series(key))[0]!;
    }
    const first: number = sample("same seed", "tempo");
    sample("same seed", "unrelated");
    assert.deepEqual(
      sample("same seed", "tempo"),
      first,
      "reordering named streams preserves a draw",
    );
    assert.ok(
      sample("other seed", "tempo") !== first &&
      sample("same seed", "stride") !== first,
      "the seed and stream name each distinguish a draw",
    );

    const N: number = 400;
    function series(index: number) {
      return motionVariationSource({ index }).series("draw");
    }

    // A standard normal truncated at two spreads has standard deviation 0.8796.

    const values: number[] = [];
    for (let i: number = 0; i < N; i++) {
      const drawn: number[] = normal(series(i));
      values.push(...drawn);
    }
    const mean: number = values.reduce((a, b) => a + b, 0) / N;
    const sd: number = Math.sqrt(
      values.reduce((a, b) => a + (b - mean) ** 2, 0) / N,
    );
    assert.ok(
      values.every((v) => Math.abs(v) <= 2) &&
      Math.abs(mean) <= 0.05 &&
      Math.abs(sd - 0.8796) <= 0.05,
      `normals lie in [-2, 2] with mean ${mean.toFixed(4)} and deviation ${sd.toFixed(4)}`,
    );
  },
);

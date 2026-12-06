import assert from "node:assert/strict";
import { test } from "node:test";

import {
  motionVariationSource,
} from "../../../../../tooling/test-runner/src/support/motions/motionVariationSource";
import { drawTruncatedNormalHumanVariationDisc } from "./drawTruncatedNormalHumanVariationDisc";

test(
  "keeps the truncated normal disc inside its radius and at the expected inner mass",
  () => {
    const N: number = 400;
    function series(index: number) {
      return motionVariationSource({ index }).series("draw");
    }

    // The radius-one mass relative to radius two is (1 - exp(-0.5)) / (1 - exp(-2)).

    let inside: number = 0;
    let widest: number = 0;
    for (let i: number = 0; i < N; i++) {
      const [x, y] = drawTruncatedNormalHumanVariationDisc(series(i));
      const r: number = Math.hypot(x, y);
      widest = Math.max(widest, r);
      if (r <= 1) inside++;
    }
    assert.ok(
      widest <= 2 + 1e-12 && Math.abs(inside / N - 0.455) <= 0.04,
      `the disc stays within radius 2 (widest ${widest.toFixed(4)}) with ${(inside / N).toFixed(3)} within radius 1`,
    );
  },
);

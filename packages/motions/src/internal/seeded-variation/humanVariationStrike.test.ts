import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { motionVariationSource } from "../test/motions/motionVariationSource";
import { HUMAN_VARIATION_ACROSS } from "./HUMAN_VARIATION_ACROSS";
import { HUMAN_VARIATION_CENTRE } from "./HUMAN_VARIATION_CENTRE";
import { HUMAN_VARIATION_SPREADS } from "./HUMAN_VARIATION_SPREADS";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";
import { humanVariationStrike } from "./humanVariationStrike";

describe("humanVariationStrike", () => {
  test("returns the shared centre when source is absent or radius is non-positive", () => {
    const source = motionVariationSource({ seed: "strike-a" });
    assert.equal(
      humanVariationStrike(undefined, "jab", { radius: 0.1, scatter: 0.05 }),
      HUMAN_VARIATION_CENTRE,
    );
    assert.equal(
      humanVariationStrike(source, "jab", { radius: 0, scatter: 0.05 }),
      HUMAN_VARIATION_CENTRE,
    );
    assert.equal(
      humanVariationStrike(source, "jab", { radius: -0.02, scatter: 0.05 }),
      HUMAN_VARIATION_CENTRE,
    );
  });

  test("keeps every drawn tangent offset within the region's radius and replays deterministically", () => {
    const radius: number = 0.04;
    for (let index: number = 0; index < 30; ++index) {
      const source = motionVariationSource({ seed: "strike-b", index });
      const draw = humanVariationStrike(source, "cross", {
        radius,
        scatter: 0.5,
        along: { up: 3, out: 4 },
      });
      assert.ok(
        Math.hypot(draw.up, draw.out) <= radius + 1e-12,
        `index ${index}: hypot=${Math.hypot(draw.up, draw.out)}`,
      );
      assert.deepEqual(
        humanVariationStrike(source, "cross", { radius, scatter: 0.5, along: { up: 3, out: 4 } }),
        draw,
      );
    }
  });

  /**
   * A limb scatter makes a novice's truncated spread overrun the radius while
   * an elite's fits it. On one seed, the two still keep the ratio of their
   * spreads.
   */
  test("keeps the novice-to-elite ratio of the offset when the radius binds", () => {
    const radius: number = 0.04;
    const scatter: number = 0.01;
    const novice = motionVariationSource({ seed: "strike-room", skill: 0 });
    const elite = motionVariationSource({ seed: "strike-room", skill: 1 });
    function spread(source: typeof novice): number {
      return Math.hypot(
        humanVariationDrawQuantity(source, "path", HUMAN_VARIATION_SPREADS.strike) * radius,
        HUMAN_VARIATION_ACROSS * scatter,
      );
    }
    const ratio: number = spread(novice) / spread(elite);
    const wide = humanVariationStrike(novice, "jab", { radius, scatter });
    const narrow = humanVariationStrike(elite, "jab", { radius, scatter });
    assert.ok(Math.hypot(wide.up, wide.out) <= radius + 1e-12);
    assert.ok(Math.abs(wide.up - ratio * narrow.up) <= 1e-12, `${wide.up} against ${ratio} x ${narrow.up}`);
    assert.ok(Math.abs(wide.out - ratio * narrow.out) <= 1e-12, `${wide.out} against ${ratio} x ${narrow.out}`);
  });
});

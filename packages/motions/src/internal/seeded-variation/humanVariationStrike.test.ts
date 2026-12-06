import { motionVariationSource } from "../../../../../test/src/support/motions/motionVariationSource";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { HUMAN_VARIATION_CENTRE } from "./HUMAN_VARIATION_CENTRE";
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
});

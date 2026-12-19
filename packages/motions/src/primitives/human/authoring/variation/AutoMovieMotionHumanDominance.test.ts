import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanDominance } from "../../../../index";

describe("AutoMovieMotionHumanDominance", () => {
  test("defaults an unnamed limb to the right on a context built outside a performance", () => {
    assert.deepEqual(AutoMovieMotionHumanDominance.of({}), {
      hand: "right",
      foot: "right",
    });
    assert.equal(AutoMovieMotionHumanDominance.hand({}), "right");
    assert.equal(AutoMovieMotionHumanDominance.stance({}), "orthodox");
  });

  test("reads a left-hander's hand, foot and stance, and keeps a named side", () => {
    const left = { dominance: { hand: "left", foot: "left" } } as const;
    assert.equal(AutoMovieMotionHumanDominance.hand(left), "left");
    assert.equal(AutoMovieMotionHumanDominance.foot(left), "left");
    assert.equal(AutoMovieMotionHumanDominance.stance(left), "southpaw");
    assert.equal(AutoMovieMotionHumanDominance.hand(left, "right"), "right");
  });

  test("reads a partner's dominance through the partner's reader", () => {
    // A performer reader carries the partner's own resolved dominance, so a
    // law defaulting the partner's hand agrees with the partner's own law.
    const partner = { dominance: { hand: "left", foot: "right" } } as const;
    assert.equal(AutoMovieMotionHumanDominance.hand(partner), "left");
    assert.equal(AutoMovieMotionHumanDominance.foot(partner), "right");
  });

  test("returns the contralateral side and restores the original when applied twice", () => {
    for (const [side, opposite] of [
      ["left", "right"],
      ["right", "left"],
    ] as const) {
      assert.equal(AutoMovieMotionHumanDominance.other(side), opposite);
      assert.equal(AutoMovieMotionHumanDominance.other(opposite), side);
      assert.equal(AutoMovieMotionHumanDominance.other(side), AutoMovieMotionHumanDominance.other(side));
    }
  });
});

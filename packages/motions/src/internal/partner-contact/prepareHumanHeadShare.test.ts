import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanHeadShare } from "./prepareHumanHeadShare";

describe("prepareHumanHeadShare", () => {
  test("splits a head turn between neck and head so the two sum to it on the chosen axis alone", () => {
    for (const axis of [0, 1, 2] as const) {
      const { neck, head } = prepareHumanHeadShare(axis)(24);
      for (let i = 0; i < 3; i++) {
        const sum: number = neck![i]! + head![i]!;
        assert.ok(Math.abs(sum - (i === axis ? 24 : 0)) < 1e-12, `${axis}:${i}`);
      }
      // Both joints turn the same way: neither undoes the other.
      assert.ok(neck![axis]! > 0 && head![axis]! > 0);
    }
  });

  test("scales linearly with the turn", () => {
    const share = prepareHumanHeadShare(1);
    assert.equal(share(20).neck![1], -2 * share(-10).neck![1]!);
    assert.equal(share(20).head![1], -2 * share(-10).head![1]!);
  });
});

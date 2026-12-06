import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { preparePlaybackOrdinals } from "./preparePlaybackOrdinals";

/** Inclusive leaf ranges, each written under its index as the ordinal. */
function prepare(leafCount: number, ranges: readonly (readonly [number, number])[]) {
  return preparePlaybackOrdinals(leafCount, (cover) =>
    ranges.forEach(([first, last], ordinal: number): void => cover(first, last, ordinal)),
  );
}

describe("preparePlaybackOrdinals", () => {
  test("lists, in ascending order, every range that covers each leaf", () => {
    const ranges: readonly (readonly [number, number])[] = [[0, 3], [2, 5], [4, 4], [1, 6], [6, 6]];
    const read = prepare(7, ranges);
    for (let leaf: number = 0; leaf < 7; ++leaf)
      assert.deepEqual(
        [...read(leaf)],
        ranges.flatMap(([first, last], ordinal: number): number[] =>
          first <= leaf && leaf <= last ? [ordinal] : []),
        `leaf ${leaf}`,
      );
  });

  test("covers a single leaf and a leaf no range reaches", () => {
    const read = prepare(1, [[0, 0]]);
    assert.deepEqual([...read(0)], [0]);
    assert.deepEqual([...prepare(5, [[0, 1]])(3)], []);
  });
});

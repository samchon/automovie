import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { addInspectorInterval } from "./addInspectorInterval";

describe("addInspectorInterval", (): void => {
  /** A repeatable sequence of whole numbers below `size`. */
  function sequence(size: number): () => number {
    let state: number = 1;
    return (): number => {
      state = (Math.imul(state, 1103515245) + 12345) >>> 0;
      return (state >>> 8) % size;
    };
  }

  test("tells a held range from a grown interval and a separate one", (): void => {
    const intervals: [number, number][] = [];
    assert.equal(addInspectorInterval(intervals, 10, 10, 1), "new");
    assert.equal(addInspectorInterval(intervals, 12, 12, 1), "new");
    assert.equal(addInspectorInterval(intervals, 12, 12, 1), "known");
    assert.equal(addInspectorInterval(intervals, 11, 11, 1), "extended");
    assert.deepEqual(intervals, [[10, 12]]);
    assert.equal(addInspectorInterval(intervals, 9, 9, 1), "extended");
    assert.equal(addInspectorInterval(intervals, 5, 20, 1), "extended");
    assert.deepEqual(intervals, [[5, 20]]);
  });

  test("makes one interval of all that a range reaches and leaves its neighbours", (): void => {
    const held = (): [number, number][] => [[0, 1], [4, 5], [8, 9], [12, 13], [20, 21]];
    const cases: readonly (readonly [
      first: number, last: number, answer: string, intervals: readonly [number, number][],
    ])[] = [
      // One away from 5 and from 12 joins both, and with them what lies between.
      [6, 11, "extended", [[0, 1], [4, 13], [20, 21]]],
      // Two away from every neighbour joins none.
      [15, 18, "new", [[0, 1], [4, 5], [8, 9], [12, 13], [15, 18], [20, 21]]],
      [7, 7, "extended", [[0, 1], [4, 5], [7, 9], [12, 13], [20, 21]]],
      [-3, -2, "new", [[-3, -2], [0, 1], [4, 5], [8, 9], [12, 13], [20, 21]]],
      [23, 24, "new", [[0, 1], [4, 5], [8, 9], [12, 13], [20, 21], [23, 24]]],
      [0, 21, "extended", [[0, 21]]],
      [12, 13, "known", held()],
    ];
    for (const [first, last, answer, expected] of cases) {
      const intervals: [number, number][] = held();
      assert.equal(addInspectorInterval(intervals, first, last, 1), answer, `${first} to ${last}`);
      assert.deepEqual(intervals, expected, `${first} to ${last}`);
    }
  });

  test("joins seconds only where they touch", (): void => {
    const intervals: [number, number][] = [];
    assert.equal(addInspectorInterval(intervals, 1, 1.5, 0), "new");
    assert.equal(addInspectorInterval(intervals, 1.6, 1.6, 0), "new");
    assert.equal(addInspectorInterval(intervals, 1.25, 1.25, 0), "known");
    assert.equal(addInspectorInterval(intervals, 1.5, 1.6, 0), "extended");
    assert.deepEqual(intervals, [[1, 1.6]]);
  });

  test("keeps one interval for frames 10 to 1000 seen in any order", (): void => {
    const intervals: [number, number][] = [];
    // 617 has no common factor with 991, so its multiples visit every frame.
    for (let index: number = 0; index < 991; ++index)
      addInspectorInterval(
        intervals,
        10 + ((index * 617) % 991),
        10 + ((index * 617) % 991),
        1,
      );
    assert.deepEqual(intervals, [[10, 1000]]);
  });

  test("holds exactly the frames a plain set holds after random insertions", (): void => {
    const next: () => number = sequence(50_000);
    const intervals: [number, number][] = [];
    const frames: Set<number> = new Set();
    for (let count: number = 0; count < 20_000; ++count) {
      const frame: number = next();
      assert.equal(
        addInspectorInterval(intervals, frame, frame, 1) === "known",
        frames.has(frame),
      );
      frames.add(frame);
    }
    const held: number[] = intervals.flatMap(
      ([first, last]: [number, number]): number[] =>
        Array.from(
          { length: last - first + 1 },
          (_: unknown, index: number): number => first + index,
        ),
    );
    assert.deepEqual(
      held,
      [...frames].sort((a: number, b: number): number => a - b),
    );
    for (let index: number = 1; index < intervals.length; ++index)
      assert.ok(intervals[index]![0] - intervals[index - 1]![1] > 1);
  });
});

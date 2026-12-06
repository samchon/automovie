import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryChartDistanceHeap } from "./createRecoveryChartDistanceHeap";

describe("createRecoveryChartDistanceHeap", (): void => {
  test("prioritizes shortest chart distance, source key and left-child ties", (): void => {
    const keys: string[] = ["z", "a", "a", "b", "root"];
    const queue = createRecoveryChartDistanceHeap(keys);
    const other = createRecoveryChartDistanceHeap(keys);
    queue.push(4, 0);
    queue.push(1, 1);
    queue.push(2, 1);
    queue.push(0, 1);
    other.push(3, 0.25);
    assert.equal(queue.size(), 4);
    assert.deepStrictEqual(
      Array.from({ length: 4 }, (): ReturnType<typeof queue.pop> => queue.pop()),
      [
        { vertex: 4, distance: 0 },
        { vertex: 1, distance: 1 },
        { vertex: 2, distance: 1 },
        { vertex: 0, distance: 1 },
      ],
    );
    assert.equal(queue.size(), 0);
    assert.deepStrictEqual(other.pop(), { vertex: 3, distance: 0.25 });
    queue.push(0, 2);
    assert.deepStrictEqual(queue.pop(), { vertex: 0, distance: 2 });
  });

  test("bounds physical-key reads while ordering equal-distance chart vertices", (): void => {
    const count: number = 256;
    const keys: string[] = new Array<string>(count);
    let reads: number = 0;
    for (let slot: number = 0; slot < count; slot++) {
      const key: string = String(slot).padStart(3, "0");
      Object.defineProperty(keys, slot, {
        get(): string {
          reads++;
          return key;
        },
      });
    }

    const queue = createRecoveryChartDistanceHeap(keys);
    for (let slot: number = count - 1; slot >= 0; slot--) queue.push(slot, 3);
    assert.equal(queue.size(), count);
    for (let slot: number = 0; slot < count; slot++)
      assert.deepEqual(queue.pop(), { vertex: slot, distance: 3 });
    assert.equal(queue.size(), 0);

    // A push compares one parent per level, and a pop compares at most two
    // candidates per level. Equal distances expose two key reads per comparison.
    const maximumReads: number = 6 * count * Math.ceil(Math.log2(count));
    assert.ok(reads <= maximumReads, `equal-distance ordering read ${reads} keys; expected at most ${maximumReads}`);
  });
});

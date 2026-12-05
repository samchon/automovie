import { assert, test } from "../../../../../test/src/support/unit";
import { createRecoveryChartDistanceHeap } from "./createRecoveryChartDistanceHeap";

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

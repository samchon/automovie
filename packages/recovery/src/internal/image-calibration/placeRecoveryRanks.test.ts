import assert from "node:assert/strict";
import { test } from "vitest";

import { placeRecoveryRanks } from "./placeRecoveryRanks";

test("partitions only toward requested ranks with linear reads and writes", (): void => {
  for (const size of [1, 2, 3, 4, 5, 6, 127, 128, 256, 512, 1024]) {
    const middle: number = (size - 1) / 2;
    const tail: number = (size - 1) * 0.9;
    const ranks: number[] = [
      Math.floor(middle), Math.ceil(middle), Math.floor(tail), Math.ceil(tail),
    ].sort((a, b) => a - b);
    const ordered = Array.from({ length: size }, (_, i) => i);
    for (const values of [
      ordered.slice(), ordered.slice().reverse(), ordered.map(() => 1),
      ordered.map((i) => (43 * i) % size), ordered.map((i) => i % 3),
      ordered.map((i) => Math.min(i, size - i)),
    ]) {
      const sorted = values.slice().sort((a, b) => a - b);
      let reads = 0;
      let writes = 0;
      const observed = new Proxy(values, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) reads++;
          return Reflect.get(target, key, receiver);
        },
        set(target, key, value) {
          writes++;
          return Reflect.set(target, key, value);
        },
      });
      placeRecoveryRanks(observed, []);
      assert.equal(reads + writes, 0);
      placeRecoveryRanks(observed, ranks);
      for (const rank of ranks) assert.equal(values[rank], sorted[rank]);
      assert.deepEqual(values.slice().sort((a, b) => a - b), sorted);
      // Four ranks share the initial three scans and groups of five only
      // move entries within the input. Count both ends of each exchange.
      assert.ok(reads <= 80 * size, String(reads));
      assert.ok(writes <= 48 * size, String(writes));
    }
  }
});

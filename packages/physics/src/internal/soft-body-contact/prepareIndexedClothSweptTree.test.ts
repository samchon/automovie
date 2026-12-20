import assert from "node:assert/strict";
import { it } from "vitest";

import type { IndexedClothSweptQuery } from "./IndexedClothSweptQuery";
import { prepareIndexedClothSweptTree } from "./prepareIndexedClothSweptTree";

it("visits each touching slot in order for every suffix of a swept row", () => {
  // Unit-spaced points advance from i to i + 1 along a single axis.
  // The query moves from 3.25 to 8.75, touching both end slots at gap 0.25.
  for (const count of [0, 1, 7, 8, 9, 16, 17, 33])
    for (const axis of [0, 1, 2]) {
      const row: number[][] = Array.from(
        { length: count },
        (_: unknown, i: number): number[] => [i],
      );
      const position: Float64Array = new Float64Array(3 * (count + 1));
      const predicted: Float64Array = position.slice();
      for (let i: number = 0; i < count; ++i) {
        position[3 * i + axis] = i;
        predicted[3 * i + axis] = i + 1;
      }
      position[3 * count + axis] = 3.25;
      const query: IndexedClothSweptQuery = prepareIndexedClothSweptTree(
        row,
        0.25,
      )()({ position, predicted, inverseMass: new Float64Array(count + 1) });
      // A pass can correct both endpoints after the tree snapshot. Only
      // the query's new extent affects which slots it finds in this pass.
      for (let i: number = 0; i < count; ++i) predicted[3 * i + axis] = -100;
      for (const end of [8.75, 3.25]) {
        predicted[3 * count + axis] = end;
        for (let first: number = 0; first <= count; ++first) {
          const found: number[] = [];
          query([count], first, (slot: number): void => {
            found.push(slot);
          });
          assert.deepEqual(
            found,
            (end === 8.75 ? [2, 3, 4, 5, 6, 7, 8, 9] : [2, 3]).filter(
              (i: number): boolean => i >= first && i < count,
            ),
          );
        }
      }
    }
});

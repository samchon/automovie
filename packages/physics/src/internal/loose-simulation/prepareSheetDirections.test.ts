import { readEveryOrder } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseSheet } from "./ILooseSheet";
import { prepareSheetDirections } from "./prepareSheetDirections";

type Asked = readonly [sheet: ILooseSheet, branches: ILooseMeshOrder["branches"]];

/**
 * One triangle with its first corner at the origin and the others at
 * `(size, size)` and `(-size, size)`, and how often its slopes are read.
 */
function triangle(size: number): { readonly sheet: ILooseSheet; readonly count: () => number } {
  let reads: number = 0;
  const half: number = 1 / (2 * size);
  const sheet = {
    areas: Float64Array.of(size * size),
    mesh: { cells: Uint32Array.of(0, 1, 2) },
    get slopes(): Float64Array {
      ++reads;
      return Float64Array.of(0, -1 / size, half, half, -half, half);
    },
  } as unknown as ILooseSheet;
  return { sheet, count: () => reads };
}

/** From the first corner along both edges, and along the side across from it. */
const OUT: ILooseMeshOrder["branches"] = [{ cell: 0, parent: 0, point: 1 }, { cell: 0, parent: 0, point: 2 }];
const ACROSS: ILooseMeshOrder["branches"] = [{ cell: 0, parent: 1, point: 2 }];

test("one sheet and its paths are read once until either changes", (): void => {
  const [small, large] = [triangle(1), triangle(2)];
  const read = prepareSheetDirections();
  const first = read(small.sheet, OUT);
  for (let time: number = 0; time < 8; ++time) assert.equal(read(small.sheet, OUT), first);
  assert.deepEqual([small.count(), large.count()], [1, 0]);
  assert.deepEqual([...first.spans], [1, 1, Math.sqrt(2), -1, 1, Math.sqrt(2)]);
  assert.deepEqual([...read(large.sheet, OUT).spans], [2, 2, Math.sqrt(8), -2, 2, Math.sqrt(8)]);
  assert.deepEqual([small.count(), large.count()], [1, 1]);
  assert.deepEqual([...read(large.sheet, ACROSS).spans], [-4, 0, 4]);
  assert.deepEqual([small.count(), large.count()], [1, 2]);
});

test("the order in which sheets and paths are asked changes no direction", (): void => {
  const questions: readonly Asked[] = [1, 2, 0.3].flatMap((size) => {
    const { sheet } = triangle(size);
    return [OUT, ACROSS].map((branches): Asked => [sheet, branches]);
  });
  const { kept, fresh } = readEveryOrder(
    () => {
      const read = prepareSheetDirections();
      return ([sheet, branches]) => read(sheet, branches);
    },
    questions,
  );
  assert.deepEqual(kept, fresh);
});

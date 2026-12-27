import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrowth } from "./ILooseGrowth";
import type { ILooseMark } from "./ILooseMark";
import { traceMarks } from "./traceMarks";

test("a point born between two touches what both touched, and a part of a piece keeps what the whole had", (): void => {
  const one = { masses: [1, 1, 1], solids: [{}, {}] } as unknown as Pick<ILooseCase, "masses" | "solids">;
  const touch = (x: number, mark: number = 1): ILooseMark => ({ mark, anchor: [x, 0, 0], sunk: 0 });
  // Points 0 and 1 touch solid 0, point 2 overlaps solid 1, and the only piece slides over solid 1.
  const marks: Map<number, ILooseMark> = new Map([
    [0, touch(1)], [2, touch(3, 5)], [5, { mark: 0, anchor: [0, 0, 0], sunk: 0.004 }], [7, touch(2, 5)],
  ]);
  const growth: ILooseGrowth = {
    points: Uint32Array.of(0, 0, 0, 1, 1, 1, 2, 2, 2, 0, 1, 1, 1, 2, 2),
    weights: Float64Array.of(1, 0, 0, 1, 0, 0, 1, 0, 0, 0.25, 0.75, 0, 0.5, 0.5, 0),
    pieces: Uint32Array.of(0, 0),
  };
  const found = [...traceMarks(one, { marks }, growth).marks].sort(([a], [b]) => a - b);
  assert.deepEqual(found, [
    [0, touch(1)], [2, touch(3, 5)], [5, { mark: 0, anchor: [0, 0, 0], sunk: 0.004 }],
    [6, touch(2.5)], [9, { mark: 0, anchor: [0, 0, 0], sunk: 0.002 }],
    [11, touch(2, 5)], [13, touch(2, 5)],
  ]);
});

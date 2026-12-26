import assert from "node:assert/strict";
import { test } from "vitest";

import { FINGERS } from "./FINGERS";
import type { IFingers } from "./IFingers";

test("no finger of a shape turns across the one that lies beside it", (): void => {
  const crossed: string[] = [];
  for (const [shape, { Index = OPEN, Middle = OPEN, Ring = OPEN, Little = OPEN }] of Object.entries<IFingers>(FINGERS)) {
    // Turned toward the thumb, from which the spread of the ring and the little finger leads away.
    const four = [
      { name: "Index", bend: Index[0], turn: Index[3] ?? 0 }, { name: "Middle", bend: Middle[0], turn: Middle[3] ?? 0 },
      { name: "Ring", bend: Ring[0], turn: -(Ring[3] ?? 0) }, { name: "Little", bend: Little[0], turn: -(Little[3] ?? 0) },
    ];
    // A finger that is folded lies below a straight one and not beside it.
    for (const [index, one] of four.slice(0, 3).entries()) {
      const next = four[index + 1]!;
      if (Math.abs(one.bend - next.bend) < 30 && next.turn > one.turn) crossed.push(`${shape}: ${one.name} and ${next.name}`);
    }
  }
  assert.deepEqual(crossed, []);
});

const OPEN: IFingers.IDigit = [0, 0, 0];

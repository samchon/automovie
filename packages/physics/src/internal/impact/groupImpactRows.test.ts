import assert from "node:assert/strict";
import { test } from "vitest";

import type { IImpactShare } from "./IImpactShare";
import { composeImpactSystem } from "./composeImpactSystem";
import { groupImpactRows } from "./groupImpactRows";
import { projectJoins } from "./projectJoins";

test("ten separate impacts need ten three-row systems even on the same fixed floor", (): void => {
  const side = (body: number, moves: boolean, answers: boolean): IImpactShare => ({
    body, read: moves ? Float64Array.of(1) : new Float64Array(), moved: answers ? Float64Array.of(1) : null, speed: 0,
  });
  const rows = Array.from({ length: 30 }, (_, row) => [side(10, false, false), side(Math.floor(row / 3), true, true)]);
  const groups = groupImpactRows(11, 10, rows);
  const sizes = groups.map(([, indices]) => {
    const whole = composeImpactSystem(indices.map((row) => rows[row]!));
    const { system } = projectJoins(whole, indices.length, new Float64Array());
    return [whole.inverse.length, system.inverse.length];
  });
  assert.deepEqual(sizes, Array.from({ length: 10 }, () => [9, 9]));
  // A one-sided hold still reads the speed given by a push on the other body.
  const joined = groupImpactRows(11, 10, [...rows, [side(1, true, true), side(0, true, false)]]);
  assert.equal(joined.length, 9);
  assert.deepEqual(joined[0]![1], [0, 1, 2, 3, 4, 5, 30]);
});

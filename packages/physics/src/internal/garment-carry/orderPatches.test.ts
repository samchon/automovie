import assert from "node:assert/strict";
import { test } from "vitest";

import { orderPatches } from "./orderPatches";

/** Patches round a sleeve, each beside those that touch it, numbered without any order. */
function sleeve(around: number, along: number): Set<number>[] {
  const count: number = around * along;
  // A step without a common divisor visits every number once.
  const number = (column: number, row: number): number => (7 * (row * around + (column + around) % around)) % count;
  const beside: Set<number>[] = Array.from({ length: count }, () => new Set());
  for (let row: number = 0; row < along; ++row)
    for (let column: number = 0; column < around; ++column)
      for (const [c, r] of [[1, 0], [0, 1], [1, 1], [-1, 1]] as const) {
        if (row + r === along) continue;
        const [a, b] = [number(column, row), number(column + c, row + r)];
        beside[a]!.add(b);
        beside[b]!.add(a);
      }
  return beside;
}

/** Products of a factor whose rows begin at their first entry, against those of a full one. */
function share(beside: readonly ReadonlySet<number>[], seats: ArrayLike<number>): number {
  const firsts: number[] = Array.from(seats, () => 0);
  for (const [patch, others] of beside.entries()) firsts[seats[patch]!] = Math.min(seats[patch]!, ...[...others].map((other) => seats[other]!));
  let [narrow, full]: [number, number] = [0, 0];
  for (const [i, first] of firsts.entries())
    for (let j: number = 0; j <= i; ++j) {
      full += j;
      if (j >= first) narrow += Math.max(0, j - Math.max(first, firsts[j]!));
    }
  return narrow / full;
}

test("patches of a sleeve are numbered along it, so that its factor needs few products", (): void => {
  const beside = sleeve(20, 10);
  const seats: Uint32Array = orderPatches(beside);
  assert.deepEqual([...seats].sort((a, b) => a - b), beside.map((_, i) => i));
  // Two rings of 20 stand between the ends of a couple at most, or about 60 of 200 where the levels run askew. The
  // products grow by the square of that width.
  assert.ok(share(beside, seats) < 0.25, `${share(beside, seats)}`);
  assert.ok(share(beside, beside.map((_, i) => i)) > 0.5);
});

test("patches that do not hang together follow each other apart", (): void => {
  const beside: Set<number>[] = [new Set([2]), new Set([3]), new Set([0]), new Set([1]), new Set()];
  const seats: Uint32Array = orderPatches(beside);
  assert.deepEqual([...seats].sort((a, b) => a - b), [0, 1, 2, 3, 4]);
  assert.equal(Math.abs(seats[0]! - seats[2]!), 1);
  assert.equal(Math.abs(seats[1]! - seats[3]!), 1);
});

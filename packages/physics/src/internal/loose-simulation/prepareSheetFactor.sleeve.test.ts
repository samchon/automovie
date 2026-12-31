import assert from "node:assert/strict";
import { test } from "vitest";

import { labelPieces } from "./labelPieces";
import { orderSheet } from "./orderSheet";
import { prepareSheetFactor } from "./prepareSheetFactor";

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

test("a sleeve with scrambled numbering takes few products to factor", (): void => {
  const beside = sleeve(20, 10);
  const count = beside.length;
  const rows = new Int32Array(count + 1);
  const columns: number[] = [];
  const blocks: number[] = [];
  for (const [i, others] of beside.entries()) {
    for (const j of [...others, i].sort((a, b) => a - b)) {
      columns.push(3 * j);
      const value = i === j ? 1 + others.size : -1;
      blocks.push(value, 0, 0, 0, value, 0, 0, 0, value);
    }
    rows[i + 1] = columns.length;
  }
  const cells = Int32Array.from(columns);
  const seats = orderSheet(rows, cells);
  assert.deepEqual([...seats].sort((a, b) => a - b), beside.map((_, i) => i));
  const factor = prepareSheetFactor(rows, cells);
  const products = factor.lay(Float64Array.from(blocks), { count: 0, nodes: new Int32Array(0), blocks: new Float64Array(0) });
  // A full row i needs 0 + 1 + ... + i products.
  const full = (count - 1) * count * (count + 1) / 6;
  assert.ok(products > 0 && products / full < 0.25, String(products / full));
  assert.ok(share(beside, beside.map((_, i) => i)) > 0.5);
  const ways = new Float64Array(3 * count).fill(1);
  factor.solve(ways);
  for (const value of ways) assert.ok(Math.abs(value - 1) < 1e-12);
});

test("separate pieces keep each pair together and the isolated point apart", (): void => {
  const roots = labelPieces(Uint32Array.of(0, 2, 1, 3), 2, 5);
  assert.deepEqual(roots, [0, 1, 0, 1, 4]);
  const order = roots.map((_, i) => i).sort((a, b) => roots[a]! - roots[b]!);
  const seats = roots.map((_, i) => order.indexOf(i));
  assert.deepEqual([...seats].sort((a, b) => a - b), [0, 1, 2, 3, 4]);
  assert.equal(Math.abs(seats[0]! - seats[2]!), 1);
  assert.equal(Math.abs(seats[1]! - seats[3]!), 1);
});

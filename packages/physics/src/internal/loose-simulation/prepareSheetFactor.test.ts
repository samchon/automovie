import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISheetFactor } from "./ISheetFactor";
import { prepareSheetFactor } from "./prepareSheetFactor";

/** Springs between the places of a grid, each stiffer along its own way, and one more pair that ties two far corners. */
function tieGrid(wide: number, holds: number) {
  const count: number = wide * wide;
  const pairs: (readonly [number, number])[] = [];
  for (let node: number = 0; node < count; ++node) {
    if (node % wide < wide - 1) pairs.push([node, node + 1]);
    if (node + wide < count) pairs.push([node, node + wide]);
  }
  const beside: number[][] = Array.from({ length: count }, (_, node) => [node]);
  for (const [a, b] of pairs) {
    beside[a]!.push(b);
    beside[b]!.push(a);
  }
  for (const own of beside) own.sort((a, b) => a - b);
  const rows: Int32Array = new Int32Array(count + 1);
  for (let node: number = 0; node < count; ++node) rows[node + 1] = rows[node]! + beside[node]!.length;
  const columns: Int32Array = Int32Array.from(beside.flat(), (other) => 3 * other);
  const blocks: Float64Array = new Float64Array(9 * columns.length);
  const put = (a: number, b: number, block: readonly number[], by: number): void => {
    const at: number = 9 * (rows[a]! + beside[a]!.indexOf(b));
    for (let k: number = 0; k < 9; ++k) blocks[at + k]! += by * block[k]!;
  };
  for (let node: number = 0; node < count; ++node) put(node, node, [1, 0, 0, 0, 1, 0, 0, 0, 1], holds);
  for (const [k, [a, b]] of pairs.entries()) {
    const way: readonly number[] = [1, (k % 5) / 4 - 0.5, (k % 3) / 2 - 0.5];
    const block: readonly number[] = way.flatMap((u, i) => way.map((v, j) => 100 * u * v + (i === j ? 1 : 0)));
    put(a, a, block, 1);
    put(b, b, block, 1);
    put(a, b, block, -1);
    put(b, a, block, -1);
  }
  const ties: ISheetFactor.ITies = {
    count: 2, nodes: Int32Array.of(count - 1, 0, 0, count - 1, 7, 7),
    // The same pair twice, once from each side. What lies behind the count is not read.
    blocks: Float64Array.of(1, 2, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 3, 0, 1, ...new Array<number>(9).fill(1e9)),
  };
  return { count, rows, columns, blocks, ties };
}

test("the ways of all places ask for just the newtons that they were read from", (): void => {
  const { count, rows, columns, blocks, ties } = tieGrid(6, 10);
  const factor: ISheetFactor = prepareSheetFactor(rows, columns);
  const wants: Float64Array = Float64Array.from({ length: 3 * count }, (_, k) => ((7 * k) % 11) - 5);
  // The first equations are solved once more after others without the pair.
  for (const hold of [1, 3, 1]) {
    factor.lay(blocks.map((value) => hold * value), { ...ties, count: hold === 3 ? 0 : 2 });
    const ways: Float64Array = wants.slice();
    factor.solve(ways);
    checkForces(rows, columns, blocks, { ...ties, count: hold === 3 ? 0 : 2 }, ways, wants, hold);
  }
});

test("changing stiffness keeps the elimination order until the ordered ends of a tie change", (): void => {
  const { count, rows, columns, blocks, ties } = tieGrid(6, 10);
  let visits: number = 0;
  const factor = prepareSheetFactor(new Proxy(rows, {
    get(target, key) {
      if (key === "0") ++visits;
      return Reflect.get(target, key);
    },
  }), columns);
  for (const [trial, end] of [0, 0, 3, 3, 0].entries()) {
    ties.nodes[1] = end;
    ties.blocks[0] = trial + 1;
    const stiffness = blocks.map((value) => value * (trial + 1));
    const fresh = prepareSheetFactor(rows, columns);
    const expected = Float64Array.from({ length: 3 * count }, (_, k) => (k % 7) - 3);
    const wants = expected.slice();
    const actual = expected.slice();
    visits = 0;
    assert.equal(factor.lay(stiffness, ties), fresh.lay(stiffness, ties));
    assert.equal(factor.solve(actual), fresh.solve(expected));
    assert.deepEqual(actual, expected);
    checkForces(rows, columns, stiffness, ties, actual, wants, 1);
    // One numeric visit on every call, one symbolic visit only when the endpoints change.
    assert.equal(visits, trial % 2 === 0 ? 2 : 1);
  }
});

test("a local stiffness edit and its undo leave earlier elimination rows untouched", (): void => {
  for (const count of [8, 16]) {
    const rows = new Int32Array(count + 1);
    const columns: number[] = [];
    const entries: number[] = [];
    for (let i: number = 0; i < count; ++i) {
      for (let j: number = Math.max(i - 1, 0); j <= Math.min(i + 1, count - 1); ++j) {
        columns.push(3 * j);
        const value: number = i === j ? 4 : -1;
        entries.push(value, 0, 0, 0, value, 0, 0, 0, value);
      }
      rows[i + 1] = columns.length;
    }
    const cells = Int32Array.from(columns);
    const order = Int32Array.from({ length: count }, (_, i) => i);
    const factor = prepareSheetFactor(rows, cells, order);
    const ties: ISheetFactor.ITies = { count: 0, nodes: Int32Array.of(0, count - 1), blocks: new Float64Array(9) };
    const blocks = Float64Array.from(entries);
    const dirty = new Uint8Array(count);
    const wants = Float64Array.from({ length: 3 * count }, (_, i) => i % 7 - 3);
    const full: number = factor.lay(blocks, ties);
    assert.ok(full > 2);
    for (const value of [5, 4]) {
      blocks[9 * (rows[count - 2]! + 1)] = value;
      dirty[count - 2] = 1;
      // A chain in natural order depends only on its predecessor.
      const products: number = factor.lay(blocks, ties, dirty);
      assert.ok(products <= 2, String(products));
      const actual = wants.slice();
      factor.solve(actual);
      const fresh = prepareSheetFactor(rows, cells, order);
      assert.equal(fresh.lay(blocks, ties), full);
      const expected = wants.slice();
      fresh.solve(expected);
      assert.deepEqual(actual, expected);
      checkForces(rows, cells, blocks, ties, actual, wants, 1);
      dirty.fill(0);
      assert.equal(factor.lay(blocks, ties, dirty), 0);
    }
    // A new tie changes the elimination paths even with an empty node mask.
    ties.count = 1;
    ties.blocks[0] = -1;
    factor.lay(blocks, ties, dirty);
    const actual = wants.slice();
    factor.solve(actual);
    checkForces(rows, cells, blocks, ties, actual, wants, 1);
  }
});

test("a sheet that hardly anything holds still goes as far as a whole as its hold tells", (): void => {
  const { count, rows, columns, blocks } = tieGrid(6, 1e-6);
  const factor: ISheetFactor = prepareSheetFactor(rows, columns);
  factor.lay(blocks, { count: 0, nodes: new Int32Array(0), blocks: new Float64Array(0) });
  const ways: Float64Array = Float64Array.from({ length: 3 * count }, (_, k) => k % 3 === 1 ? 1e-6 : 0);
  factor.solve(ways);
  for (let k: number = 0; k < ways.length; ++k) assert.ok(Math.abs(ways[k]! - (k % 3 === 1 ? 1 : 0)) < 1e-6);
});

test("#8358: upper-triangular symmetric factor matches full CSR lay/solve costs and solution on N=4 and 2N=8 grids", (): void => {
  for (const wide of [4, 8]) {
    const { count, rows, columns, blocks, ties } = tieGrid(wide, 10);
    // Extract strict upper-triangular CSR (node <= other) from full symmetric CSR.
    const upperRows: Int32Array = new Int32Array(count + 1);
    const upperColsList: number[] = [];
    const upperBlocksList: number[] = [];
    for (let node: number = 0; node < count; ++node) {
      for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot) {
        const col: number = columns[slot]!;
        if (col < 3 * node) continue;
        upperColsList.push(col);
        for (let k: number = 0; k < 9; ++k) upperBlocksList.push(blocks[9 * slot + k]!);
      }
      upperRows[node + 1] = upperColsList.length;
    }
    const upperCols: Int32Array = Int32Array.from(upperColsList);
    const upperBlocks: Float64Array = Float64Array.from(upperBlocksList);
    // Upper triangle has strictly fewer entries: count + E vs count + 2E.
    assert.equal(2 * upperCols.length - count, columns.length);

    const fullFactor: ISheetFactor = prepareSheetFactor(rows, columns);
    const upperFactor: ISheetFactor = prepareSheetFactor(upperRows, upperCols, undefined, true);
    const wants: Float64Array = Float64Array.from({ length: 3 * count }, (_, k) => ((7 * k) % 11) - 5);
    for (const activeTies of [ties, { ...ties, count: 0 }]) {
      const fullLay: number = fullFactor.lay(blocks, activeTies);
      const upperLay: number = upperFactor.lay(upperBlocks, activeTies);
      assert.equal(upperLay, fullLay);
      const fullWays: Float64Array = wants.slice();
      const upperWays: Float64Array = wants.slice();
      assert.equal(upperFactor.solve(upperWays), fullFactor.solve(fullWays));
      for (let k: number = 0; k < fullWays.length; ++k)
        assert.ok(Math.abs(upperWays[k]! - fullWays[k]!) < 1e-12, `wide=${wide} k=${k}: ${upperWays[k]} vs ${fullWays[k]}`);
      checkForces(rows, columns, blocks, activeTies, upperWays, wants, 1);
    }
  }
});

/** Multiply the unfactored rows and both directions of each tie by the solved motion. */
function checkForces(
  rows: Int32Array, columns: Int32Array, blocks: Float64Array, ties: ISheetFactor.ITies,
  ways: Float64Array, wants: Float64Array, scale: number,
): void {
  const count: number = rows.length - 1;
  const asks: Float64Array = new Float64Array(3 * count);
  const add = (a: number, b: number, values: Float64Array, at: number, turned: boolean): void => {
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j) asks[3 * a + i]! += values[at + (turned ? 3 * j + i : 3 * i + j)]! * ways[3 * b + j]!;
  };
  for (let node: number = 0; node < count; ++node)
    for (let slot: number = rows[node]!; slot < rows[node + 1]!; ++slot) add(node, columns[slot]! / 3, blocks, 9 * slot, false);
  if (scale !== 1) asks.forEach((value, k) => asks[k] = scale * value);
  for (let tie: number = 0; tie < ties.count; ++tie) {
    const [a, b]: [number, number] = [ties.nodes[2 * tie]!, ties.nodes[2 * tie + 1]!];
    add(a, b, ties.blocks, 9 * tie, false);
    add(b, a, ties.blocks, 9 * tie, true);
  }
  for (let k: number = 0; k < asks.length; ++k) assert.ok(Math.abs(asks[k]! - wants[k]!) < 1e-10, `${scale}, ${k}: ${asks[k]! - wants[k]!}`);
}

import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseCord } from "./ILooseCord";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseWeave } from "./ILooseWeave";
import { countsFoot } from "./countsFoot";
import { findCross } from "./findCross";
import { prepareChains } from "./prepareChains";
import { readFoot } from "./readFoot";
import { recallLap } from "./recallLap";

const NEAR: number = 0.02;
const rule = { kind: "meets" } as ILooseRule;

/** Some chains of points as one cord, with pieces of one length. */
function prepare(chains: readonly (readonly number[])[], length: number, count: number) {
  const pieces: Uint32Array = Uint32Array.from(chains.flatMap((chain) => chain.slice(1).flatMap((point, k) => [chain[k], point])));
  const one = { masses: new Float64Array(count).fill(1), pieces, lengths: new Float64Array(pieces.length / 2).fill(length), owners: new Array<number>(count).fill(0), cords: [{} as ILooseCord] };
  const weave: ILooseWeave = { chains: prepareChains(one), crosses: new Map([[0, { first: 0, second: 0, near: NEAR, rule }]]) };
  return { one, weave };
}

test("pieces meet when they are far along their chain, over both ways of a ring", (): void => {
  const open = prepare([[0, 1, 2, 3, 4, 5, 6, 7, 8]], 0.02, 9);
  // Between them lies as much cord as a half turn of both widths needs: 31 millimetres.
  assert.equal(findCross(open.one, open.weave, 0, 2), null);
  assert.ok(findCross(open.one, open.weave, 3, 0));
  assert.ok(findCross(open.one, open.weave, 0, 7));
  const ring = prepare([[0, 1, 2, 3, 4, 5, 6, 7, 0]], 0.02, 8);
  assert.equal(findCross(ring.one, ring.weave, 0, 7), null);
  assert.equal(findCross(ring.one, ring.weave, 7, 1), null);
  assert.ok(findCross(ring.one, ring.weave, 1, 5));
  // Cut in the middle, both ends beside the cut are two chains.
  const cut = prepare([[0, 1, 2], [3, 4, 5]], 0.02, 6);
  assert.deepEqual([...cut.weave.chains.chains], [0, 0, 1, 1]);
  assert.deepEqual([...cut.weave.chains.behinds], [1, -1, 3, -1]);
  assert.ok(findCross(cut.one, cut.weave, 1, 2));
});

test("a point at the joint of two pieces counts on one of them", (): void => {
  const { one, weave } = prepare([[0, 1, 2], [3, 4]], 1, 5);
  function counts(point: readonly [number, number, number]): readonly boolean[] {
    const places: Float64Array = Float64Array.of(-1, 0, 0, 0, 0, 0, 1, 0, 0, ...point, 5, 5, 5);
    return [0, 1].map((piece) => countsFoot(one, weave, 3, piece, readFoot(one, 3, piece, places).feet[1], places));
  }
  assert.deepEqual(counts([0, 0.01, 0]), [true, false]);
  assert.deepEqual(counts([0.3, 0.01, 0]).slice(1), [true]);
  assert.deepEqual(counts([0.3, 0.01, 0])[0], false);
  assert.deepEqual(counts([-1.1, 0.01, 0])[0], true);
});

test("the nearest places of two crossing pieces move with all four points", (): void => {
  const { one } = prepare([[0, 1], [2, 3]], 1, 4);
  const places: Float64Array = Float64Array.of(-1, 1, 0, 3, 1, 0, 0, 0, -1, 0, 0, 1);
  const { feet, points, shares, length, up } = readFoot(one, 4, 1, places);
  assert.deepEqual([feet, points, shares, length, up], [[0.25, 0.5], [0, 1, 2, 3], [0.75, 0.25, -0.5, -0.5], 1, [0, 1, 0]]);
  assert.equal(shares.reduce((sum, share) => sum + share, 0), 0);
  // Where both middles cut each other they part across both.
  const { up: across } = readFoot(one, 4, 1, places.map((value, k) => (k === 1 || k === 4 ? 0 : value)));
  assert.deepEqual(across.map(Math.abs), [0, 1, 0]);
});

test("what is kept of a touch is found on the piece beside it", (): void => {
  const { weave } = prepare([[0, 1, 2, 3], [4, 5, 6]], 1, 7);
  const lap = { a: 5, b: 0, mark: 5, anchor: [1, 2, 3], feet: [0, 0.9], sunk: 0 } as const;
  const { last, gone } = recallLap([lap, { ...lap, a: 7 + 0, b: 4, mark: 2 }], weave.chains, 7);
  assert.equal(last(5, 0), lap);
  assert.equal(last(5, 1), lap);
  assert.equal(last(5, 2), null);
  assert.ok(gone(7 + 1, 4) && gone(7 + 3, 1) && gone(6, 0));
  assert.ok(!gone(7 + 2, 4));
});

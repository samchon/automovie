import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearance } from "../../services/AutoMoviePhysicsClearance";
import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import type { IClearancePair } from "./IClearancePair";
import { createClearanceWorkspace } from "./createClearanceWorkspace";
import { prepareClearancePart } from "./prepareClearancePart";
import { readClearanceEnd } from "./readClearanceEnd";
import { readLinkDistance } from "./readLinkDistance";

const transform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const sphere = (radius: number): IAutoMovieRigSolid => ({
  id: "ball", material: "steel", kind: "sphere", radius, transform,
});

function endpoints(left: IAutoMovieRigSolid, right: IAutoMovieRigSolid) {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [left, right].map((solid) => ({ parent: -1, line: null, solids: [solid] })),
  });
  assert.ok(prepared.success);
  const bodies = prepared.value;
  const parts = [0, 1].map((link) => ({ ...prepareClearancePart(bodies, link, 1e-8), spins: false }));
  const work = createClearanceWorkspace(parts.flatMap(({ solids }) => solids));
  const separation = work.separation;
  let visits = 0;
  Object.defineProperty(work, "separation", {
    get() { ++visits; return separation; },
  });
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 1);
  return (index: number) => {
    const a = parts[index]!, b = parts[1 - index]!;
    const pair: IClearancePair = {
      number: 0, type: "apart", read: null, a, b, gap: 1, common: -1,
      balls: Float64Array.of(...a.ball, ...b.ball),
    };
    return {
      bodies, places, visits: () => visits,
      direct: () => {
        const hit = readLinkDistance("apart", a.solids, 7 * a.link, b.solids, 7 * b.link, places, 1, work);
        return [hit, work.best.near, work.best.far];
      },
      read: (slack: number, open = 0, counts = true, skip = false) =>
        readClearanceEnd(pair, { places, counts, at: Float64Array.of(0), loops: [] },
          0, slack, open, work, skip ? () => true : undefined),
    };
  };
}

test("a rejected face projection retains both endpoints without leaking them to a pruned pair", () => {
  const choose = endpoints(sphere(0.5), {
    kind: "box", id: "bar", material: "steel", transform, halfExtents: { x: 0.5, y: 4, z: 1 },
  });
  for (const a of [0, 1]) {
    const { read, places, bodies, visits, direct } = choose(a);
    const pairs: AutoMoviePhysicsClearanceProof.IPair[] = [{ type: "apart", a, b: 1 - a, gap: 1 }];
    const prepared = AutoMoviePhysicsClearance.prepare({ bodies, pairs });
    // The sphere and the box's long enclosing ball overlap. The actual
    // clearance at the flat face is 1 + shift, exactly on a 2^-54 grid.
    for (const shift of [2 ** -54, 0, Number.EPSILON, Number.EPSILON + 2 ** -54, 2 ** -54]) {
      places[0] = -shift;
      const before = visits();
      const end = read(1e-8);
      assert.equal(visits() - before, 1);
      const low = shift >= Number.EPSILON ? 1 + Number.EPSILON : 1;
      const high = shift === low - 1 ? low : low + Number.EPSILON;
      assert.deepEqual([end.near, end.far, end.breach], [low - 1, high - 1, null]);
      const row = AutoMoviePhysicsClearanceReading.read({ bodies, places, near: 0, pairs });
      assert.ok(row.success);
      assert.deepEqual([row.value[0]!.distance, row.value[0]!.near, row.value[0]!.far, row.value[0]!.exact],
        [low, low, high, false]);
      assert.deepEqual(prepared(places, 0, [0]), row);
      assert.deepEqual(direct(), [false, low, high]);
      assert.equal(read(1e-8, 0, true, true).far, Infinity);
      places[0] = -16;
      assert.equal(read(1e-8).far, Infinity);
      assert.equal(visits() - before, 2);
      assert.deepEqual(direct(), [false, Infinity, Infinity]);
      assert.equal(visits() - before, 2);
      assert.equal(prepared(places, 0, [0]).value[0]!.far, Infinity);
    }
  }
});

test("ordered dynamic proofs resolve both ends once per link after an edit and undo", () => {
  const bar: IAutoMovieRigSolid = {
    kind: "box", id: "bar", material: "steel", transform, halfExtents: { x: 0.5, y: 4, z: 1 },
  };
  const { bodies, places } = endpoints(sphere(0.5), bar)(0);
  const prove = AutoMoviePhysicsClearanceProof.prepare()(bodies);
  const original = [bar];
  const wider = [{ ...bar, halfExtents: { x: 0.75, y: 4, z: 1 } }];
  places[0] = -Number.EPSILON;
  for (const solids of [original, wider, original]) {
    const calls: number[] = [];
    const asked: AutoMoviePhysicsClearanceProof.IAsked = {
      pairs: [0, 1].map((a) => ({ type: "apart", a, b: 1 - a, gap: 1 })),
      domain: [{ from: 0, to: 1 }],
      slack: 1e-8, resolution: Float64Array.of(0.01), until: "whole", most: 2,
      place: (_at, out) => { out.set(places); },
      vary: (_a, _b, out) => { out.fill(0); },
      shapes: {
        solids: (link, at) => {
          calls.push(2 * at[0]! + link);
          return link === 1 ? solids : null;
        },
        change: () => 0,
      },
    };
    const answer = prove(asked);
    assert.ok(answer.success);
    assert.deepEqual(calls.sort(), [0, 1, 2, 3]);
    for (const row of answer.value) {
      assert.equal(row.type, solids === original ? "clear" : "below");
      if (solids === original) assert.equal(row.least, 1 + Number.EPSILON);
    }
    assert.deepEqual(answer, AutoMoviePhysicsClearanceProof.prove({ bodies, ...asked }));
  }
});

test("an exact excess decides the sum of slack and loop opening before rounding", () => {
  const unit = 2 ** -56;
  const choose = endpoints(sphere(0.875), sphere(0.125 + 2 * unit));
  for (const a of [0, 1]) {
    const { read } = choose(a);
    for (const open of [unit, unit - 2 ** -109, unit + 2 ** -108, 0]) {
      const end = read(unit, open);
      assert.deepEqual([end.near, end.far], [-2 * unit, -2 * unit]);
      assert.equal(end.breach !== null, open < unit);
      if (end.breach) {
        assert.equal(end.breach.gapUpperBound, 1);
        assert.equal(end.breach.gapUpperBoundExclusive, true);
      }
      assert.equal(read(unit, open, false).breach, null);
    }
  }
});

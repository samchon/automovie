import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { LOOSE } from "./LOOSE";
import { createState } from "./createState";
import { packMesh } from "./packMesh";
import { prepareLoose } from "./prepareLoose";
import { severMatters } from "./severMatters";
import { unpackMesh } from "./unpackMesh";

describe("The change of a mesh", (): void => {
  /** A cord of three uneven pieces that flies and turns. */
  function begin(scale: number): { one: ILooseCase; state: ILooseState } {
    const rest: Float64Array = Float64Array.of(0, 0, 0, 0.2, 0, 0, 0.5, 0.1, 0, 0.9, 0, 0.1).map((value) => scale * value);
    const cord: IAutoMovieRigLooseCord = { type: "cord", id: "cord", closed: false, radius: 0.004 * scale, density: 0.1, stretch: 100, bend: 0.01, twist: 0, damping: 0, material: "hemp", rest, fixed: [] };
    const rig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "one", location: { file: "cord.ts", line: 1, column: 1 }, links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }], loose: [cord] },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    const one: ILooseCase = prepareLoose(createFindingReport(LOOSE), {
      bodies: [{ body: 0, loose: [0], shape: [], rig, pieces: null }], led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: 0, z: 0 },
      tolerance: { distance: 0.001 * scale, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, start: "settled", most: 1e9,
    });
    const speeds: Float64Array = Float64Array.of(1, 2, 3, -1, 0, 2, 0.5, 1, -2, 3, -1, 1).map((value) => scale * value);
    return { one, state: createState(one, { places: rest, speeds, rigids: new Float64Array(0), turns: new Float64Array(0) }, 0, one.rest) };
  }
  /** Mass, momentum and the place of the mass times it. */
  function sum({ masses }: ILooseCase, { places, speeds }: ILooseState): number[] {
    return [masses.reduce((all, mass) => all + mass, 0), ...[speeds, places].flatMap((values) => [0, 1, 2].map((axis) => masses.reduce((all, mass, point) => all + mass * values[3 * point + axis], 0)))];
  }

  test("a cord that parts inside a piece keeps its mass, its momentum and its centre", (): void => {
    for (const scale of [1, 100]) {
      const { one, state } = begin(scale);
      const place: readonly number[] = [0.32, 0.04, 0].map((value) => scale * value);
      const parted = severMatters(one, state, [[{ from: { cell: 1, place }, to: { cell: 1, place }, second: 0.5, statement: 4 }]], 0.5);
      assert.ok(parted);
      assert.deepEqual([parted.one.masses.length, parted.one.lengths.length, parted.one.cords[0].strands.length], [6, 4, 2]);
      const [before, after] = [sum(one, state), sum(parted.one, parted.state)];
      for (const [k, value] of before.entries()) assert.ok(Math.abs(after[k] - value) <= 1e-12 * scale * scale, `number ${k}: ${after[k]} instead of ${value}`);
      assert.deepEqual(parted.cuts.map(({ statement, second }) => [statement, second]), [[4, 0.5]]);
      for (const [axis, value] of place.entries()) assert.ok(Math.abs(parted.cuts[0].place[axis] - value) <= 1e-12 * scale);
      // Old points keep their numbers.
      assert.deepEqual([...parted.state.places.subarray(0, 12)], [...state.places]);
    }
  });

  test("a mesh comes back from a memory as it went in, and a memory that was cut short is none", (): void => {
    const { one, state } = begin(1);
    const place: readonly number[] = [0.32, 0.04, 0];
    const [matter] = severMatters(one, state, [[{ from: { cell: 1, place }, to: { cell: 1, place }, second: 0.5, statement: 4 }]], 0.5)!.one.matters;
    const packed: Float64Array = Float64Array.from([...packMesh(matter), 7, 8]);
    const read = unpackMesh(packed);
    assert.ok(read);
    assert.deepEqual(read.mesh, matter.mesh);
    assert.deepEqual([...read.memory], [7, 8]);
    assert.equal(unpackMesh(packed.subarray(0, 9)), null);
    assert.deepEqual(packMesh(one.matters[0]), [0]);
  });
});

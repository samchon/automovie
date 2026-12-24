import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord, IAutoMovieRigLooseMatter } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCase } from "./ILooseCase";
import { LOOSE } from "./LOOSE";
import { nearOf } from "./nearOf";
import { prepareLoose } from "./prepareLoose";
import { readYield } from "./readYield";

describe("What lies on a cord", (): void => {
  /** A cord of two pieces, 0.2 m and 0.3 m long. */
  function begin(change: Partial<IAutoMovieRigLooseCord>): ILooseCase {
    const cord: IAutoMovieRigLooseCord = {
      type: "cord", id: "cord", closed: false, radius: 0.004, density: 0.1, stretch: 100, bend: 0.01, twist: 0, damping: 0, material: "hemp",
      rest: Float64Array.of(0, 0, 0, 0.2, 0, 0, 0.5, 0, 0), fixed: [], ...change,
    };
    const rig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "one", location: { file: "cord.ts", line: 1, column: 1 }, links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }], loose: [cord] },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    return prepareLoose(createFindingReport(LOOSE), {
      bodies: [{ body: 0, loose: [0], shape: [], rig, pieces: null }], led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: 0, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, start: "settled", most: 1e9,
    });
  }
  const bead = (first: number, change: Partial<IAutoMovieRigLooseMatter.ICarried>): IAutoMovieRigLooseMatter.ICarried => ({
    part: "bead", points: [{ index: 1, weight: first }, { index: 2, weight: 1 - first }], ...change,
  });
  const near = (own: ArrayLike<number>, wanted: readonly number[]): void =>
    assert.ok(own.length === wanted.length && wanted.every((value, k) => nclose(own[k], value, ulps(1, 8, "double"))), `${Array.from(own)} instead of ${wanted}`);

  test("weighs at the points that carry it, and pushes back from there", (): void => {
    const bare: ILooseCase = begin({});
    near(bare.masses, [0.01, 0.025, 0.015]);
    const one: ILooseCase = begin({ carries: [bead(0.75, { mass: 0.4, reach: 0.02 })] });
    near(one.masses, [0.01, 0.325, 0.115]);
    near(one.loads, [0, 0.3, 0.1]);
    near(one.radii, [0.004, 0.02, 0.02]);
    // A bead inside of the cord changes nothing outside.
    near(begin({ carries: [bead(1, { reach: 0.001 })] }).radii, [0.004, 0.004, 0.004]);
    // The point with the bead meets another cord sooner, and the piece by its own radius.
    near([0, 1, 3].map((item) => nearOf(one, { near: 0.01 }, item)), [0.01, 0.026, 0.01]);
  });

  test("is moved by the stream on the cord alone, so a heavy point follows it less", (): void => {
    const [bare, one] = [begin({}), begin({ carries: [bead(1, { mass: 0.075 })] })];
    const [light, heavy] = [readYield(bare, 0), readYield(one, 0)];
    // The force on each point stays, and is shared by its whole mass.
    for (const kind of ["takes", "faces"] as const)
      near(heavy[kind].map((value, point) => value * one.masses[point]), Array.from(light[kind], (value, point) => value * bare.masses[point]));
  });

  test("a flat cord touches with half of its thickness and weighs as before", (): void => {
    const flat: IAutoMovieRigLooseCord.IFlat = { out: Float64Array.of(0, 1, 0, 0, 1, 0), bend: 1, thickness: 0.002 };
    const one: ILooseCase = begin({ flat });
    near(one.radii, [0.001, 0.001, 0.001]);
    assert.equal(one.cords[0].radius, 0.001);
    near(one.masses, [0.01, 0.025, 0.015]);
    // Without a stated thickness it is met as a round one of the same cross section.
    near(begin({ flat: { out: flat.out, bend: 1 } }).radii, [0.004, 0.004, 0.004]);
  });
});

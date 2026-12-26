import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCoupling } from "./ILooseCoupling";
import { createState } from "./createState";
import { eliminateBlocks } from "./eliminateBlocks";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";

describe("prepareSpan active coupling binding regression guard E", (): void => {
  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  function makeCordCase(pointCount: number) {
    const rest: Float64Array = new Float64Array(3 * pointCount);
    for (let i: number = 0; i < pointCount; ++i) rest[3 * i] = i * 0.1;
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "cord",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "hemp", friction: 0.4, restitution: 0 }],
        loose: [
          {
            type: "cord",
            id: "cord",
            closed: false,
            radius: 0.01,
            density: 0.1,
            stretch: null,
            bend: 0,
            twist: 0,
            damping: 0,
            material: "hemp",
            rest,
            fixed: [{ link: "root", points: Uint32Array.of(0) }],
          },
        ],
      },
      digest: "cord",
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
    };
    const one = prepareLoose(createFindingReport("guardE-span"), {
      bodies: [
        {
          body: 0,
          rig,
          loose: [0],
          shape: [],
          pieces: {
            body: 0,
            interval: { start: 0, end: 10 },
            holder: -1,
            place: curve("place", [0, 0, 0]),
            attitude: curve("attitude", [0, 0, 0, 1]),
            coordinates: [],
            still: new Float64Array(0),
          },
        },
      ],
      led: [],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: 0, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    return { one, span };
  }

  test("binds current symbolic ILooseSystem for identical/reordered couplings, rebuilds when active couplings change, and preserves numerical parity", (): void => {
    const { span } = makeCordCase(20);
    // Empty couplings returns base system.
    assert.equal(span.arrange([]), span.system);

    // Duplicate and reordered active coupling lists reuse the exact bound system without rebuilding.
    const cA: ILooseCoupling = { points: [1, 3], rigids: [] };
    const cB: ILooseCoupling = { points: [2, 4], rigids: [] };
    const sys1 = span.arrange([cA, cB]);
    const sys2 = span.arrange([cB, cA, cA]);
    assert.equal(sys1, sys2, "reordered/duplicate active couplings must reuse the bound ILooseSystem");

    // Switching active couplings rebuilds the bound system cleanly and solves identically when switched back.
    const cC: ILooseCoupling = { points: [1, 5], rigids: [] };
    const sysOther = span.arrange([cC]);
    assert.notEqual(sysOther, sys1);
    assert.equal(span.arrange([cC]), sysOther, "unchanged active couplings must stay bound");
    const rebuilt1 = span.arrange([cA, cB]);
    assert.notEqual(rebuilt1, sys1, "returning after a coupling change rebuilds the bound system");

    // Cold rebuild must solve identically to the original bound system.
    const solveDiag = (sys: typeof rebuilt1): Float64Array => {
      sys.values.fill(0);
      for (let node: number = 0; node < sys.elimination.sizes.length; ++node) {
        const sz: number = sys.elimination.sizes[node]!;
        const off: number = sys.elimination.diagOffsets![node]!;
        for (let k: number = 0; k < sz; ++k) sys.values[off + (sz + 1) * k] = 2 + (node % 5);
      }
      const rhs: Float64Array = Float64Array.from({ length: sys.elimination.unknowns }, (_, i) => (i + 1) * 0.5);
      assert.equal(eliminateBlocks(sys.elimination, sys.values, rhs, sys.scratch), true);
      return rhs;
    };
    const origSol = solveDiag(sys1);
    const coldSol = solveDiag(rebuilt1);
    assert.deepEqual(coldSol, origSol);
  });
});

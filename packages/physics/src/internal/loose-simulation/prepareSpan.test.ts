import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseCoupling } from "./ILooseCoupling";
import type { ILooseLayout } from "./ILooseLayout";
import { addBlock } from "./addBlock";
import { createState } from "./createState";
import { eliminateBlocks } from "./eliminateBlocks";
import { keepElimination } from "./keepElimination";
import { layStart } from "./layStart";
import { prepareLayers } from "./prepareLayers";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { prepareSystem } from "./prepareSystem";
import { withLooseWorkspace } from "./withLooseWorkspace";

test.each([8, 16])("Reuse loose rules depth walks and rest poses across one preparation with %i pressure levels", (count): void => {
  const rows = Array.from({ length: count }, (_, index) => ({
    depth: (index + 1) / 1024, force: 2 * (index + 1),
  }));
  let reads = 0;
  const watched = new Proxy(rows, {
    get(target, key, receiver) {
      if (key !== "map") return Reflect.get(target, key, receiver);
      return (write: (row: typeof rows[number]) => number[]) =>
        target.map((row) => new Proxy(write(row), {
          get(pair, field, owner) {
            if (field === "0" || field === "1") ++reads;
            return Reflect.get(pair, field, owner);
          },
        }));
    },
  });
  const layers = prepareLayers([
    { side: 0, pressed: { area: 1, greatest: count / 1024, rows: watched } },
    { side: 1, pressed: { area: 2, greatest: count / 1024, rows } },
  ]);
  for (const p of [count - 0.5, 0, count, count + 1, 2 * count]) {
    reads = 0;
    assert.deepEqual(layers.reach(p, false), [p / 2048, Math.min(p, count) / 1024]);
    assert.ok(reads <= 10, String(reads));
  }
});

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

  test.each([8, 16])("numeric storage for a span of %i points is lazy and shared across rounds", (count) => {
    let live = 0, reserved = 0, peak = 0;
    let layoutBytes = 0;
    const stopped = new Error("stop before the next allocation");
    const run = (stopAt: number) => withLooseWorkspace({
      debit() {},
      reserve(bytes) {
        if (live >= stopAt) throw stopped;
        live += bytes;
        reserved += bytes;
        peak = Math.max(peak, live);
        return () => { live -= bytes; };
      },
    }, (storage) => {
      assert.ok(storage);
      const { one } = makeCordCase(count);
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan({ ...one, storage }, 0, 1, state);
      const coupled = [{ points: [1, 3], rigids: [] }];
      assert.equal(live, 0);
      const system = span.arrange(coupled);
      const { numbers, unknowns, maxBlock, later, sizes, diagOffsets } = system.elimination;
      // One edge to the fixed end's pull, three per free segment and
      // one extra coupling. Each neighbour adds three indices plus one
      // destination per ordered pair in its Schur update.
      const keys = 2 + 3 * (count - 2);
      const indices = 2 * sizes.length + 1 + later.reduce(
        (total, row) => total + 3 * row.length + row.length ** 2, 0,
      );
      const symbolic = 8 * keys + 4 * indices;
      const pivot = 8 * sizes.length;
      const size = 3 * maxBlock + 2 * Math.sqrt(maxBlock);
      const expected = symbolic + 8 * (numbers + unknowns + 3 * count + size);
      assert.equal(live, symbolic, "the symbolic layout alone needs no mutable arrays");
      layoutBytes = symbolic;
      for (let round = 0; round < 3; ++round) {
        const { values, right, forces, scratch } = span.arrange(coupled);
        assert.equal(values.length, numbers);
        assert.equal(right.length, unknowns);
        assert.equal(forces.length, 3 * count);
        assert.equal(scratch?.length, size);
        values.fill(0);
        right.fill(1);
        for (const [node, width] of sizes.entries())
          for (let axis = 0; axis < width; ++axis)
            values[diagOffsets[node] + axis * (width + 1)] = 1;
        assert.ok(eliminateBlocks(system.elimination, values, right, scratch));
        assert.ok(right.every((value) => value === 1));
        assert.equal(live, expected);
        assert.equal(reserved, expected + pivot);
      }
      assert.equal(peak, expected);
      // Independent old cost with a fresh inverse buffer on every round.
      const cold = 8 * (numbers + unknowns + 3 * count + maxBlock + 3 * size);
      assert.ok(symbolic + pivot + cold > reserved);
      const again = prepareSpan({ ...one, storage }, 0, 1, state).arrange(coupled);
      assert.equal(again.elimination, system.elimination);
      assert.equal(reserved, expected + pivot);
      span.arrange([]);
      assert.equal(live, symbolic);
      const next = span.arrange(coupled);
      assert.equal(next.values.length, numbers);
      assert.equal(live, symbolic + 8 * numbers);
      span.release?.();
      assert.equal(live, symbolic);
    });
    run(Infinity);
    assert.equal(live, 0);
    for (const stopAt of [1, layoutBytes + 1]) {
      assert.throws(() => run(stopAt), (error) => error === stopped);
      assert.equal(live, 0);
    }
  });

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
    assert.equal(rebuilt1.elimination, sys1.elimination, "returning reuses immutable symbolic elimination");
    assert.notEqual(rebuilt1.values, sys1.values, "fresh numeric values buffer on transition");
    assert.notEqual(rebuilt1.right, sys1.right, "fresh numeric right buffer on transition");
    assert.notEqual(rebuilt1.scratch, sys1.scratch, "fresh numeric scratch buffer on transition");

    // Alternating AB -> C -> AB -> C reuses the two symbolic eliminations without recomputing them.
    const seenEliminations: Set<typeof sys1.elimination> = new Set([
      sys1.elimination,
      sysOther.elimination,
      rebuilt1.elimination,
      span.arrange([cC]).elimination,
      span.arrange([cB, cA]).elimination,
    ]);
    assert.equal(seenEliminations.size, 2, "alternating AB/C must build only 2 symbolic eliminations");

    // Poisoning the old workspace after a switch must not affect the rebuilt system's off-diagonal coupled solve.
    sys1.values.fill(1e9);
    sys1.right.fill(-1e9);
    sys1.scratch?.fill(1e9);
    const { one } = makeCordCase(20);
    const cold = prepareSystem(one, [], [cA, cB]);
    const solveCoupled = (sys: typeof rebuilt1): Float64Array => {
      sys.values.fill(0);
      for (let node: number = 0; node < sys.elimination.sizes.length; ++node) {
        const sz: number = sys.elimination.sizes[node]!;
        const off: number = sys.elimination.diagOffsets![node]!;
        for (let k: number = 0; k < sz; ++k) sys.values[off + (sz + 1) * k] = 4 + (node % 5);
      }
      // Couple points 1-3 (cA) and 2-4 (cB) with symmetric off-diagonal 3x3 blocks.
      const couplingBlock: readonly number[] = [0.25, 0.05, 0, 0.05, 0.25, 0, 0, 0, 0.25];
      addBlock(sys, sys.points[1]!, sys.points[3]!, couplingBlock, 1);
      addBlock(sys, sys.points[3]!, sys.points[1]!, couplingBlock, 1);
      addBlock(sys, sys.points[2]!, sys.points[4]!, couplingBlock, 1);
      addBlock(sys, sys.points[4]!, sys.points[2]!, couplingBlock, 1);
      const rhs: Float64Array = Float64Array.from({ length: sys.elimination.unknowns }, (_, i) => (i + 1) * 0.5);
      assert.equal(eliminateBlocks(sys.elimination, sys.values, rhs, sys.scratch), true);
      return rhs;
    };
    const rebuiltSol = solveCoupled(rebuilt1);
    const coldSol = solveCoupled(cold);
    assert.deepEqual(rebuiltSol, coldSol);
  });

  test("canonical coupling key scales near-linearly at N and 2N without O(C^2) pairwise coupling scans", (): void => {
    const { span } = makeCordCase(40);
    const runHitCount = (count: number): number => {
      let reads: number = 0;
      const couplings: ILooseCoupling[] = Array.from({ length: count }, (_, i) => {
        const pts: readonly number[] = [1 + (i % 18), 2 + ((i + 5) % 18)];
        return {
          get points(): readonly number[] {
            ++reads;
            return pts;
          },
          rigids: [],
        };
      });
      const first = span.arrange(couplings);
      reads = 0;
      const second = span.arrange(couplings);
      assert.equal(second, first);
      return reads;
    };
    const nReads: number = runHitCount(16);
    const twoNReads: number = runHitCount(32);
    // Each coupling's points getter is read once on hit (O(C) instead of O(C^2) = 1056).
    assert.equal(nReads, 16);
    assert.equal(twoNReads, 32);
  });

  test("evicted joint keys release their bytes while spans can retain elimination indices", () => {
    let live = 0, peak = 0;
    withLooseWorkspace({
      debit() {},
      reserve(bytes) {
        live += bytes;
        peak = Math.max(peak, live);
        return () => { live -= bytes; };
      },
    }, (storage) => {
      const layouts = new Map<string, ILooseLayout>();
      // Two diagonal slots, three row boundaries, three neighbour
      // indices and one Schur destination. Each key holds one edge.
      const indices = 9 * Int32Array.BYTES_PER_ELEMENT;
      const edge = Float64Array.BYTES_PER_ELEMENT;
      for (let k = 0; k <= 64; ++k) {
        keepElimination(layouts, String(k), [1, 1], [false, false], [[0, 1]], storage);
        assert.equal(live, (k + 1) * indices + Math.min(k + 1, 64) * edge);
        assert.equal(peak, live);
      }
      assert.equal(layouts.size, 64);
      assert.ok(!layouts.has("0"));
      const before = layouts.get("1")!.elimination;
      assert.equal(keepElimination(layouts, "1", [1, 1], [false, false], [[1, 0]], storage), before);
      assert.equal(live, peak);
      const changed = keepElimination(layouts, "1", [2, 1], [false, false], [[0, 1]], storage);
      assert.equal(changed.unknowns, 3);
      assert.equal(before.unknowns, 2);
      assert.equal(live, 66 * indices + 64 * edge);
      assert.equal(peak, live);
    });
    assert.equal(live, 0);
  });

  test("bounds symbolic layout retention to 64 LRU entries across sliding contacts while preserving cold parity and recent AB/C reuse", (): void => {
    const { one, span } = makeCordCase(80);
    const earliestCoupling: readonly ILooseCoupling[] = [{ points: [1, 2], rigids: [] }];
    const first = span.arrange(earliestCoupling);
    const firstElim = first.elimination;

    // 64 additional distinct sliding pairs [1, i] (total 65 > 64) must evict the earliest [1, 2] layout.
    for (let i: number = 3; i <= 66; ++i)
      span.arrange([{ points: [1, i], rigids: [] }]);

    // Revisiting evicted [1, 2] must rebuild a fresh symbolic elimination (fails if unbounded map retained it).
    const revisited = span.arrange(earliestCoupling);
    assert.notEqual(revisited.elimination, firstElim, "earliest layout must be evicted past 64 distinct keys");

    // Verify off-diagonal coupled solve matches an independent cold prepareSystem build.
    const cold = prepareSystem(one, [], earliestCoupling);
    const solvePair = (sys: typeof revisited): Float64Array => {
      sys.values.fill(0);
      for (let node: number = 0; node < sys.elimination.sizes.length; ++node) {
        const sz: number = sys.elimination.sizes[node]!;
        const off: number = sys.elimination.diagOffsets![node]!;
        for (let k: number = 0; k < sz; ++k) sys.values[off + (sz + 1) * k] = 5 + (node % 3);
      }
      const block: readonly number[] = [0.2, 0.04, 0, 0.04, 0.2, 0, 0, 0, 0.2];
      addBlock(sys, sys.points[1]!, sys.points[2]!, block, 1);
      addBlock(sys, sys.points[2]!, sys.points[1]!, block, 1);
      const rhs: Float64Array = Float64Array.from({ length: sys.elimination.unknowns }, (_, i) => (i + 1) * 0.25);
      assert.equal(eliminateBlocks(sys.elimination, sys.values, rhs, sys.scratch), true);
      return rhs;
    };
    assert.deepEqual(solvePair(revisited), solvePair(cold));

    // Recent AB / C alternation still reuses its 2 symbolic eliminations while binding fresh workspaces.
    const cA: ILooseCoupling = { points: [1, 70], rigids: [] };
    const cB: ILooseCoupling = { points: [2, 71], rigids: [] };
    const cC: ILooseCoupling = { points: [1, 72], rigids: [] };
    const ab1 = span.arrange([cA, cB]);
    const c1 = span.arrange([cC]);
    const ab2 = span.arrange([cB, cA]);
    const c2 = span.arrange([cC]);
    assert.equal(ab2.elimination, ab1.elimination);
    assert.equal(c2.elimination, c1.elimination);
    assert.notEqual(ab2.values, ab1.values);

    // Changing coupling structure or strength must strictly change the solved coupled output (#8193).
    const solPair12 = solvePair(revisited);
    const cAlt: ILooseCoupling = { points: [1, 3], rigids: [] };
    const sysAlt = span.arrange([cAlt]);
    sysAlt.values.fill(0);
    for (let node: number = 0; node < sysAlt.elimination.sizes.length; ++node) {
      const sz: number = sysAlt.elimination.sizes[node]!;
      const off: number = sysAlt.elimination.diagOffsets![node]!;
      for (let k: number = 0; k < sz; ++k) sysAlt.values[off + (sz + 1) * k] = 5 + (node % 3);
    }
    const block: readonly number[] = [0.2, 0.04, 0, 0.04, 0.2, 0, 0, 0, 0.2];
    addBlock(sysAlt, sysAlt.points[1]!, sysAlt.points[3]!, block, 1);
    addBlock(sysAlt, sysAlt.points[3]!, sysAlt.points[1]!, block, 1);
    const rhsAlt: Float64Array = Float64Array.from({ length: sysAlt.elimination.unknowns }, (_, i) => (i + 1) * 0.25);
    assert.equal(eliminateBlocks(sysAlt.elimination, sysAlt.values, rhsAlt, sysAlt.scratch), true);
    let maxDiff: number = 0;
    for (let i: number = 0; i < solPair12.length; ++i)
      maxDiff = Math.max(maxDiff, Math.abs(solPair12[i]! - rhsAlt[i]!));
    assert.ok(maxDiff > 1e-3, `changed coupling pair must change solved output, got maxDiff=${maxDiff}`);
  });
});

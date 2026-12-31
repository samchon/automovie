import type { IAutoMovieResolvedRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSweep } from "./ILooseSweep";
import type { IMissScratch } from "./IMissScratch";
import { createState } from "./createState";
import { createStrained } from "./createStrained";
import { findCellFault } from "./findCellFault";
import { layStart } from "./layStart";
import { missMeshes } from "./missMeshes";
import { orderMesh } from "./orderMesh";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { stepFrame } from "./stepFrame";
import { tellFaults } from "./tellFaults";

describe("missMeshes pure-shear, all-held, inverted-tet, and scratch reuse guards", (): void => {
  const emptyF64: Float64Array = new Float64Array(0);

  function unitRightSheet(shearStiffness: number | null, stretchStiffness: number | null, contraction: number | null = 0) {
    // Unit right triangle (0,0), (1,0), (0,1):
    // slopes for (0,0),(1,0),(0,1): du = [-1, 1, 0], dv = [-1, 0, 1] -> [du0, dv0, du1, dv1, du2, dv2] = [-1,-1, 1,0, 0,1].
    const slopes: Float64Array = Float64Array.of(-1, -1, 1, 0, 0, 1);
    const meshes: Pick<ILooseMeshes, "sheets" | "volumes"> = {
      sheets: [{
        matter: 0,
        wear: 0,
        fabrics: [{
          material: "",
          density: 0.2,
          bend: 0,
          contraction,
          stretch: stretchStiffness,
          across: stretchStiffness,
          shear: shearStiffness,
          retardation: 0,
          thickness: 0.001,
        }],
      } as unknown as ILooseMeshes["sheets"][number]],
      volumes: [],
    };
    const shape: ILooseMeshShape = {
      sheets: [{
        first: 0,
        count: 3,
        areas: Float64Array.of(0.5),
        slopes,
        threads: [],
        single: [[0], [0]],
        mesh: { cells: Uint32Array.of(0, 1, 2), parents: Uint32Array.of(0) } as unknown as ILooseMeshShape["sheets"][number]["mesh"],
        sheet: {
          type: "sheet",
          id: "s",
          triangles: Uint32Array.of(0, 1, 2),
          thickness: 0.001,
          density: 0.2,
          stretch: stretchStiffness ?? 1000,
          shear: shearStiffness ?? 500,
          bend: 0,
          material: "m",
          damping: 0,
          rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
          fixed: [],
        },
      } as unknown as ILooseMeshShape["sheets"][number]],
      volumes: [],
    };
    return { meshes, shape };
  }

  function makeSweep(places: Float64Array): ILooseSweep {
    return {
      length: 1 / 960,
      places,
      before: places.slice(),
      lightness: new Float64Array(places.length / 3),
      forces: new Float64Array(places.length),
      states: emptyF64,
      inerts: emptyF64,
      thrusts: emptyF64,
      moved: emptyF64,
    };
  }

  test("reports nonzero residual on pure shear with one held root and on all-held stretched inextensible face", (): void => {
    // 1. One held root (vertex 0) on unit right triangle under pure shear F = [(1,0,0), (0.6,0.8,0)]:
    // branches are along (1,0) and (0,1) where u*v === 0, yet shear = 0.6 with nonzero shear stiffness must report nonzero miss.
    const { meshes, shape } = unitRightSheet(500, 1000, null);
    const orderOneHeld: ILooseMeshOrder = orderMesh(
      { count: 3, mesh: shape.sheets[0]!.mesh },
      new Set([0]),
      [],
    );
    const shearedPlaces: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0.6, 0.8, 0);
    const missShear: number = missMeshes(
      meshes,
      shape,
      [orderOneHeld],
      makeSweep(shearedPlaces),
      new Float64Array(3),
      { strains: [{ cells: new Float64Array(3), threads: [] }], sizes: [] },
      true,
    );
    assert.ok(missShear > 0.25, `expected nonzero shear miss on pure shear (shear=0.6), got ${missShear}`);

    // 2. All-held stretched inextensible face (branches === []): must still report nonzero residual.
    const inext = unitRightSheet(null, null, 0);
    const orderAllHeld: ILooseMeshOrder = orderMesh(
      { count: 3, mesh: inext.shape.sheets[0]!.mesh },
      new Set([0, 1, 2]),
      [],
    );
    assert.equal(orderAllHeld.branches.length, 0);
    const stretchedPlaces: Float64Array = Float64Array.of(0, 0, 0, 1.2, 0, 0, 0, 1, 0);
    const missAllHeld: number = missMeshes(
      inext.meshes,
      inext.shape,
      [orderAllHeld],
      makeSweep(stretchedPlaces),
      new Float64Array(3),
      { strains: [{ cells: new Float64Array(3), threads: [] }], sizes: [] },
      true,
    );
    assert.ok(missAllHeld > 0.15, `expected nonzero miss on all-held stretched inextensible face, got ${missAllHeld}`);
  });

  test("reports a transient cell inversion", () => {
    const dt = 1 / 1024;
    const interval = { start: 0, end: 3 * dt };
    const still = (kind: IAutoMovieStagedCurve["kind"], values: number[]): IAutoMovieStagedCurve => ({
      kind, width: values.length as 3 | 4, times: Float64Array.of(0, 1),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    });
    const attitude = still("attitude", [0, 0, 0, 1]);
    const place = still("place", [0, 0, 0]);
    const seen: string[] = [];
    for (const count of [2, 4]) {
      const cells = Array.from({ length: count }, (_, i) => i);
      const rest = Float64Array.from(cells.flatMap((i) => {
        const x = 3 * i;
        return [x, 0, 0, x + 1, 0, 0, x, 1, 0, x, 0, 1];
      }));
      const rig: IAutoMovieResolvedRig = {
        rig: {
          type: "rig", id: "foam", links: [{ id: "root", mass: null, solids: [] }],
          materials: [{ id: "foam" }],
          loose: [{
            type: "volume", id: "block", material: "foam", density: 300,
            // Incompressible material leaves a volume residual under prescribed stretch.
            stiffness: 1000, contraction: 0.5, rest,
            fixed: [{ link: "root", points: Uint32Array.from({ length: 4 * count }, (_, i) => i) }],
            // The last tetrahedron has negative orientation at rest.
            tetrahedra: Uint32Array.from(cells.flatMap((i) => {
              const p = 4 * i;
              return i === count - 1 ? [p, p + 2, p + 1, p + 3] : [p, p + 1, p + 2, p + 3];
            })),
          }],
        },
        digest: "foam", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      };
      const base = prepareLoose(createFindingReport("cells"), {
        bodies: [{ body: 0, rig, loose: [0], shape: [], pieces: {
          body: 0, interval, holder: -1, place, attitude, coordinates: [], still: new Float64Array(0),
        } }],
        led: [], holds: [], contacts: [], changes: [], laws: [], start: [], interval,
        gravity: { x: 0, y: 0, z: 0 }, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, most: 1e9,
      });
      const volumes = base.meshes!.volumes;
      const broken = base.rest.slice();
      broken[broken.length - 1] = Number.NaN;
      assert.match(findCellFault(volumes, broken, 2, dt)!.reason, /nonfinite/);
      for (const positions of [base.rest, broken, base.rest]) {
        let reads = 0;
        const sampled = new Proxy(positions, {
          get(source, key) {
            if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
            return Reflect.get(source, key, source);
          },
        });
        const fault = findCellFault(volumes, sampled, 2, dt);
        assert.equal(fault === null, positions === base.rest);
        assert.equal(reads, 12 * count);
      }
      for (const height of [2, -1, 0, 2]) {
        // Stretch first so an earlier residual suppresses later residuals.
        // Move through the base on step two and return exactly to rest on step three.
        const offsets = [0, 1, height - 1, 0];
        const lift = {
          ...place,
          times: Float64Array.of(0, dt, 2 * dt, 3 * dt),
          coefficients: Float64Array.from(offsets.slice(0, 3).flatMap((z, i) =>
            [0, 0, 0, 0, 0, 0, 0, 0, z, (offsets[i + 1]! - z) / dt, 0, 0])),
        };
        const report = createFindingReport("cells");
        const one = {
          ...base, report,
          movers: [...base.movers, { body: 1, link: 0, move: { place: lift, attitude } }],
          ties: base.ties.map((tie) => tie.point + 1 === 4 * count
            ? { ...tie, mover: base.movers.length } : tie),
        };
        const state = createState(one, layStart(one, 0), 0, one.rest);
        const span = prepareSpan(one, 0, interval.end, state);
        const frame = stepFrame(one, span, state, 0, interval.end, false, { left: 1e9 });
        assert.ok(frame);
        assert.equal(frame.steps.length, 3);
        assert.equal(frame.states[2]!.places.at(-1), height);
        assert.equal(frame.state.places.at(-1), 1);
        assert.ok(frame.steps[0]!.missed > one.distance);
        assert.equal(frame.steps[1]!.missed, 0);
        tellFaults(one, [frame], interval.end);
        const reasons = report.findings.map(({ reason }) => reason).filter((s) => s.includes("tetrahedron"));
        if (height > 0) assert.deepEqual(reasons, []);
        else seen.push(reasons.join(" "));
      }
    }
    for (const [i, reason] of seen.entries()) {
      assert.match(reason, new RegExp("tetrahedron " + (i < 2 ? 1 : 3) + " .*step 2 .*" + 2 * dt));
      assert.ok(reason.includes(i % 2 ? "collapsed" : "inverted"));
    }
  });

  test("reports nonzero residual on an all-held inverted tetrahedron", (): void => {
    // Unit right tetrahedron (0,0,0), (1,0,0), (0,1,0), (0,0,1); 12 rest slopes [(-1,-1,-1), (1,0,0), (0,1,0), (0,0,1)].
    const slopes: Float64Array = Float64Array.of(-1, -1, -1, 1, 0, 0, 0, 1, 0, 0, 0, 1);
    const meshes: Pick<ILooseMeshes, "sheets" | "volumes"> = {
      sheets: [],
      volumes: [{ matter: 0, wear: 0 } as unknown as ILooseMeshes["volumes"][number]],
    };
    const shape: ILooseMeshShape = {
      sheets: [],
      volumes: [{
        first: 0,
        count: 4,
        sizes: Float64Array.of(1 / 6),
        slopes,
        mesh: { cells: Uint32Array.of(0, 1, 2, 3), parents: Uint32Array.of(0) } as unknown as ILooseMeshShape["volumes"][number]["mesh"],
        volume: {
          type: "volume",
          id: "v",
          tetrahedra: Uint32Array.of(0, 1, 2, 3),
          density: 1000,
          stiffness: 1e4,
          contraction: 0.25,
          material: "m",
          damping: 0,
          rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
          fixed: [],
        },
      } as unknown as ILooseMeshShape["volumes"][number]],
    };
    const orderAllHeld: ILooseMeshOrder = orderMesh(
      { count: 4, mesh: shape.volumes[0]!.mesh },
      new Set([0, 1, 2, 3]),
      [],
    );
    assert.equal(orderAllHeld.branches.length, 0);
    // Reflect corner 3 to z = -1 -> det(F) = -1 (inverted!); identity wear matrix for zero plastic deformation.
    const invertedPlaces: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, -1);
    const identityWear: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
    const missTet: number = missMeshes(
      meshes,
      shape,
      [orderAllHeld],
      makeSweep(invertedPlaces),
      identityWear,
      { strains: [], sizes: [Float64Array.of(0)] },
      true,
    );
    assert.ok(missTet > 0.5, `expected nonzero miss on all-held inverted tetrahedron, got ${missTet}`);

    // Each edge on the long branch has length 13. The signed volume ratio
    // is +48 or -48, with a volume constraint offset of 1.5 and one third
    // of the residual per direction. No single edge spans 26.
    const chain: ILooseMeshOrder = {
      ...orderAllHeld,
      branches: [
        { cell: 0, parent: 0, point: 1 },
        { cell: 0, parent: 1, point: 2 },
        { cell: 0, parent: 0, point: 3 },
      ],
    };
    for (const [z, expected] of [[-2, 403], [2, 429]] as const) {
      const places: Float64Array = Float64Array.of(0, 0, 0, 3, 4, 12, 6, 0, 0, 0, 0, z);
      const miss: number = missMeshes(
        meshes,
        shape,
        [chain],
        makeSweep(places),
        identityWear,
        { strains: [], sizes: [Float64Array.of(0)] },
        true,
      );
      assert.ok(Math.abs(miss - expected) <= Number.EPSILON * expected, String(miss));
    }
  });

  test("builds the flat directions once per held tree and unchanged sheet", (): void => {
    const expected: number[][] = [];
    const work: number[][] = [];
    for (const count of [8, 16])
      for (const scale of [1, 1e-75, 1e75])
        for (const contraction of [null, 1 / 4]) {
          const base = unitRightSheet(500, 1000, contraction);
          const original = base.shape.sheets[0]!;
          const source = base.meshes.sheets[0]!;
          const meshes = {
            sheets: [{ ...source, fabrics: [{ ...source.fabrics[0]!, retardation: 1 / 240 }] }],
            volumes: [],
          };
          // Both coordinates of every corner are needed for the present strain.
          // Only the inverse of the flat chart additionally reads corners 1 and 2.
          let charts: number = 0;
          let strains: number = 0;
          const sheet = (axes: readonly number[], area: number) => {
            const slopes = Float64Array.from(axes, (x) => x / scale);
            const measured = new Proxy(slopes, {
              get(values, key): unknown {
                if (key === "0") ++strains;
                if (key === "2") ++charts;
                return Reflect.get(values, key, values);
              },
            });
            const bare = { ...original, slopes, areas: Float64Array.of(area * scale * scale) };
            return { plain: { sheets: [bare], volumes: [] }, measured: { sheets: [{ ...bare, slopes: measured }], volumes: [] } };
          };
          const first = sheet([-1, -1, 1, 0, 0, 1], 0.5);
          const tilted = sheet([-1, -1, 0.75, -0.5, 0.25, 1.5], 0.4);
          const flat = sheet([0, 0, 0, 0, 0, 0], 0);
          const held = (points: number[]) => orderMesh(original, new Set(points), []);
          const tree = held([0]);
          const reverse = { ...tree, cells: [...tree.cells].reverse(), threads: [...tree.threads].reverse() };
          const other = held([1, 2]);
          const changed = { ...tree, branches: other.branches };
          const fixed = held([0, 1, 2]);
          const reads: number[] = [];
          const run = (shape: typeof first, order: ILooseMeshOrder, backward: ILooseMeshOrder = order): void => {
            charts = strains = 0;
            for (let i: number = 0; i < count; ++i) {
              const live = i % 2 ? backward : order;
              const cold = { cells: live.cells, threads: live.threads, branches: live.branches };
              const sweep = makeSweep(Float64Array.from([0, 0, 0, 1, 0, 0, 0.25, 1.5, 0], (x) => scale * x));
              sweep.places[3]! += scale / (i + 2);
              const wear = Float64Array.of(0, 0.01 * i, -0.005 * i);
              const forces = { strains: [{ cells: Float64Array.of(0.1, -0.2, i / 16), threads: [] }], sizes: [] };
              const read = (input: ILooseMeshShape, visit: ILooseMeshOrder) => {
                const scratch: IMissScratch = {
                  present: createStrained(), past: createStrained(), points: [0, 0, 0],
                  lags: emptyF64, misses: emptyF64, wanted: emptyF64, far: emptyF64,
                };
                const miss = missMeshes(meshes, input, [visit], sweep, wear, forces, i % 2 === 0, undefined, scratch);
                return { miss, cell: scratch.misses, far: scratch.far };
              };
              const actual = read(shape.measured, live);
              assert.deepEqual(actual, read(shape.plain, cold));
              if (shape === flat) assert.equal(actual.miss, 0);
              else assert.ok(actual.miss > 0 && actual.miss < Infinity);
            }
            // Half the calls also read the previous positions to measure lag.
            assert.equal(strains, shape === flat ? 0 : count + count / 2);
            reads.push(charts - strains);
          };
          run(first, tree, reverse);
          run(first, reverse, tree);
          run(tilted, tree);
          run(tilted, other);
          run(tilted, changed);
          run(tilted, tree);
          run(tilted, fixed);
          run(flat, tree);
          run(first, tree);
          work.push(reads);
          expected.push([2, 0, 2, 1, 1, 2, 0, 0, 2]);
        }
    assert.deepEqual(work, expected, JSON.stringify(work));
  });

  test("keeps the live tree intact on nested and interrupted rest chart reads", (): void => {
    const { meshes, shape } = unitRightSheet(null, null, 0);
    const sheet = shape.sheets[0]!;
    const tree = orderMesh(sheet, new Set([0]), []);
    const sweep = makeSweep(Float64Array.of(0, 0, 0, 1.125, 0, 0, 0, 0.5, 0));
    const read = (next: typeof sheet): Float64Array => {
      const scratch: IMissScratch = {
        present: createStrained(), past: createStrained(), points: [0, 0, 0],
        lags: emptyF64, misses: emptyF64, wanted: emptyF64, far: emptyF64,
      };
      missMeshes(
        meshes, { sheets: [next], volumes: [] }, [tree], sweep, new Float64Array(3),
        { strains: [{ cells: new Float64Array(3), threads: [] }], sizes: [] }, true, undefined, scratch,
      );
      return scratch.far;
    };
    // The material axes are orthogonal. The first edge has a length of 1
    // or 2 metres at rest. The other always starts at 1 metre.
    const expectUnit = (values: Float64Array): void => {
      assert.equal(values[0], 0);
      assert.equal(values[1], 0.125);
      assert.equal(values[2], -0.5);
    };
    let reenter = true;
    let probes: number = 0;
    const stretched = {
      ...sheet, areas: Float64Array.of(1),
      slopes: new Proxy(Float64Array.of(-0.5, -1, 0.5, 0, 0, 1), {
        get(values, key): unknown {
          if (key === "2") {
            ++probes;
            if (reenter) {
              reenter = false;
              expectUnit(read(sheet));
            }
          }
          return Reflect.get(values, key, values);
        },
      }),
    };
    const first = read(stretched);
    assert.equal(first[0], 0);
    assert.equal(first[1], -0.875);
    assert.equal(first[2], -0.5);
    assert.equal(probes, 3);
    const failed = {
      ...sheet,
      slopes: new Proxy(sheet.slopes, {
        get(values, key): unknown {
          if (key === "3") throw new Error("Interrupted chart");
          return Reflect.get(values, key, values);
        },
      }),
    };
    assert.throws(() => read(failed), /Interrupted chart/);
    assert.deepEqual(read(stretched), first);
    // Only the changing strain reads this coefficient again.
    assert.equal(probes, 4);
    expectUnit(read(sheet));
    assert.deepEqual(read(stretched), first);
    assert.equal(probes, 7);
  });

  test("reuses all four scratch buffers below high water and ignores poisoned inactive tails", (): void => {
    const { meshes, shape } = unitRightSheet(500, 1000, 0);
    const order: ILooseMeshOrder = orderMesh(
      { count: 3, mesh: shape.sheets[0]!.mesh },
      new Set([0]),
      [],
    );
    const places: Float64Array = Float64Array.of(0, 0, 0, 1.1, 0, 0, 0, 1, 0);
    const scratch: IMissScratch = {
      present: createStrained(),
      past: createStrained(),
      points: [0, 0, 0],
      lags: new Float64Array(12).fill(999),
      misses: new Float64Array(12).fill(999),
      wanted: new Float64Array(12).fill(999),
      far: new Float64Array(12).fill(999),
    };
    const { lags, misses, wanted, far } = scratch;
    const withScratch: number = missMeshes(
      meshes,
      shape,
      [order],
      makeSweep(places),
      new Float64Array(3),
      { strains: [{ cells: new Float64Array(3), threads: [] }], sizes: [] },
      true,
      undefined,
      scratch,
    );
    const fresh: number = missMeshes(
      meshes,
      shape,
      [order],
      makeSweep(places),
      new Float64Array(3),
      { strains: [{ cells: new Float64Array(3), threads: [] }], sizes: [] },
      true,
    );
    assert.equal(scratch.lags, lags);
    assert.equal(scratch.misses, misses);
    assert.equal(scratch.wanted, wanted);
    assert.equal(scratch.far, far);
    assert.equal(withScratch, fresh);
  });
});

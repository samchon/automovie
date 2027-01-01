import type { IAutoMovieResolvedRig, IAutoMovieRigLooseSheet, IAutoMovieRigLooseVolume, IAutoMovieRigSolidMesh, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { requestGarment } from "../garment-wear/requestGarment";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseWatch } from "./ILooseWatch";
import { createCloseCollector } from "./createCloseCollector";
import { createState } from "./createState";
import { layStart } from "./layStart";
import { limitMoves } from "./limitMoves";
import { listClose } from "./listClose";
import { listPierced } from "./listPierced";
import { meshSweepCost } from "./meshSweepCost";
import { prepareLoose } from "./prepareLoose";
import { prepareSpan } from "./prepareSpan";
import { searchMeshes } from "./searchMeshes";
import { sweepMeshes } from "./sweepMeshes";
import { thinMeshes } from "./thinMeshes";
import { visitMeshPairs } from "./visitMeshPairs";

describe("sweepMeshes watch reuse and rebuild regression guard E", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };
  function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: values.length as 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
    };
  }

  test.each([8, 16])("W46 integrated sweep releases pressure scratch across cancellation and undo for %i cells", (count) => {
    const dt = 1 / 960;
    const cells = Array.from({ length: count }, (_, i) => i);
    const make = () => makeTriangleCase({
      type: "volume", id: "foam", material: "linen", fixed: [],
      rest: Float64Array.from(cells.flatMap((i) => {
        const x = 4 * i;
        return [x, 0, 0, x + 1, 0, 0, x, 1, 0, x, 0, 1];
      })),
      tetrahedra: Uint32Array.from({ length: 4 * count }, (_, k) => k),
      density: 300, stiffness: 1000, contraction: 0.3, yields: 0.01,
    });
    const shared = make();
    const run = (fixture: ReturnType<typeof make>, shear: number, observe: boolean, refuse = false) => {
      const { one, span, state } = fixture;
      const meshes = span.meshes!;
      const shape = meshes.shape(dt);
      const volume = shape.volumes[0]!;
      const wear = state.swept!.wear.slice();
      wear[1] = shear;
      const before = { ...state, swept: { ...state.swept!, wear } };
      const sizes: number[] = [];
      const debits: [string, number][] = [];
      let pivotRelease = -1;
      let reads = 0, live = 0, peak = 0;
      const slopes = new Proxy(volume.slopes, {
        get(values, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(values, key, values);
        },
      });
      const work: NonNullable<ILooseCase["work"]> = {
        debit(resource, amount = 1) { debits.push([resource, amount]); },
        reserve(bytes) {
          const pivot = sizes.at(-2) === 8 * (count + 48) && sizes.at(-1) === 96 && bytes === 16;
          if (refuse && pivot)
            throw new Error("pressure pivot refused");
          sizes.push(bytes);
          live += bytes;
          peak = Math.max(peak, live);
          return () => {
            if (pivot) {
              assert.equal(pivotRelease, -1);
              pivotRelease = sizes.length;
            }
            live -= bytes;
          };
        },
      };
      const budget = { left: 1e9 };
      try {
        const { step } = sweepMeshes(observe ? { ...one, work } : one,
          observe ? { ...span, meshes: {
            ...meshes, shape: () => ({ ...shape, volumes: [{ ...volume, slopes }] }),
          } } : span, before, makeDummyStep(before, dt, dt), 0, null, budget, false);
        if (observe) {
          assert.equal(reads, 36 * count);
          const total = (key: string) => debits.reduce(
            (sum, [resource, amount]) => resource === key ? sum + amount : sum, 0,
          );
          // Both pins charged 45 operations and 832 traversal bytes per
          // tetrahedron. The two-row solve removes 64 traversal bytes.
          assert.equal(total("operations"), 45 * count);
          assert.equal(total("traversed"), (832 - 64) * count);
          const start = sizes.indexOf(8 * (count + 48));
          assert.ok(start >= 0);
          assert.deepEqual(sizes.slice(start, start + count + 2),
            [8 * (count + 48), 96, 16, ...new Array<number>(count - 1).fill(96)]);
          assert.ok(peak >= 8 * (count + 48) + count * 96 + 16);
          assert.equal(pivotRelease, start + count + 2);
          // Retaining the pivot increased the pinned sweep peaks by 16 bytes.
          assert.ok(peak <= (count === 8 ? 4832 : 8288));
        }
        return { step, budget, sizes, debits, peak, reads };
      } finally {
        assert.equal(live, 0);
        assert.equal(wear[1], shear);
      }
    };
    const initial = run(shared, 0, true);
    assert.throws(() => run(shared, 0.25, true, true), /pressure pivot refused/);
    for (const shear of [0.25, 0]) {
      const observed = run(shared, shear, true);
      const plain = run(make(), shear, false);
      assert.deepEqual(observed.step, plain.step);
      assert.deepEqual(observed.budget, plain.budget);
      assert.deepEqual(observed, run(make(), shear, true));
      if (!shear) assert.deepEqual(observed, initial);
    }
  });

  function makeTriangleCase(volume?: IAutoMovieRigLooseVolume) {
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "cloth",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "linen" }],
        loose: [
          volume ?? {
            type: "sheet",
            id: "sheet",
            triangles: Uint32Array.of(0, 1, 2),
            thickness: 0.002,
            density: 0.2,
            stretch: 1000,
            shear: 500,
            bend: 1e-5,
            material: "linen",
            damping: 0.1,
            rest: Float64Array.of(0, 0, 0, 0.2, 0, 0, 0, 0, 0.2),
            fixed: [{ link: "root", points: Uint32Array.of(0) }],
          },
        ],
      },
      digest: "cloth",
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
    const one = prepareLoose(createFindingReport("guardE-sweep"), {
      bodies: [
        {
          body: 0,
          rig,
          loose: [0],
          shape: [],
          pieces: {
            body: 0,
            interval: { start: 0, end: 1 },
            holder: -1,
            place: stillCurve("place", [0, 0, 0]),
            attitude: stillCurve("attitude", [0, 0, 0, 1]),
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
      interval: { start: 0, end: 1 / 60 },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    return { one, span, state };
  }

  function makeDummyStep(state: ReturnType<typeof createState>, second: number, length: number): ILooseStep {
    return {
      second,
      length,
      state,
      touches: [],
      laps: [],
      unlapped: [],
      hits: [],
      strikes: [],
      loads: [],
      pushes: [],
      left: 0,
      way: 0,
      missed: 0,
      depth: 0,
      parted: [],
      dropped: [],
      snapped: [],
      loosened: [],
      freed: [],
    };
  }

  test("one tetrahedron supplies one transformed gradient to pressure, residual and yield", (): void => {
    const { one, span, state } = makeTriangleCase({
      type: "volume", id: "foam", material: "linen", fixed: [],
      rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
      tetrahedra: Uint32Array.of(0, 1, 2, 3),
      density: 300, stiffness: 1000, contraction: 0.3, yields: 0.01,
    });
    const meshes = span.meshes!;
    const dt = 1 / 960;
    const shape = meshes.shape(dt);
    const volume = shape.volumes[0]!;
    assert.equal(volume.sizes[0], 1 / 6);
    let products = 0;
    const slopes = new Proxy(volume.slopes, {
      get(values, key): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++products;
        return Reflect.get(values, key, values);
      },
    });
    const counted = { ...span, meshes: {
      ...meshes, shape: () => ({ ...shape, volumes: [{ ...volume, slopes }] }),
    } };
    for (const shear of [0, 0.25, 0]) {
      const wear = state.swept!.wear.slice();
      wear[1] = shear;
      const before = { ...state, swept: { ...state.swept!, wear } };
      products = 0;
      const { step } = sweepMeshes(one, counted, before, makeDummyStep(before, dt, dt),
        0, null, { left: 1e9 }, false);
      assert.equal(products, 36);
      assert.equal(step.state.swept!.wear === wear, shear === 0);
      const moved = step.state.places.some((v, i) => Math.abs(v - state.places[i]!) > 1e-12);
      assert.equal(moved, shear !== 0);
      assert.equal(wear[1], shear);
    }
  });

  test("reuses watch under shared translation and rebuilds with fresh parity when relative motion exceeds slack", (): void => {
    const { one, span, state } = makeTriangleCase();
    const dt: number = 1 / 960;

    // Initial sweep builds watch1.
    const first = sweepMeshes(one, span, state, makeDummyStep(state, dt, dt), 0, null, { left: 1e9 }, false);
    const watch1 = first.watch;
    assert.ok(watch1 !== null);

    // Pure shared translation (+5 m in X on every vertex): relative displacement measureApart === 0 <= slack -> reuses watch1.
    const shiftedPlaces: Float64Array = first.step.state.places.slice();
    for (let k: number = 0; k < shiftedPlaces.length; k += 3) shiftedPlaces[k]! += 5;
    const shiftedState = { ...first.step.state, places: shiftedPlaces };
    const second = sweepMeshes(one, span, shiftedState, makeDummyStep(shiftedState, 2 * dt, dt), dt, watch1, { left: 1e9 }, false);
    assert.equal(second.watch, watch1, "shared rigid translation must reuse existing mesh watch");

    // Relative deformation exceeding watch1.slack (pull free vertex 2 by slack + 0.05 m) must rebuild watch and match fresh search.
    const deformedPlaces: Float64Array = first.step.state.places.slice();
    deformedPlaces[3 * 2 + 1]! += watch1.slack + 0.05;
    const deformedState = { ...first.step.state, places: deformedPlaces };
    const rebuilt = sweepMeshes(one, span, deformedState, makeDummyStep(deformedState, 2 * dt, dt), dt, watch1, { left: 1e9 }, false);
    const fresh = sweepMeshes(one, span, deformedState, makeDummyStep(deformedState, 2 * dt, dt), dt, null, { left: 1e9 }, false);
    assert.notEqual(rebuilt.watch, watch1, "relative motion beyond slack must rebuild watch");
    assert.deepEqual(rebuilt.step.state.places, fresh.step.state.places);
    assert.deepEqual(rebuilt.step.state.speeds, fresh.step.state.speeds);
    for (const restored of [shiftedState, first.step.state]) {
      const undo = sweepMeshes(one, span, restored, makeDummyStep(restored, 2 * dt, dt), dt, rebuilt.watch, { left: 1e9 }, false);
      const cold = sweepMeshes(one, span, restored, makeDummyStep(restored, 2 * dt, dt), dt, null, { left: 1e9 }, false);
      assert.deepEqual(undo.step.state.places, cold.step.state.places);
      assert.deepEqual(undo.step.state.speeds, cold.step.state.speeds);
    }
  });

  test("a step whose miss nobody reads goes to the same places without measuring it", (): void => {
    const { one, span, state } = makeTriangleCase();
    const dt: number = 1 / 960;
    const places: Float64Array = state.places.slice();
    places[3 * 2 + 1]! += 0.05;
    const drawn = { ...state, places };
    const [told, untold] = [true, false].map((tells) =>
      sweepMeshes(one, span, drawn, makeDummyStep(drawn, dt, dt), 0, null, { left: 1e9 }, false, tells).step);
    assert.deepEqual(untold!.state, told!.state);
    assert.ok(told!.missed > 0);
    assert.equal(untold!.missed, 0);
  });

  test("calm steps do not read the wide list that a leap has made", (): void => {
    const dt: number = 1 / 960;
    const side: number = 9;
    const sheet: IAutoMovieRigLooseSheet = {
      type: "sheet", id: "field", material: "cloth", fixed: [],
      thickness: 0.002, density: 0.2, stretch: 800, across: 400, shear: 50, bend: 0, damping: 0,
      rest: Float64Array.from(Array.from({ length: side * side }, (_, i) =>
        [0.05 * (i % side), 0, 0.05 * Math.floor(i / side)]).flat()),
      triangles: Uint32Array.from(Array.from({ length: (side - 1) * (side - 1) }, (_, i) => {
        const at: number = i + Math.floor(i / (side - 1));
        return [at, at + side, at + 1, at + 1, at + side, at + side + 1];
      }).flat()),
    };
    const props = requestGarment(sheet, sheet.thickness, [], [], [], zero, 0.5, 0.5);
    const one = prepareLoose(createFindingReport("field"), props);
    const calm = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, calm);
    const sweep = (state: typeof calm, turn: number, watch: ILooseWatch | null) => sweepMeshes(
      one, span, state, makeDummyStep(state, (turn + 1) * dt, dt), turn * dt, watch, { left: props.most }, false,
    );
    const pairsOf = ({ corners, edges }: ILooseWatch): number => (corners.length + edges.length) / 2;

    // One corner leaps by its edge in a step, so the list has to look that far around every point.
    const speeds: Float64Array = calm.speeds.slice();
    speeds[1] = 0.05 / dt;
    const wide: ILooseWatch = sweep({ ...calm, speeds }, 0, null).watch!;
    // Everything stands again. The wide list still tells all that may meet, and nearly all of it is out of reach.
    const next = sweep(calm, 0, wide);
    const narrow: ILooseWatch = next.watch!;
    assert.ok(narrow.slack < wide.slack / 2, JSON.stringify([wide.slack, narrow.slack]));
    assert.ok(pairsOf(narrow) < pairsOf(wide) / 4, JSON.stringify([pairsOf(wide), pairsOf(narrow)]));
    // What is found does not depend on the list, and the narrow one serves from then on.
    assert.deepEqual(next.step, sweep(calm, 0, null).step);
    assert.equal(sweep(calm, 1, narrow).watch, narrow);
  });

  test("corners held as one point keep no thickness between them, and corners that are held later do", (): void => {
    const dt: number = 1 / 960;
    for (const sign of [1, -1]) {
      // The two equal panels meet at their tips. No edge or face is shared.
      const sheet: IAutoMovieRigLooseSheet = {
        type: "sheet", id: "tips", material: "cloth", fixed: [],
        thickness: 0.002, density: 0.2, stretch: 800, across: 400, shear: 50, bend: 0, damping: 0,
        rest: Float64Array.of(
          -0.002, 0, 0, -0.05, 0, 0.05, -0.05, 0, -0.05,
          0.002, 0, 0, 0.05, 0, -0.05, 0.05, 0, 0.05,
        ).map((v, i) => i % 3 === 0 ? v * sign : v),
        triangles: Uint32Array.of(0, 1, 2, 3, 4, 5),
      };
      const props = requestGarment(sheet, sheet.thickness, [], [], [[0, 3]], zero, 0.5, 0.25);
      const start: number = props.holds[0]!.closes!;
      for (const [contact, stays] of [[false, true], [true, true], [false, false], [true, false]] as const) {
        const one = prepareLoose(createFindingReport("tips"), {
          ...props,
          contacts: contact ? props.contacts : [],
          // A hold that begins within the request is as closed at `start`, but it does not make one point for all of it.
          holds: props.holds.map((hold) => stays ? hold : { ...hold, during: { ...hold.during, start: dt }, closes: start - dt }),
        });
        const apart: boolean = contact && !stays;
        const state = createState(one, layStart(one, 0), 0, one.rest);
        const span = prepareSpan(one, 0, start + dt, state);
        const swept = sweepMeshes(
          one, span, state, makeDummyStep(state, start + dt, dt), start, null, { left: props.most }, true,
        );
        const places: Float64Array = swept.step.state.places;
        const gap: number = sign * (places[9]! - places[0]!);
        assert.ok(Math.abs(places[9]! + places[0]!) < 1e-12);
        assert.equal(swept.step.laps.length, apart ? 1 : 0);
        // A hold acts at coincident points. Only between two different points
        // does the later contact keep the thickness, including the 0.5 mm
        // allowance on the whole sheet.
        assert.ok(Math.abs(gap - (apart ? 0.0025 : 0)) < 1e-12, String([contact, stays, sign, gap]));
      }
    }
  });

  test("accounts for reprojections separately from contact on a connected sheet", (): void => {
    const dt: number = 1 / 960;
    const steps: number = 16;
    // Sixteen steps, in the order below. The operation budget counts even
    // rejected passes. A satisfied hold can need none. A nearby plate can
    // be queried without a single accepted reaction. The raised corner comes
    // down, so what the first step has to look for is soon too much, and one
    // list for all sixteen steps would read up to sixteen times as many pairs.
    // [extra projections, point pairs, facet entries, candidates, touches, searches]
    const expected = [
      [0, 0, 0, 4, 0, 4], [1, 0, 0, 8, 0, 3], [45, 0, 0, 64, 0, 2],
      [0, 49, 2, 4, 7, 4], [1, 49, 2, 8, 4, 4], [45, 26, 2, 64, 0, 2],
      [0, 0, 0, 50, 0, 3], [0, 0, 0, 50, 0, 3], [5, 0, 0, 432, 0, 1],
      [0, 81, 4, 50, 16, 3], [0, 81, 4, 50, 16, 3], [5, 28, 4, 432, 0, 1],
    ] as const;
    const measurements: string[] = [];
    const comparisons: (() => void)[] = [];
    const checks: (() => void)[] = [];
    for (const columns of [1, 2]) {
      const width: number = columns + 1;
      const rest = Float64Array.from(Array.from({ length: 2 * width }, (_, i) =>
        [0.05 * (i % width), 0.00125, 0.05 * Math.floor(i / width)]).flat());
      const triangles = Uint32Array.from(Array.from({ length: columns }, (_, i) =>
        [i, i + 1, i + width, i + 1, i + width + 1, i + width]).flat());
      const sheet: IAutoMovieRigLooseSheet = {
        type: "sheet", id: "fold", material: "cloth", rest, triangles, fixed: [],
        thickness: 0.002, density: 0.2, stretch: 800, across: 400, shear: 50, bend: 1e-5, damping: 0,
        flat: Float64Array.from(Array.from(triangles, (i) => [rest[i * 3]!, rest[i * 3 + 2]!]).flat()),
        thread: Float64Array.from(Array.from({ length: triangles.length / 3 }, () => [1, 0, 0]).flat()),
      };
      const plate: IAutoMovieRigSolidMesh = {
        kind: "mesh", id: "plate", material: "stone", closed: true,
        transform: { position: zero, rotation: still },
        positions: Float64Array.from([-0.2, 0.2].flatMap((x) =>
          [-0.4, 0].flatMap((y) => [-0.2, 0.2].flatMap((z) => [x, y, z])))),
        indices: Uint32Array.of(
          0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1,
          2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3,
        ),
      };
      for (const raised of [false, true])
        for (const load of ["free", "level", "lift"]) {
          const held: boolean = load !== "free";
          // Preserve the single level at rest. Also test the coupled solve
          // with one side raised after its opening has completely closed.
          const levels = held ? [{ particle: 0, height: rest[1]! }] : [];
          if (load === "lift") levels.push({ particle: columns, height: rest[1]! + 0.04 });
          const support = raised ? plate : { ...plate, transform: {
            ...plate.transform, position: { ...zero, y: -2 },
          } };
          const asked = requestGarment(
            sheet, sheet.thickness, [support], levels, [], { ...zero, y: -9.81 }, 0.5, 0.5,
          );
          // What rubs would change how often the cloth meets the plate.
          const props = { ...asked, contacts: asked.contacts.map((contact) => ({
            ...contact, response: { type: "meets", friction: 0, restitution: 0 } as const,
          })) };
          const start: number = load === "lift" ? props.holds[0]!.closes! : 0;
          const run = (count: boolean, liftPlate: number = 0) => {
            const lifted = liftPlate === 0 ? props : requestGarment(
              sheet, sheet.thickness, [{ ...plate, transform: { ...plate.transform, position: { ...zero, y: liftPlate } } }],
              levels, [], { ...zero, y: -9.81 }, 0.5, 0.5,
            );
            const prepared = prepareLoose(createFindingReport("fold"), { ...lifted, contacts: props.contacts });
            const reader = prepared.clearance!;
            let pairs: number = 0;
            let overlaps = false;
            let lowest = Infinity;
            let sampled = false;
            let operations = 0, copied = 0, live = 0, peak = 0;
            const one: ILooseCase = count ? {
              ...prepared,
              work: {
                debit(resource, amount = 1) {
                  if (resource === "operations") operations += amount;
                  if (resource === "traversed") copied += amount;
                },
                reserve(bytes) {
                  live += bytes;
                  peak = Math.max(peak, live);
                  return () => {
                    live -= bytes;
                    assert.ok(live >= 0);
                  };
                },
              },
              clearance: { ...reader, readBatch: (...args) => {
                pairs += args[0].length;
                if (raised) {
                  // Every triangle is over the flat top. Its minimum height
                  // is a vertex height. Check even vertices pruned by the tree.
                  sampled = true;
                  const poses = args[1];
                  for (let at = 7; at < 7 * (1 + rest.length / 3); at += 7) {
                    assert.ok(Math.abs(poses[at]) < 0.2 && Math.abs(poses[at + 2]) < 0.2);
                    const gap = poses[at + 1] - liftPlate - (sheet.thickness + props.tolerance.distance) / 2;
                    lowest = Math.min(lowest, gap);
                    if (gap < 0) {
                      overlaps = true;
                      assert.ok(args[0].some(({ b }) => b === at / 7), `missed an overlap of ${-gap} m`);
                    }
                  }
                }
                return reader.readBatch(...args);
              } },
            } : prepared;
            const initial = createState(one, layStart(one, start), start, one.rest);
            const span = prepareSpan(one, start, start + steps * dt, initial);
            const own = span.meshes!;
            const threads: number = own.shape(0).sheets[0]!.threads.length;
            const work = count ? watchThreads(own) : { built: 0, worn: 0 };
            let pulls: number = 0;
            let residuals: number = 0;
            if (count) {
              for (const order of [own.orders[0]!, own.reversedOrders[0]!]) {
                const { threads: yarns, branches } = order;
                Object.defineProperties(order, {
                  threads: { get(): ILooseMeshOrder["threads"] { ++pulls; return yarns; } },
                  branches: { get(): ILooseMeshOrder["branches"] { ++residuals; return branches; } },
                });
              }
            }
            // The raised corner puts adjacent faces under load. Neither the
            // chart nor the plate changes between the paired runs.
            const places = initial.places.slice();
            places[3 * columns + 1]! += 0.02;
            let state: ReturnType<typeof createState> = { ...initial, places };
            let watch: ILooseWatch | null = null;
            const budget = { left: props.most };
            const history: ILooseStep[] = [];
            let extra: number = 0;
            let faces: number = 0;
            let searches: number = 0;
            let candidates: number = 0;
            /** Distances read by all steps, those of the searches included, and what the first list alone would cost. */
            let reads: number = 0;
            let once: number = 0;
            for (let i: number = 0; i < (liftPlate > 0 ? 1 : steps); ++i) {
              const before: number = budget.left;
              const swept = sweepMeshes(
                one, span, state, makeDummyStep(state, start + (i + 1) * dt, dt), start + i * dt, watch, budget, true,
              );
              history.push(swept.step);
              assert.equal(live, 0);
              if (count && raised) {
                assert.equal(swept.step.touches.length, overlaps ? 1 : 0, JSON.stringify({ columns, load, i, lowest }));
                for (let at = 1; at < rest.length; at += 3) {
                  const gap = swept.step.state.places[at] - liftPlate - (sheet.thickness + props.tolerance.distance) / 2;
                  assert.ok(gap >= -props.tolerance.distance);
                  if (!sampled) assert.ok(gap >= 0);
                }
                overlaps = false;
                sampled = false;
              }
              const nearby: number = (swept.watch!.corners.length + swept.watch!.edges.length) / 2;
              if (swept.watch === watch) reads += nearby;
              else {
                ++searches;
                const pass = watchDistances(state.places, own.crosses.size ? one.meshes! : undefined);
                searchMeshes(one, { crosses: own.crosses }, pass.seen, swept.watch!.slack);
                const cost = pass.count();
                reads += cost.facets + cost.edges;
                if (watch === null) once = reads + (steps - 1) * nearby;
              }
              state = swept.step.state;
              watch = swept.watch!;
              candidates += nearby;
              const cost: number = meshSweepCost(triangles.length, own.pairCount, rest.length / 3, nearby);
              const repeat: number = meshSweepCost(triangles.length, 0, rest.length / 3, 0);
              extra += (before - budget.left - cost) / repeat;
              faces = Math.max(faces, watch.room.facets.size);
            }
            if (count) {
              // Each sweep reads and writes positions and speeds, then
              // copies the prediction. Each retry saves at least positions
              // and forces. Restoring a rejected pass costs another copy.
              assert.ok(copied >= 2 * rest.byteLength * (3 * history.length + 2 * extra));
              assert.ok(operations >= pulls + residuals + pairs + candidates);
              assert.ok(peak >= 3 * rest.byteLength);
            }
            return { history, budget, findings: one.report.findings, threads, ...work, pulls, residuals, extra, pairs, faces, searches, candidates, reads, once, lowest };
          };
          const plain = run(false);
          const counted = run(true);
          if (raised && load === "lift") {
            // At exact tangency there is no compression. Raising the same
            // plane by one tolerance must give one reaction in the first step.
            assert.equal(counted.lowest, 0);
            const pressed = run(true, props.tolerance.distance);
            assert.ok(pressed.lowest < 0);
            assert.equal(pressed.history[0].touches.length, 1);
            assert.ok(pressed.history[0].touches[0].load.force[1] < 0);
          }
          const { history, findings, budget, ...work } = counted;
          const contacts: number = history.reduce((sum, step) => sum + step.touches.length, 0);
          const baseline = expected[measurements.length]!;
          measurements.push(JSON.stringify({ columns, raised, load, ...work, contacts }));
          comparisons.push(() => {
            assert.deepEqual(history, plain.history);
            assert.deepEqual(findings, plain.findings);
            assert.deepEqual(budget, plain.budget);
            assert.equal(counted.extra, plain.extra);
            assert.equal(counted.faces, plain.faces);
            assert.equal(counted.searches, plain.searches);
            assert.equal(counted.candidates, plain.candidates);
          });
          checks.push(() => {
            const measured: string = measurements.join("\n");
            assert.ok(counted.budget.left > 0);
            assert.ok(counted.threads > 0);
            assert.equal(counted.built, counted.threads, measured);
            assert.equal(counted.worn, steps * counted.threads, measured);
            assert.ok(Number.isInteger(counted.extra), measured);
            assert.equal(counted.extra, baseline[0], measured);
            assert.ok(held ? counted.extra >= 0 && counted.extra <= 7 * steps : counted.extra === 0, measured);
            assert.equal(counted.pulls, steps + counted.extra, measured);
            assert.equal(counted.residuals, (held ? 2 : 1) * steps + counted.extra, measured);
            assert.ok(counted.reads <= counted.once, measured);
            assert.equal(counted.pairs > 0, raised, measured);
            assert.equal(counted.faces > 0, raised, measured);
            assert.equal(counted.history.some(({ touches }) => touches.length > 0), baseline[4] > 0, measured);
            assert.deepEqual([counted.extra, counted.pairs, counted.faces, counted.candidates, contacts, counted.searches], baseline, measured);
          });
        }
    }
    assert.equal(measurements.length, expected.length);
    for (const compare of comparisons) compare();
    for (const check of checks) check();
  });

  test("caps orthotropic reprojection at <= 8 passes, sums vector reactions across passes for breaking, and skips break after a jump", (): void => {
    const dt: number = 1 / 960;
    function makeOrthotropicHoldCase(breaksForce: number | null) {
      const sheet: IAutoMovieRigLooseSheet = {
        type: "sheet",
        id: "cloth",
        rest: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, 0.1, 0, 0.1, 0.1, 0),
        triangles: Uint32Array.of(0, 1, 2, 1, 3, 2),
        flat: Float64Array.of(0, 0, 0.1, 0, 0, 0.1, 0.1, 0, 0.1, 0.1, 0, 0.1),
        thread: Float64Array.of(1, 0, 0, 1, 0, 0),
        thickness: 0.002,
        density: 0.2,
        stretch: 800,
        across: 400,
        shear: 50,
        bend: 0,
        damping: 0,
        material: "linen",
        fixed: [{ link: "root", points: Uint32Array.of(0, 1) }],
      };
      const rig: IAutoMovieResolvedRig = {
        rig: { type: "rig", id: "r", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen", friction: 0.4, restitution: 0 }], loose: [sheet] },
        digest: "r",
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
      const one = prepareLoose(createFindingReport("sweepMeshes-ortho"), {
        bodies: [{
          body: 0,
          rig,
          loose: [0],
          shape: [],
          pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
        }],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
        holds: [{
          statement: 5,
          during: always,
          a: { type: "points", body: 0, part: 0, points: Uint32Array.of(2), weights: Float64Array.of(1) },
          b: { type: "link", body: 9, link: 0, at: { position: { x: 0, y: 0.15, z: 0 }, rotation: still } },
          directions: Float64Array.of(0, 1, 0),
          turns: false,
          breaks: breaksForce,
        }],
        contacts: [],
        changes: [],
        laws: [],
        gravity: zero,
        tolerance: { distance: 1e-4, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 0.1 },
        start: [{ part: { body: 0, link: null, loose: 0 }, places: sheet.rest.slice(), speeds: new Float64Array(12), rest: null, memory: new Float64Array(0) }],
        most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan(one, 0, 0.1, state);
      return { one, span, state };
    }

    // Measure total summed vector reaction across all coupled passes (<= 8 passes).
    const base = makeOrthotropicHoldCase(null);
    const swept = sweepMeshes(base.one, base.span, base.state, makeDummyStep(base.state, dt, dt), 0, null, { left: 1e9 }, false);
    const holdLoads = swept.step.loads.filter((l) => l.statement === 5);
    assert.ok(holdLoads.length >= 1 && holdLoads.length <= 8, `coupled orthotropic passes must be in [1, 8], got ${holdLoads.length}`);
    let fx: number = 0;
    let fy: number = 0;
    let fz: number = 0;
    for (const l of holdLoads) {
      fx += l.force[0]!;
      fy += l.force[1]!;
      fz += l.force[2]!;
    }
    const totalMag: number = Math.hypot(fx, fy, fz);
    assert.ok(totalMag > 0);

    // 1. Limit just below summed vector force -> exactly one parted hold entry.
    const weak = makeOrthotropicHoldCase(totalMag * 0.99);
    const sweptWeak = sweepMeshes(weak.one, weak.span, weak.state, makeDummyStep(weak.state, dt, dt), 0, null, { left: 1e9 }, false);
    assert.deepEqual(sweptWeak.step.parted, [0]);

    // 2. Limit at/above summed vector force -> does not part.
    const strong = makeOrthotropicHoldCase(totalMag * 1.01);
    const sweptStrong = sweepMeshes(strong.one, strong.span, strong.state, makeDummyStep(strong.state, dt, dt), 0, null, { left: 1e9 }, false);
    assert.deepEqual(sweptStrong.step.parted, []);
    assert.deepEqual(sweptStrong.step.loads, swept.step.loads);
    assert.deepEqual(sweptStrong.step.state.places, swept.step.state.places);
    assert.deepEqual(sweptStrong.step.state.speeds, swept.step.state.speeds);
    assert.equal(sweptStrong.step.missed, swept.step.missed);

    // 3. After a jump (`before.jumped === true`): must not part even below limit.
    const jumpedState = { ...weak.state, jumped: true };
    const sweptJumped = sweepMeshes(weak.one, weak.span, jumpedState, makeDummyStep(jumpedState, dt, dt), 0, null, { left: 1e9 }, false);
    assert.deepEqual(sweptJumped.step.parted, []);
    assert.deepEqual(sweptJumped.step.loads, sweptWeak.step.loads);
    assert.deepEqual(sweptJumped.step.state.places, sweptWeak.step.state.places);
    assert.deepEqual(sweptJumped.step.state.speeds, sweptWeak.step.state.speeds);
    assert.equal(sweptJumped.step.missed, sweptWeak.step.missed);
  });

  function foldedPair(far = 0, cord = false, collider = false) {
    const makeSheet = (id: string, rest: Float64Array): IAutoMovieRigLooseSheet => ({
      type: "sheet",
      id,
      triangles: Uint32Array.from({ length: rest.length / 3 }, (_, i) => i),
      thickness: 0.004,
      density: 0.2,
      stretch: 1000,
      shear: 500,
      bend: 0,
      material: "linen",
      damping: 0,
      rest,
      fixed: [],
    });
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "pair",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "linen", friction: 0.2, restitution: 0 }],
        loose: [
          cord ? {
            type: "cord", id: "a", closed: false, radius: 0.002, density: 0.1,
            stretch: null, bend: 0, twist: 0, damping: 0, material: "linen",
            rest: Float64Array.of(0, 0.04, 0, 0.05, 0.04, 0, 0.1, 0.04, 0),
            fixed: [],
          } : makeSheet("a", Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, 0.1, 0)),
          makeSheet("b", Float64Array.from(
            Array.from({ length: far + 1 }, (_, i) => {
              const z = i === 0 ? 0.003 : 0.03 + i * 0.0001;
              return [0.02, 0.02, z, 0.12, 0.02, z, 0.02, 0.12, z];
            }).flat(),
          )),
        ],
      },
      digest: "pair",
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
    const wall = stillCurve("place", [0.02, 0.02, 0.0151]);
    wall.coefficients[9] = -0.192;
    const one = prepareLoose(createFindingReport("rank6-close"), {
      bodies: [{
        body: 0,
        rig,
        loose: [0, 1],
        shape: [],
        pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
      }],
      led: collider ? [{
        body: 1, link: 0, material: null,
        solid: { kind: "sphere", id: "ball", material: "stone", radius: 0.01, transform: { position: zero, rotation: still } },
        move: { place: wall, attitude: stillCurve("attitude", [0, 0, 0, 1]) },
      }] : [],
      holds: [],
      contacts: [{
        statement: 1,
        during: always,
        a: [{ body: 0, link: null, loose: 0 }],
        b: [{ body: 0, link: null, loose: 1 }],
        response: { type: "meets", friction: 0.2, restitution: 0 },
        resists: null,
        breaks: null,
      }, ...(collider ? [{
        statement: 2, during: always,
        a: [{ body: 0, link: null, loose: 1 }], b: [{ body: 1, link: 0, loose: null }],
        response: { type: "meets" as const, friction: 0.2, restitution: 0 }, resists: null, breaks: null,
      }] : [])],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 / 60 },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1, state);
    const own = span.meshes!;
    // Collapse vertices 4 and 5 of sheet 1 to create a folded infinite-reach edge alongside finite edges.
    const places: Float64Array = state.places.slice();
    places[3 * 5] = places[3 * 4]!;
    places[3 * 5 + 1] = places[3 * 4 + 1]!;
    places[3 * 5 + 2] = places[3 * 4 + 2]!;
    return { one, state, own, places };
  }

  test("Collect accepted mesh contacts during the zero slack search", () => {
    const costs: number[][] = [];
    for (const count of [16, 32]) {
      const { one, state, own, places } = foldedPair();
      const swept = state.swept!;
      let expected = 0;
      let actual = 0;
      for (let i = 0; i <= count; ++i) {
        const pose = places.slice();
        if (i === count) for (let point = 3; point < 6; ++point) pose[3 * point + 2]! += 1;
        const baseline = watchDistances(pose);
        const given = {
          one, meshes: own, radii: swept.radii, glues: swept.glues,
          sweep: { before: baseline.seen }, from: { swept },
        };
        const collector = createCloseCollector(given, 0);
        const watch = searchMeshes(one, own, baseline.seen, 0, collector);
        listPierced(one, own.crosses, baseline.seen, own.piercedCache);
        expected += baseline.total();
        const ordered = listClose({ ...given, sweep: { before: pose } }, watch, 0);
        assert.deepEqual(collector.close, ordered);
        assert.equal(ordered.length === 0, i === count);
        const measured = watchDistances(pose);
        const report = one.report.open();
        const thinned = thinMeshes({ ...one, report }, own, { ...state, places: measured.seen }, swept, 0);
        assert.equal(baseline.copied(), pose.byteLength);
        assert.equal(measured.copied(), 0);
        actual += measured.total();
        const cold = one.report.open();
        assert.deepEqual(thinned.radii, thinMeshes({ ...one, report: cold }, own, { ...state, places: pose }, swept, 0).radii);
        assert.deepEqual(report.findings, cold.findings);
        assert.equal(thinned === swept, i === count);
      }
      costs.push([actual, expected]);
    }
    assert.deepEqual(costs, costs.map(([, expected]) => [expected, expected]));
  });

  test("one-use searches charge rejected pairs and skip snapshots and drift bounds", (): void => {
    for (const far of [0, 8, 16]) {
      const { one, state, own, places } = foldedPair(far);
      const slack: number = 0.02;
      const given = {
        one, meshes: own, radii: state.swept!.radii, glues: [],
        sweep: { before: places }, from: state,
      };
      const boxes = watchDistances(own.searchCache.pointBoxes);
      const span: ILooseMeshSpan = {
        ...own, searchCache: { ...own.searchCache, pointBoxes: boxes.seen },
      };
      const full = watchDistances(places, one.meshes!);
      const first = createCloseCollector(given, slack);
      const watch = searchMeshes(one, span, full.seen, slack, first);
      const reads: number = boxes.total();
      const once = watchDistances(places, one.meshes!);
      const next = createCloseCollector(given, slack);
      const candidates: number = visitMeshPairs(one, span, once.seen, slack, next);
      assert.equal(candidates, (watch.corners.length + watch.edges.length) / 2);
      assert.ok(candidates > next.close.length && next.close.length > 0);
      assert.deepEqual(next.close, first.close);
      assert.deepEqual(next.close, listClose(given, watch, slack));
      assert.deepEqual(once.count(), full.count());
      assert.equal(full.copied(), places.byteLength);
      assert.equal(once.copied(), 0);
      // Each point has one partner tree. Reading its six bounds once suffices.
      const limit: number = 6 * one.meshes!.points.length;
      assert.ok(reads > limit);
      assert.ok(boxes.total() - reads <= limit);
      assert.equal(watch.cornerGaps!.length + watch.edgeGaps!.length, candidates);
      assert.ok(watch.edgeGaps!.includes(-Infinity));
      assert.deepEqual(watch.places, places);
      assert.notEqual(watch.places, places);
    }
  });

  test("Skip exact distances for cached mesh pairs outside the full drift bound", () => {
    const counts = [0, 8, 16].map((far) => {
      const { one, state, own, places } = foldedPair(far);
      const given = {
        one,
        meshes: own,
        radii: state.swept!.radii,
        glues: state.swept!.glues,
        from: { swept: state.swept },
      };
      const watch = searchMeshes(one, own, state.places, 0.04);
      const way = 0.002;
      function compare(before: Float64Array, drift: number, radii = given.radii) {
        const measured = watchDistances(before);
        let reads = 0;
        const actual = listClose({
          ...given,
          radii,
          get sweep() { return { before: ++reads === 1 ? measured.seen : before }; },
        }, watch, way, drift);
        const exact = listClose({ ...given, radii, sweep: { before } }, watch, way);
        assert.deepEqual(actual, exact);
        assert.ok(exact.length > 0);
        return measured.count();
      }
      const cold = compare(state.places, 0);
      assert.equal(watch.cornerGaps?.length, watch.corners.length / 2);
      assert.equal(watch.edgeGaps?.length, watch.edges.length / 2);
      const equal = {
        ...watch,
        cornerGaps: watch.cornerGaps!.map(() => 2 * way),
        edgeGaps: watch.edgeGaps!.map(() => 2 * way),
      };
      const readsAtLimit = watchDistances(state.places);
      let asked = false;
      listClose({
        ...given,
        get sweep() {
          const before = asked ? state.places : readsAtLimit.seen;
          asked = true;
          return { before };
        },
      }, equal, way, 0);
      assert.deepEqual(readsAtLimit.count(), {
        facets: watch.corners.length / 2,
        edges: watch.edges.length / 2,
      });
      const shifted = state.places.map((x) => x + 5);
      assert.deepEqual(compare(shifted, 0), cold);
      assert.deepEqual(compare(shifted, 0, given.radii.map((r) => r / 2)), cold);
      if (far > 0) {
        const moved = state.places.slice();
        moved[20] = 0.003;
        const all = compare(moved, 0.028);
        assert.equal(all.facets, watch.corners.length / 2);
        assert.equal(all.edges, watch.edges.length / 2);
        assert.ok(all.facets >= far && all.edges >= far);
        assert.deepEqual(compare(state.places, 0), cold);
      }
      const folded = searchMeshes(one, own, places, 0.04);
      const request = { ...given, sweep: { before: places } };
      assert.deepEqual(listClose(request, folded, way, 0), listClose(request, folded, way));
      return cold;
    });
    assert.deepEqual(counts, [counts[0], counts[0], counts[0]]);
    const { one, state, own } = foldedPair(8, true);
    const request = {
      one,
      meshes: own,
      radii: state.swept!.radii,
      glues: state.swept!.glues,
      sweep: { before: state.places },
      from: { swept: state.swept },
    };
    const watch = searchMeshes(one, own, state.places, 0.04);
    const exact = listClose(request, watch, 0.002);
    assert.ok(exact.length > 0);
    assert.deepEqual(listClose(request, watch, 0.002, 0), exact);
  });

  test.each([8, 16])("pair drift skips stationary patches beside a moving point among %i layers", (far) => {
    const { one, state, own } = foldedPair(far);
    const way = 0.002;
    // Align the far triangles so every pair has a separating vertical
    // direction, including the three pairs of parallel edges.
    const parallel = state.places.slice();
    for (let i = 18; i < parallel.length; ++i)
      if (i % 3 !== 2) parallel[i] = state.places[i % 9]!;
    const given = {
      one, meshes: own, radii: state.swept!.radii, glues: state.swept!.glues,
      sweep: { before: parallel }, from: state,
    };
    const first = createCloseCollector(given, way);
    const watch = searchMeshes(one, own, parallel, 0.04, first);
    assert.deepEqual(first.close, listClose(given, watch, way));
    const { apart, ...global } = watch;
    const total = (watch.corners.length + watch.edges.length) / 2;
    assert.ok(apart && apart.words.length <= Math.ceil(total / 32));
    const moved = parallel.slice();
    moved[20] = 0.003;
    const request = { ...given, sweep: { before: moved } };
    const control = listClose(request, watch, way);
    assert.ok(control.some(({ points }) => points.includes(6)));

    // Snapshot comparisons read one coordinate from each array. A distance
    // query reads additional current coordinates before the next pair starts.
    function count(source: typeof watch, travel = way, radii = given.radii, before = moved, drift = 0.028) {
      const saved = watchDistances(source.places);
      const current = watchDistances(before);
      const queries = { facets: 0, edges: 0 };
      let kind: keyof typeof queries = "facets";
      let previous = 0;
      let visits = 0;
      function finish(): void {
        const reads = current.total() - saved.total();
        if (reads > previous) ++queries[kind];
        previous = reads;
      }
      const pairs = (values: Uint32Array, type: keyof typeof queries) => new Proxy(values, {
        get(target, key) {
          if (typeof key === "string" && Number(key) % 2 === 0) {
            finish();
            kind = type;
            ++visits;
          }
          return Reflect.get(target, key, target);
        },
      });
      const actual = listClose({ ...given, radii, sweep: { before: current.seen } }, {
        ...source, places: saved.seen,
        corners: pairs(source.corners, "facets"), edges: pairs(source.edges, "edges"),
      }, travel, drift);
      finish();
      assert.deepEqual(actual, listClose({ ...request, radii, sweep: { before } }, watch, travel));
      assert.ok(saved.total() <= 12 * visits);
      return { visits, queries, reads: current.total() + saved.total() };
    }
    const baseline = count(global);
    const local = count(watch);
    assert.deepEqual(baseline.queries, {
      facets: watch.corners.length / 2, edges: watch.edges.length / 2,
    });
    assert.equal(local.visits, total);
    // Only the near and edited triangles need distances. Each has at
    // most six point/face and nine edge/edge pairs with the first sheet.
    assert.ok(local.queries.facets <= 12 && baseline.queries.facets > 12);
    assert.ok(local.queries.edges <= 18 && baseline.queries.edges > 18);
    assert.ok(local.reads < baseline.reads);
    const tied = {
      ...watch, cornerGaps: watch.cornerGaps!.map(() => 2 * way),
      edgeGaps: watch.edgeGaps!.map(() => 2 * way),
    };
    assert.deepEqual(count(tied).queries, baseline.queries);
    assert.deepEqual(count(watch, way + Number.EPSILON).queries, baseline.queries);
    assert.deepEqual(count(watch, way, given.radii.map((r) => r / 2)).queries, baseline.queries);
    assert.deepEqual(count(watch, way, given.radii, moved, Number.MAX_VALUE), baseline);
    const shifted = moved.map((x) => x + 5);
    const widespread = count(watch, way, given.radii, shifted);
    assert.deepEqual(widespread.queries, baseline.queries);
    // All x values changed. The first comparison suffices for every pair.
    assert.ok(widespread.reads <= count(global, way, given.radii, shifted).reads + 2 * total);
    assert.deepEqual(count(watch), local);
  });

  test("pair drift preserves folded edges, cut lips and cords", () => {
    for (const cord of [false, true]) {
      const { one, state, own, places } = foldedPair(8, cord);
      const given = {
        one, meshes: own, radii: state.swept!.radii, glues: state.swept!.glues,
        sweep: { before: places }, from: state,
      };
      const watch = searchMeshes(one, own, places, 0.04, createCloseCollector(given, 0.002));
      assert.ok(watch.edgeGaps!.includes(-Infinity));
      for (const before of [places, state.places, state.places.map((x) => x + 5)]) {
        for (const way of [0.002, 0.04]) {
          const request = {
            ...given, sweep: { before },
            from: { swept: { ...state.swept!, lips: [[0, 3]] as const } },
          };
          assert.deepEqual(listClose(request, watch, way, 0.03), listClose(request, watch, way));
        }
      }
    }
  });

  test("pair drift retains a crossing between almost parallel edges with clear endpoints", () => {
    // The long edges of the pinned and moving triangles approach at their
    // midpoints. Both ends miss the opposite edge by over 60 micrometres.
    const { one, state, own } = foldedPair();
    const apart = 3 / 262144;
    const slope = 1 / 16384;
    const way = 1 / 131072;
    const before = Float64Array.of(
      -64, 0, -apart, 64, 0, -apart, 0, 0, -1,
      -64, -slope, 0, 64, slope, 0, 0, 0, 1,
    );
    const radii = new Float64Array(6).fill(0.000001);
    const given = {
      one: { ...one, radii }, meshes: own, radii, glues: [],
      sweep: { before }, from: state,
    };
    const watch = searchMeshes(given.one, own, before, 0.0001, createCloseCollector(given, way));
    const close = listClose(given, watch, way, way);
    assert.deepEqual(close, listClose(given, watch, way));
    const crossing = close.find(({ own, points }) => own === 2 && points.join() === "0,1,3,4");
    assert.ok(crossing && crossing.shares.every((share) => Math.abs(share) === 0.5));
    const lightness = Float64Array.of(0, 0, 0, 1, 1, 1);
    for (const sign of [-1, 1]) {
      const places = before.slice();
      for (const i of [11, 14, 17]) places[i]! += sign * 2 * way;
      const { cut } = limitMoves({ places, before, lightness }, close);
      assert.equal(cut > 0, sign < 0);
      assert.ok((places[11]! + places[14]!) / 2 > -apart);
      assert.deepEqual(places.subarray(0, 9), before.subarray(0, 9));
    }
  });

  test("pair drift keeps the same final step after a fast layer moves across a pinned one", () => {
    const { one, state, own } = foldedPair(8);
    const dt = 1 / 960;
    const speed = state.speeds.slice();
    for (const i of [11, 14, 17]) speed[i] = -200;
    const before = { ...state, speeds: speed };
    const lightness = own.lightness.slice();
    lightness.fill(0, 0, 3);
    const span = { ...prepareSpan(one, 0, 1, state), meshes: { ...own, lightness } };
    const run = (watch: ILooseWatch | null) => {
      const budget = { left: 1e9 };
      const report = one.report.open();
      const result = sweepMeshes({ ...one, report }, span, before, makeDummyStep(before, dt, dt),
        0, watch, budget, false);
      return { ...result, budget, findings: report.findings };
    };
    const first = run(null);
    const watch = first.watch!;
    const { watch: kept, ...actual } = run(watch);
    assert.equal(kept, watch);
    const { apart: _apart, cornerGaps: _corners, edgeGaps: _edges, ...all } = watch;
    const { watch: cold, ...expected } = run(all);
    assert.equal(cold!.places, watch.places);
    assert.deepEqual(actual, expected);
    assert.ok(actual.step.state.places[11]! > actual.step.state.places[2]!);
  });

  test("pair drift keeps the moving sphere witness and the next resumed step", () => {
    const { one, state } = foldedPair(8, false, true);
    const span = prepareSpan(one, 0, 1, state);
    const dt = 1 / 960;
    const run = (before: typeof state, watch: ILooseWatch | null, begin: number) => {
      const report = one.report.open();
      const budget = { left: 1e9 };
      const result = sweepMeshes({ ...one, report }, span, before, makeDummyStep(before, begin + dt, dt),
        begin, watch, budget, false);
      return { ...result, budget, findings: report.findings };
    };
    // A single outlying patch broadens the global bound over all the still
    // patches. The sphere touches the near layer during the first tick.
    const speeds = state.speeds.slice();
    for (let i = speeds.length - 7; i < speeds.length; i += 3) speeds[i] = 0.009 / dt;
    const first = run({ ...state, speeds }, null, 0);
    const watch = first.watch!;
    assert.ok(watch.apart && watch.apart.radii === state.swept!.radii);
    const places = state.places.slice();
    for (let i = places.length - 7; i < places.length; i += 3) places[i]! += 0.012;
    const changed = { ...state, places, speeds: speeds.map((v) => 0.75 * v) };
    const { apart: _apart, cornerGaps: _corners, edgeGaps: _edges, ...all } = watch;
    const plain = { ...all, room: structuredClone(watch.room) };
    const { watch: kept, ...actual } = run(changed, watch, 0);
    const { watch: full, ...expected } = run(changed, plain, 0);
    assert.equal(kept, watch);
    assert.equal(full, plain);
    assert.ok(actual.step.touches.some(({ load }) => load.statement === 2));
    assert.deepEqual(actual, expected);
    assert.deepEqual(kept.room, full.room);
    const { watch: resumed, ...later } = run(actual.step.state, kept, dt);
    const { watch: control, ...reference } = run(expected.step.state, full, dt);
    assert.deepEqual(later, reference);
    assert.deepEqual(resumed!.room, control!.room);
  });

  test("Rank #6: fresh searchMeshes streams first close pass in N calls (not 2N), evaluates folded edges once, and reused watch recomputes", (): void => {
    const { one, state, own, places } = foldedPair();
    const way: number = 0.002;
    const slack: number = 0.02;
    const given = {
      one,
      meshes: own,
      radii: state.swept!.radii,
      glues: state.swept!.glues,
      sweep: { before: places },
      from: { swept: state.swept },
    };

    const streaming = watchDistances(places, one.meshes!);
    const collector = createCloseCollector(given, way);
    const streamedWatch = searchMeshes(one, own, streaming.seen, slack, collector);
    const { facets: streamedFacetCalls, edges: streamedEdgeCalls } = streaming.count();
    const cold = watchDistances(places, one.meshes!);
    const coldWatch = searchMeshes(one, own, cold.seen, slack);
    const { facets: coldSearchFacetCalls, edges: coldSearchEdgeCalls } = cold.count();
    const listing = watchDistances(places);
    let request = 0;
    const coldClose = listClose({
      ...given,
      // The distance pass and the collector receive exactly the same
      // positions. Only the former measures nearest features.
      get sweep() { return { before: ++request === 1 ? listing.seen : places }; },
    }, coldWatch, way);
    const { facets: coldListFacetCalls, edges: coldListEdgeCalls } = listing.count();

    assert.deepEqual(streamedWatch.corners, coldWatch.corners);
    assert.deepEqual(streamedWatch.edges, coldWatch.edges);
    assert.deepEqual(collector.close, coldClose);
    const acceptedCorners: number = streamedWatch.corners.length / 2;
    const acceptedEdges: number = streamedWatch.edges.length / 2;
    assert.ok(acceptedCorners > 0 && acceptedEdges > 0);
    // Streamed pass eliminates the entire second nearestOnFacet pass over accepted corners (N instead of 2N).
    assert.equal(streamedFacetCalls, coldSearchFacetCalls);
    assert.equal(coldListFacetCalls, acceptedCorners);
    // Folded infinite-reach edge pairs evaluate once during streamed pass (vs 0 in cold search + 1 in cold listClose);
    // finite accepted edge pairs evaluate once (saving 1 nearestShares call each vs 2N cold).
    const foldedEvaluated: number = streamedEdgeCalls - coldSearchEdgeCalls;
    const finiteAcceptedEdges: number = (coldSearchEdgeCalls + coldListEdgeCalls) - streamedEdgeCalls;
    assert.ok(foldedEvaluated > 0, "folded infinite-reach edge must evaluate once in streamed pass");
    assert.ok(finiteAcceptedEdges > 0, "finite accepted edges must save 1 nearestShares call each");
    assert.equal(foldedEvaluated + finiteAcceptedEdges, acceptedEdges);

    // A list without a certified drift still recomputes every distance.
    const movedPlaces: Float64Array = places.slice();
    for (let pt: number = 3; pt < 6; ++pt) movedPlaces[3 * pt + 2]! += 0.001;
    const reusedClose = listClose({ ...given, sweep: { before: movedPlaces } }, streamedWatch, way);
    assert.ok(reusedClose.length > 0);
    assert.notDeepEqual(reusedClose, collector.close);
  });

  test("Rank #9: prepares thread coefficients once per unchanged shape, runs K wear reductions per sweep, and matches cold wear residuals", (): void => {
    const dt: number = 1 / 960;
    const sheet: IAutoMovieRigLooseSheet = {
      type: "sheet",
      id: "cloth",
      rest: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0, 0.1, 0, 0.1, 0.1, 0),
      triangles: Uint32Array.of(0, 1, 2, 1, 3, 2),
      flat: Float64Array.of(0, 0, 0.1, 0, 0, 0.1, 0.1, 0, 0.1, 0.1, 0, 0.1),
      thread: Float64Array.of(1, 0, 0, 1, 0, 0),
      thickness: 0.002,
      density: 0.2,
      stretch: 800,
      across: 400,
      shear: 50,
      bend: 0,
      damping: 0,
      material: "linen",
      fixed: [{ link: "root", points: Uint32Array.of(0, 1) }],
    };
    const rig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "r", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen", friction: 0.4, restitution: 0 }], loose: [sheet] },
      digest: "r",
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
    const buildCase = () => {
      const one = prepareLoose(createFindingReport("rank9-thread"), {
        bodies: [{
          body: 0,
          rig,
          loose: [0],
          shape: [],
          pieces: { body: 0, interval: always, holder: -1, place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
        }],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: stillCurve("place", [0, 0, 0]), attitude: stillCurve("attitude", [0, 0, 0, 1]) } }],
        holds: [{
          statement: 5,
          during: always,
          a: { type: "points", body: 0, part: 0, points: Uint32Array.of(2), weights: Float64Array.of(1) },
          b: { type: "link", body: 9, link: 0, at: { position: { x: 0, y: 0.15, z: 0 }, rotation: still } },
          directions: Float64Array.of(0, 1, 0),
          turns: false,
          breaks: null,
        }],
        contacts: [],
        changes: [],
        laws: [],
        gravity: zero,
        tolerance: { distance: 1e-4, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 0.1 },
        start: [{ part: { body: 0, link: null, loose: 0 }, places: sheet.rest.slice(), speeds: new Float64Array(12), rest: null, memory: new Float64Array(0) }],
        most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan(one, 0, 0.1, state);
      return { one, span, state };
    };

    const cached = buildCase();
    const threadCount: number = cached.span.meshes!.shape(0).sheets[0]!.threads.length;
    assert.ok(threadCount > 0);
    const counts = watchThreads(cached.span.meshes!);
    const instrumentedSpan = cached.span;

    // First sweep on held orthotropic sheet: K coefficient builds, K wear reductions.
    const sweep1 = sweepMeshes(cached.one, instrumentedSpan, cached.state, makeDummyStep(cached.state, dt, dt), 0, null, { left: 1e9 }, false);
    assert.equal(counts.built, threadCount);
    assert.equal(counts.worn, threadCount);

    // Second sweep on unchanged shape: 0 new coefficient builds, K wear reductions.
    const sweep2 = sweepMeshes(cached.one, instrumentedSpan, sweep1.step.state, makeDummyStep(sweep1.step.state, 2 * dt, dt), dt, sweep1.watch, { left: 1e9 }, false);
    assert.equal(counts.built, threadCount, "second sweep on unchanged shape must build 0 new thread coefficients");
    assert.equal(counts.worn, 2 * threadCount, "second sweep must run K wear reductions");

    // Force a plastic wear change and compare cached sweep against a fresh uncached span bit-for-bit.
    const wornWear: Float64Array = sweep2.step.state.swept!.wear.map((_, k) => 0.015 * ((k % 3) + 1));
    const wornState = {
      ...sweep2.step.state,
      swept: { ...sweep2.step.state.swept!, wear: wornWear },
    };
    const sweep3Cached = sweepMeshes(cached.one, instrumentedSpan, wornState, makeDummyStep(wornState, 3 * dt, dt), 2 * dt, sweep2.watch, { left: 1e9 }, false);
    const cold = buildCase();
    const coldSpan = cold.span;
    const sweep3Cold = sweepMeshes(cold.one, coldSpan, wornState, makeDummyStep(wornState, 3 * dt, dt), 2 * dt, sweep2.watch, { left: 1e9 }, false);
    assert.equal(counts.built, threadCount);
    assert.equal(counts.worn, 3 * threadCount);
    const own = instrumentedSpan.meshes!;
    const previous = own.shape(3 * dt);
    const fresh = { ...previous, sheets: previous.sheets.map((now) => ({ ...now })) };
    const changed = sweepMeshes(cached.one, {
      ...instrumentedSpan, meshes: { ...own, shape: () => fresh },
    }, wornState, makeDummyStep(wornState, 3 * dt, dt), 2 * dt, sweep2.watch, { left: 1e9 }, false);
    assert.equal(counts.built, 2 * threadCount);
    assert.equal(counts.worn, 4 * threadCount);
    assert.deepEqual(changed.step.state.places, sweep3Cold.step.state.places);
    assert.equal(Object.is(sweep3Cached.step.missed, sweep3Cold.step.missed), true);
    for (let i: number = 0; i < sweep3Cached.step.state.places.length; ++i)
      assert.equal(Object.is(sweep3Cached.step.state.places[i], sweep3Cold.step.state.places[i]), true);
  });

  test("W50: searchMeshes builds per-matter trees and skips uncrossed bystander matters completely", (): void => {
    const makeGridSheet = (id: string, y: number, cols: number, rows: number): IAutoMovieRigLooseSheet => {
      const rest: number[] = [];
      const triangles: number[] = [];
      for (let r: number = 0; r <= rows; ++r)
        for (let c: number = 0; c <= cols; ++c)
          rest.push(c * 0.1, y, r * 0.1);
      for (let r: number = 0; r < rows; ++r)
        for (let c: number = 0; c < cols; ++c) {
          const i: number = r * (cols + 1) + c;
          triangles.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1);
        }
      return {
        type: "sheet",
        id,
        triangles: Uint32Array.from(triangles),
        thickness: 0.01,
        density: 0.2,
        stretch: 1000,
        shear: 500,
        bend: 1e-5,
        material: "linen",
        damping: 0.1,
        rest: Float64Array.from(rest),
        fixed: [],
      };
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "multi",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "linen", friction: 0.5, restitution: 0 }],
        loose: [
          makeGridSheet("s0", 0, 1, 1),
          makeGridSheet("s1", 0.005, 1, 1),
          makeGridSheet("bystander", 0.002, 6, 6),
        ],
      },
      digest: "multi",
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
    const one = prepareLoose(createFindingReport("w50-search"), {
      bodies: [{
        body: 0,
        rig,
        loose: [0, 1, 2],
        shape: [],
        pieces: {
          body: 0,
          interval: always,
          holder: -1,
          place: stillCurve("place", [0, 0, 0]),
          attitude: stillCurve("attitude", [0, 0, 0, 1]),
          coordinates: [],
          still: new Float64Array(0),
        },
      }],
      led: [],
      holds: [],
      // Only s0 and s1 cross; bystander (matter 2) passes freely with both.
      contacts: [
        {
          statement: 1,
          during: always,
          a: [{ body: 0, link: null, loose: 0 }],
          b: [{ body: 0, link: null, loose: 1 }],
          response: { friction: 0.5, restitution: 0, stated: true, compliance: null },
          resists: null,
          breaks: null,
        },
        {
          statement: 2,
          during: always,
          a: [{ body: 0, link: null, loose: 0 }],
          b: [{ body: 0, link: null, loose: 2 }],
          response: "passes",
          resists: 0,
          breaks: null,
        },
        {
          statement: 3,
          during: always,
          a: [{ body: 0, link: null, loose: 1 }],
          b: [{ body: 0, link: null, loose: 2 }],
          response: "passes",
          resists: 0,
          breaks: null,
        },
      ],
      changes: [],
      laws: [],
      gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 / 60 },
      start: [],
      most: 1e9,
    });
    const state = createState(one, layStart(one, 0), 0, one.rest);
    const span = prepareSpan(one, 0, 1 / 60, state);
    const own = span.meshes!;
    const bystanderStart: number = 3 * one.matters[2]!.first;
    let bystanderReads: number = 0;
    const watchedPlaces = new Proxy(state.places, {
      get(target, prop) {
        if (prop === "slice") return target.slice.bind(target);
        if (typeof prop === "string" && /^\d+$/.test(prop)) {
          if (Number(prop) >= bystanderStart) ++bystanderReads;
        }
        return Reflect.get(target, prop, target);
      },
    });
    const watch = searchMeshes(one, own, watchedPlaces, 0.02);
    assert.equal(bystanderReads, 0, `W50: uncrossed bystander vertices must never be read, got ${bystanderReads}`);
    assert.ok(watch.corners.length > 0 && watch.edges.length > 0, "active s0-s1 pairs must still be found");

    // Positive control: adding bystander (matter 2) to crosses reads bystander vertices and finds pairs against it.
    const expandedCrosses = new Map(own.crosses);
    const rule01 = [...own.crosses.values()][0]!;
    expandedCrosses.set(0 * one.matters.length + 2, { ...rule01, first: 0, second: 2 });
    bystanderReads = 0;
    const watchWithBystander = searchMeshes(one, { crosses: expandedCrosses }, watchedPlaces, 0.02);
    assert.ok(bystanderReads > 0, "positive control: crossed bystander must be read");
    assert.ok(watchWithBystander.corners.length > watch.corners.length);
  });
});

/** Count prepared material rows and actual reads of their area totals by wear reduction. */
function watchThreads(meshes: ILooseMeshSpan) {
  const count = { built: 0, worn: 0 };
  const slots = meshes.sheetMatterCache;
  let slot = slots[0];
  Object.defineProperty(slots, 0, {
    get: () => slot,
    set: (value: typeof slot) => {
      slot = value;
      if (!value) return;
      for (const thread of value.prepared.threads) {
        if (!thread) continue;
        ++count.built;
        const { wholes } = thread;
        Object.defineProperty(thread, "wholes", {
          get() { ++count.worn; return wholes; },
        });
      }
    },
  });
  return count;
}

/**
 * Count the coordinates actually consumed by a distance search. Four
 * successive xyz triples locate a point and triangle. A segment pair
 * reads both endpoints of each segment in axis pairs. A separate
 * nearestShares control checks each of the twelve indices once.
 * The box pass reads the same coordinates in axis order, except for
 * one xyz triple per point. Exclude its work before counting distances.
 */
function watchDistances(places: Float64Array, boxes?: NonNullable<ILooseCase["meshes"]>) {
  let copied: number = 0;
  let reads = 0;
  let triples = 0;
  let before = -1;
  let last = -1;
  const seen = new Proxy(places, {
    get(source, key) {
      if (key === "slice") return (start?: number, end?: number): Float64Array => {
        const copy: Float64Array = source.slice(start, end);
        copied += copy.byteLength;
        return copy;
      };
      if (typeof key === "string" && Number.isInteger(Number(key))) {
        ++reads;
        const axis = Number(key) % 3;
        if (before === 0 && last === 1 && axis === 2) ++triples;
        before = last;
        last = axis;
      }
      return Reflect.get(source, key, source);
    },
  });
  return {
    seen,
    copied: (): number => copied,
    total: () => reads,
    count() {
      const points = boxes?.points.length ?? 0;
      let bounds = 3 * points;
      if (boxes) {
        bounds += 6 * boxes.facets.length;
        for (let edge = 0; edge < boxes.edges.length; edge += 2) {
          const a = 3 * boxes.edges[edge]!;
          const b = 3 * boxes.edges[edge + 1]!;
          // Twelve coordinates for bounds and up to three pairs for a collapsed edge.
          bounds += 14;
          if (places[a] === places[b]) {
            bounds += 2;
            if (places[a + 1] === places[b + 1]) bounds += 2;
          }
        }
      }
      const facets = (triples - points) / 4;
      const edges = (reads - bounds - 12 * facets) / 12;
      assert.ok(Number.isInteger(facets) && facets >= 0);
      assert.ok(Number.isInteger(edges) && edges >= 0);
      return { facets, edges };
    },
  };
}

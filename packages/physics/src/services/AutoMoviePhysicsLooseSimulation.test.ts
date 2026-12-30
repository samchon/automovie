import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

describe("Parts that move by their own mechanics", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 }, zero = { x: 0, y: 0, z: 0 };
  const interval = { start: 0, end: 2 };
  const curve = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[] = []): IAutoMovieStagedCurve => ({
    kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 2), coefficients: Float64Array.from(values.flatMap((value, index) => [value, rates[index] ?? 0, 0, 0])),
  });
  const rig = (declared: Omit<IAutoMovieRig, "type" | "id" | "location">): IAutoMovieResolvedRig => ({
    rig: { type: "rig", id: "one", ...declared }, digest: "one",
    links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
    coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: 1,
  });
  const simulate = (props: Pick<AutoMoviePhysicsLooseSimulation.IProps, "bodies"> & Partial<AutoMoviePhysicsLooseSimulation.IProps>): AutoMoviePhysicsLooseSimulation.ISimulated => {
    const simulated = AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval, start: "settled", most: 1e9, ...props,
    });
    assert.ok(simulated.success);
    return simulated.value;
  };
  const cord = (speed: number): AutoMoviePhysicsLooseSimulation.IBody => ({
    body: 0, loose: [0], shape: [],
    rig: rig({
      links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }],
      loose: [{
        type: "cord", id: "rope", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0, material: "hemp", damping: 0.5,
        rest: Float64Array.from({ length: 33 }, (_, index) => (index % 3 === 0 ? index / 30 : 0)), fixed: [{ link: "root", points: Uint32Array.of(0) }],
      }],
    }),
    pieces: {
      body: 0, interval, holder: -1, place: curve("place", [0, 3, 0], [speed, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0),
    },
  });
  const last = (simulated: AutoMoviePhysicsLooseSimulation.ISimulated): readonly number[] => [...simulated.loose[0]?.[0]?.places.slice(-3) ?? []];

  test("a cord hangs straight down at its length", (): void => {
    const result = simulate({ bodies: [cord(0)] });
    const [x, y, z] = last(result);
    const root = result.loose[0]![0]!.places;
    assert.ok(Math.abs(x) < 0.005 && Math.abs(z) < 0.005);
    assert.ok(Math.abs(root[1]! - y - 1) < 0.005);
  });

  test("a request that goes on gives what one long request gives", (): void => {
    const whole = simulate({ bodies: [cord(1)] });
    const first = simulate({ bodies: [cord(1)], interval: { start: 0, end: 1 } });
    const second = simulate({ bodies: [cord(1)], interval: { start: 1, end: 2 }, start: first.end });
    assert.deepEqual(last(second), last(whole));
  });

  test("restores simulated loose motion and findings after editing and undoing speed", (): void => {
    const body = cord(0);
    const props = {
      bodies: [body], led: [], holds: [], contacts: [], changes: [], laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 0.5 }, start: "settled" as const, most: 1e9,
    };
    const first = AutoMoviePhysicsLooseSimulation.simulate(props);
    assert.ok(first.success);
    for (const speed of [1, 0]) {
      body.pieces!.place!.coefficients[1] = speed;
      const measured = AutoMoviePhysicsLooseSimulation.simulate(props);
      const fresh = AutoMoviePhysicsLooseSimulation.simulate({
        ...props,
        bodies: [cord(speed)],
      });
      assert.deepEqual(measured, fresh);
      if (speed === 0) assert.deepEqual(measured, first);
      else assert.notDeepEqual(last(measured.value), last(first.value));
    }
  });

  test("a sheet that is cut from side to side lets its lower half fall", (): void => {
    const cut = simulate({
      bodies: [{
        body: 0, loose: [0], shape: [], pieces: {
          body: 0, interval, holder: -1, place: curve("place", [0, 3, 0]), attitude: curve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0),
        },
        rig: rig({
          links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "linen" }],
          loose: [{
            type: "sheet", id: "cloth", triangles: Uint32Array.of(0, 1, 2, 2, 1, 3), thickness: 0.001, density: 0.2, stretch: 5000, shear: 2500, bend: 1e-5, material: "linen", damping: 0.5,
            rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, -1, 0, 1, -1, 0), fixed: [{ link: "root", points: Uint32Array.of(0, 1) }],
          }],
        }),
      }],
      changes: [{ type: "cut", statement: 0, part: { body: 0, link: null, loose: 0 }, path: Float64Array.of(-0.1, -0.5, 0, 1.1, -0.5, 0), seconds: Float64Array.of(0.5, 0.6) }],
    }).loose[0] ?? [];
    // A block states origins and triangles only where they are new.
    const made = cut.filter((one) => one.from && one.cells).at(-1), block = cut.at(-1);
    assert.ok(made?.from && made.cells && block);
    assert.ok(made.points > 4 && made.cells.length > 6);
    assert.ok(made.cells.every((point) => point < made.points));
    assert.equal(made.from.points.length, 3 * made.points);
    const heights = Array.from({ length: block.points }, (_, point) => block.places[block.places.length - 3 * block.points + 3 * point + 1]);
    assert.ok(Math.max(...heights) - Math.min(...heights) > 2);
  });

  test("a cube comes to rest on a plate", (): void => {
    const solid = { kind: "box" as const, id: "cube", material: "wood", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: { position: zero, rotation: still } };
    const { pieces: [free], loads } = simulate({
      bodies: [{
        body: 0, loose: [], pieces: null, shape: [{ second: 0, centre: zero, inertia: Float64Array.of(0.01, 0.01, 0.01, 0, 0, 0), inner: zero }],
        rig: rig({ links: [{ id: "root", mass: { mass: 1, centre: zero, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: zero }, solids: [solid] }], materials: [{ id: "wood", friction: 0.5, restitution: 0 }] }),
      }],
      led: [{
        body: 1, link: 0, material: { id: "stone", friction: 0.5, restitution: 0 }, solid: { ...solid, id: "plate", halfExtents: { x: 2, y: 0.5, z: 2 } },
        move: { place: curve("place", [0, -0.5, 0]), attitude: curve("attitude", [0, 0, 0, 1]) },
      }],
      start: [{ part: { body: 0, link: null, loose: null }, places: Float64Array.of(0, 0.4, 0, 0, 0, 0, 1), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) }],
    });
    const place = free?.place;
    assert.ok(place);
    const piece: number = place.times.length - 2;
    const u: number = 2 - (place.times[piece] ?? 0);
    const [k0 = 0, k1 = 0, k2 = 0, k3 = 0] = place.coefficients.subarray(4 * (3 * piece + 1), 4 * (3 * piece + 1) + 4);
    assert.ok(Math.abs(k0 + u * (k1 + u * (k2 + u * k3)) - 0.1) < 0.002);
    assert.ok(loads.some((load) => load.body === 1));
  });

  test("rescales rigid bodies, cords, sheets, and strands consistently under length, mass, and time units", (): void => {
    const run = (sL: number, sM: number, sT: number) => {
      const span = { start: 0, end: 0.5 * sT };
      const gScale: number = sL / (sT * sT);
      const flat = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve => ({
        kind,
        width: values.length as 1 | 3 | 4,
        times: Float64Array.of(span.start, span.end),
        coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
      });
      const tol = { distance: 0.001 * sL, angle: 0.1, time: 0.001 * sT };
      const gravity = { x: 0, y: -9.81 * gScale, z: 0 };

      // 1. Rigid body falling freely.
      const rigidSolid = { kind: "box" as const, id: "cube", material: "wood", halfExtents: { x: 0.1 * sL, y: 0.1 * sL, z: 0.1 * sL }, transform: { position: zero, rotation: still } };
      const iVal: number = 0.01 * sM * sL * sL;
      const rigidRes = simulate({
        interval: span,
        gravity,
        tolerance: tol,
        bodies: [{
          body: 0, loose: [], pieces: null,
          shape: [{ second: 0, centre: zero, inertia: Float64Array.of(iVal, iVal, iVal, 0, 0, 0), inner: zero }],
          rig: rig({ links: [{ id: "root", mass: { mass: sM, centre: zero, moments: { x: iVal, y: iVal, z: iVal }, products: zero }, solids: [rigidSolid] }], materials: [{ id: "wood", friction: 0.5, restitution: 0 }] }),
        }],
        start: [{ part: { body: 0, link: null, loose: null }, places: Float64Array.of(0, 2 * sL, 0, 0, 0, 0, 1), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) }],
      });
      const rigidPlace = rigidRes.pieces[0]?.place;
      assert.ok(rigidPlace);
      const lastIdx: number = rigidPlace.times.length - 2;
      const dt: number = span.end - (rigidPlace.times[lastIdx] ?? 0);
      const [c0 = 0, c1 = 0, c2 = 0, c3 = 0] = rigidPlace.coefficients.subarray(4 * (3 * lastIdx + 1), 4 * (3 * lastIdx + 1) + 4);
      const rigidY: number = c0 + dt * (c1 + dt * (c2 + dt * c3));

      // 2. Cord swinging from horizontal rest under scaled gravity.
      const cordRest = Float64Array.from({ length: 15 }, (_, idx) => (idx % 3 === 0 ? (idx / 12) * sL : 0));
      const cordWorld = Float64Array.from(cordRest, (v, idx) => (idx % 3 === 1 ? v + 3 * sL : v));
      const cordRes = simulate({
        interval: span,
        gravity,
        tolerance: tol,
        bodies: [{
          body: 0, loose: [0], shape: [],
          rig: rig({
            links: [{ id: "root", mass: null, solids: [] }],
            materials: [{ id: "hemp" }],
            loose: [{
              type: "cord", id: "rope", closed: false, radius: 0.01 * sL, density: 0.2 * (sM / sL),
              stretch: null, bend: 0, twist: 0, material: "hemp", damping: 0,
              rest: cordRest,
              fixed: [{ link: "root", points: Uint32Array.of(0) }],
            }],
          }),
          pieces: { body: 0, interval: span, holder: -1, place: flat("place", [0, 3 * sL, 0]), attitude: flat("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
        }],
        start: [{ part: { body: 0, link: null, loose: 0 }, places: cordWorld, speeds: new Float64Array(15), rest: null, memory: new Float64Array(0) }],
      });
      const cordEnd = cordRes.loose[0]?.[0]?.places.slice(-3);
      assert.ok(cordEnd);

      // 3. Sheet swinging from horizontal rest pinned at one edge.
      const sheetRest = Float64Array.of(0, 0, 0, sL, 0, 0, 0, 0, sL, sL, 0, sL);
      const sheetWorld = Float64Array.from(sheetRest, (v, idx) => (idx % 3 === 1 ? v + 3 * sL : v));
      const sheetRes = simulate({
        interval: span,
        gravity,
        tolerance: tol,
        bodies: [{
          body: 0, loose: [0], shape: [],
          rig: rig({
            links: [{ id: "root", mass: null, solids: [] }],
            materials: [{ id: "linen" }],
            loose: [{
              type: "sheet", id: "cloth", triangles: Uint32Array.of(0, 1, 2, 2, 1, 3),
              thickness: 0.001 * sL, density: 0.2 * (sM / (sL * sL)),
              stretch: 5000 * (sM / (sT * sT)), shear: 2500 * (sM / (sT * sT)), bend: 1e-5 * (sM * sL * sL / (sT * sT)),
              material: "linen", damping: 0,
              rest: sheetRest,
              fixed: [{ link: "root", points: Uint32Array.of(0, 1) }],
            }],
          }),
          pieces: { body: 0, interval: span, holder: -1, place: flat("place", [0, 3 * sL, 0]), attitude: flat("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
        }],
        start: [{ part: { body: 0, link: null, loose: 0 }, places: sheetWorld, speeds: new Float64Array(12), rest: null, memory: new Float64Array(0) }],
      });
      const sheetEnd = sheetRes.loose[0]?.[0]?.places.slice(-3);
      assert.ok(sheetEnd);

      // 4. Strand tethering a free rigid body to a world anchor.
      const strandRes = simulate({
        interval: span,
        gravity,
        tolerance: tol,
        bodies: [{
          body: 0, loose: [], pieces: null, shape: [],
          rig: rig({ links: [{ id: "root", mass: { mass: sM, centre: zero, moments: { x: iVal, y: iVal, z: iVal }, products: zero }, solids: [] }], materials: [] }),
        }],
        led: [{ body: 9, link: 0, solid: null, material: null, move: { place: flat("place", [0, 0, 0]), attitude: flat("attitude", [0, 0, 0, 1]) } }],
        strands: [{
          statement: 3, during: span,
          a: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
          b: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          over: [], length: flat("scalar", [1 * sL]), breaks: null,
        }],
        start: [{ part: { body: 0, link: null, loose: null }, places: Float64Array.of(1 * sL, 0, 0, 0, 0, 0, 1), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) }],
      });
      const strandPlace = strandRes.pieces[0]?.place;
      assert.ok(strandPlace);
      const sLast: number = strandPlace.times.length - 2;
      const sDt: number = span.end - (strandPlace.times[sLast] ?? 0);
      const [sx0 = 0, sx1 = 0, sx2 = 0, sx3 = 0] = strandPlace.coefficients.subarray(4 * (3 * sLast), 4 * (3 * sLast) + 4);
      const [sy0 = 0, sy1 = 0, sy2 = 0, sy3 = 0] = strandPlace.coefficients.subarray(4 * (3 * sLast + 1), 4 * (3 * sLast + 1) + 4);
      return {
        rigidY: rigidY / sL,
        cordY: cordEnd[1] / sL,
        sheetY: sheetEnd[1] / sL,
        strandX: (sx0 + sDt * (sx1 + sDt * (sx2 + sDt * sx3))) / sL,
        strandY: (sy0 + sDt * (sy1 + sDt * (sy2 + sDt * sy3))) / sL,
      };
    };

    const base = run(1, 1, 1);
    // Changing the length and mass units by binary factors preserves the
    // same step schedule. Compare each normalized position directly.
    const binary = run(4, 8, 1);
    for (const key of ["rigidY", "cordY", "sheetY", "strandX", "strandY"] as const)
      assert.ok(Math.abs(binary[key] - base[key]) <= 0.001, JSON.stringify({ base, binary }));
    const scaled = run(2, 5, 2);
    assert.ok(Math.abs(scaled.rigidY - base.rigidY) < 1e-3, `rigidY ${scaled.rigidY} vs ${base.rigidY}`);
    assert.ok(Math.abs(scaled.cordY - base.cordY) < 2e-2, `cordY ${scaled.cordY} vs ${base.cordY}`);
    assert.ok(Math.abs(scaled.sheetY - base.sheetY) < 2e-2, `sheetY ${scaled.sheetY} vs ${base.sheetY}`);
    assert.ok(Math.abs(scaled.strandX - base.strandX) < 5e-2, `strandX ${scaled.strandX} vs ${base.strandX}`);
    assert.ok(Math.abs(scaled.strandY - base.strandY) < 5e-2, `strandY ${scaled.strandY} vs ${base.strandY}`);
  });
});

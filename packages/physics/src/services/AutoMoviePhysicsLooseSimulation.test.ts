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
    rig: { type: "rig", id: "one", location: { file: "loose.ts", line: 1, column: 1 }, ...declared }, digest: "one",
    links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
    coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: 1,
  });
  const simulate = (props: Pick<AutoMoviePhysicsLooseSimulation.IProps, "bodies"> & Partial<AutoMoviePhysicsLooseSimulation.IProps>): AutoMoviePhysicsLooseSimulation.ISimulated => {
    const simulated = AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], outside: [null], laws: [], gravity: { x: 0, y: -9.81, z: 0 },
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
    const [x = NaN, y = NaN] = last(simulate({ bodies: [cord(0)] }));
    assert.ok(Math.abs(x) < 0.005 && Math.abs(Math.abs(y - (simulate({ bodies: [cord(0)] }).loose[0]?.[0]?.places[1] ?? 0)) - 1) < 0.005);
  });

  test("a request that goes on gives what one long request gives", (): void => {
    const whole = simulate({ bodies: [cord(1)] });
    const first = simulate({ bodies: [cord(1)], interval: { start: 0, end: 1 } });
    const second = simulate({ bodies: [cord(1)], interval: { start: 1, end: 2 }, start: first.end });
    assert.deepEqual(last(second), last(whole));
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
            type: "sheet", id: "cloth", triangles: Uint32Array.of(0, 1, 2, 2, 1, 3), thickness: 0.001, density: 0.2, stretch: 5000, shear: 5000, bend: 1e-5, material: "linen", damping: 0.5,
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
    const heights = Array.from({ length: block.points }, (_, point) => block.places[block.places.length - 3 * block.points + 3 * point + 1] ?? NaN);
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
});

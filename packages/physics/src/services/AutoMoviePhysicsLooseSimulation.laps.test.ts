import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type ISimulated = AutoMoviePhysicsLooseSimulation.ISimulated;
type IPlace = readonly [number, number, number];

describe("Cords that meet each other and that rebound", (): void => {
  const G: number = 9.81;
  const RADIUS: number = 0.01;
  const always = { start: -1, end: 100 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return { kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) };
  }
  const stands = { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]) };
  function row(count: number, from: IPlace, to: IPlace): readonly IPlace[] {
    return Array.from({ length: count + 1 }, (_, k): IPlace => {
      const share: number = k / count;
      return [from[0] + share * (to[0] - from[0]), from[1] + share * (to[1] - from[1]), from[2] + share * (to[2] - from[2])];
    });
  }
  /** Cords on bodies that stand in the origin, held at some of their points. */
  function bodies(...cords: readonly { readonly points: readonly IPlace[]; readonly fixed?: readonly number[]; readonly more?: Partial<IAutoMovieRigLooseCord> }[]): readonly AutoMoviePhysicsLooseSimulation.IBody[] {
    return cords.map(({ points, fixed = [], more }, body): AutoMoviePhysicsLooseSimulation.IBody => {
      const cord: IAutoMovieRigLooseCord = {
        type: "cord", id: "cord", closed: false, radius: RADIUS, density: 0.1, stretch: null, bend: 0, twist: 0, damping: 0.5, material: "hemp",
        rest: Float64Array.from(points.flat()), fixed: fixed.length > 0 ? [{ link: "root", points: Uint32Array.from(fixed) }] : [], ...more,
      };
      const rig: IAutoMovieResolvedRig = {
        rig: { type: "rig", id: "one", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp", friction: 0.4, restitution: 0 }], loose: [cord] },
        digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
        coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
      };
      return { body, loose: [0], shape: [], rig, pieces: { body, interval: { start: 0, end: 100 }, holder: -1, ...stands, coordinates: [], still: new Float64Array(0) } };
    });
  }
  function simulate(props: Pick<IProps, "bodies"> & Partial<IProps>): ISimulated {
    const read = AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -G, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 1 }, most: 1e12, ...props,
      start: props.start ?? props.bodies.map(({ body, rig }) => {
        const [cord] = rig.rig.loose!;
        assert.ok(cord.type === "cord");
        return { part: { body, link: null, loose: 0 }, places: cord.rest, speeds: new Float64Array(cord.rest.length), rest: null, memory: new Float64Array(0) };
      }),
    });
    assert.ok(read.success, read.success ? "" : read.errors.map(({ reason }) => reason).join(" "));
    return read.value;
  }
  /** Where a point of a body is at the end. */
  function placeOf({ end }: ISimulated, body: number, point: number): IPlace {
    const places = end.find(({ part }) => part.body === body)!.places;
    return [places[3 * point]!, places[3 * point + 1]!, places[3 * point + 2]!];
  }
  /** Euclidean distance between two 3D line segments `a-b` and `c-d`, finite even for collapsed point-segment limits. */
  function segmentGap(a: IPlace, b: IPlace, c: IPlace, d: IPlace): number {
    const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const [vx, vy, vz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    const [wx, wy, wz] = [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
    const aa: number = ux * ux + uy * uy + uz * uz;
    const bb: number = vx * vx + vy * vy + vz * vz;
    if (aa === 0 && bb === 0) return Math.hypot(wx, wy, wz);
    if (bb === 0) {
      const s: number = Math.min(1, Math.max(0, -(ux * wx + uy * wy + uz * wz) / aa));
      return Math.hypot(wx + s * ux, wy + s * uy, wz + s * uz);
    }
    if (aa === 0) {
      const t: number = Math.min(1, Math.max(0, (vx * wx + vy * wy + vz * wz) / bb));
      return Math.hypot(wx - t * vx, wy - t * vy, wz - t * vz);
    }
    const ab: number = ux * vx + uy * vy + uz * vz;
    const aw: number = ux * wx + uy * wy + uz * wz;
    const bw: number = vx * wx + vy * wy + vz * wz;
    const det: number = aa * bb - ab * ab;
    let s: number = det > 0 ? Math.min(1, Math.max(0, (ab * bw - bb * aw) / det)) : 0;
    let t: number = (ab * s + bw) / bb;
    if (t < 0 || t > 1) {
      t = t < 0 ? 0 : 1;
      s = Math.min(1, Math.max(0, (t * ab - aw) / aa));
    }
    return Math.hypot(
      wx + s * ux - t * vx,
      wy + s * uy - t * vy,
      wz + s * uz - t * vz,
    );
  }
  /** Least distance between any segment of body `first` and any segment of body `second`. */
  function minCordGap(found: ISimulated, first: number, firstPieces: number, second: number, secondPieces: number): number {
    let least: number = Infinity;
    for (let i: number = 0; i < firstPieces; ++i) {
      const [a, b]: [IPlace, IPlace] = [placeOf(found, first, i), placeOf(found, first, i + 1)];
      for (let j: number = 0; j < secondPieces; ++j) {
        const gap: number = segmentGap(a, b, placeOf(found, second, j), placeOf(found, second, j + 1));
        assert.ok(Number.isFinite(gap), `non-finite segment gap at (${i}, ${j})`);
        if (gap < least) least = gap;
      }
    }
    return least;
  }
  function between(response: AutoMoviePhysicsLooseSimulation.IContact["response"], breaks: number | null = null): AutoMoviePhysicsLooseSimulation.IContact {
    return { statement: 4, during: always, resists: null, breaks, response, a: [{ body: 0, link: null, loose: 0 }], b: [{ body: 1, link: null, loose: 0 }] };
  }
  const line = { points: row(8, [-0.4, 0, 0], [0.4, 0, 0]), fixed: [0, 8] };
  const other = { points: row(8, [0.03, 0.05, -0.4], [0.03, 0.05, 0.4]) };

  test("a cord that falls across another one hangs on it, and one that passes falls on", (): void => {
    const lies: ISimulated = simulate({ bodies: bodies(line, other) });
    // The taut cord stays level, every segment stays outside radius 2 * RADIUS, and both middle segments rest on it.
    for (let point: number = 0; point <= 8; ++point)
      assert.ok(Math.abs(placeOf(lies, 0, point)[1]) < 1e-3, `line point ${point} at ${placeOf(lies, 0, point)[1]}`);
    const leastGap: number = minCordGap(lies, 0, 8, 1, 8);
    assert.ok(leastGap >= 2 * RADIUS - 1e-3, `clearance ${leastGap}`);
    const apex: IPlace = placeOf(lies, 1, 4);
    for (const neighbor of [3, 5]) {
      const side: IPlace = placeOf(lies, 1, neighbor);
      let segmentClearance: number = Infinity;
      for (let j: number = 0; j < 8; ++j)
        segmentClearance = Math.min(segmentClearance, segmentGap(placeOf(lies, 0, j), placeOf(lies, 0, j + 1), apex, side));
      assert.ok(Math.abs(segmentClearance - 2 * RADIUS) < 1e-3, `middle segment ${neighbor}-4 at ${segmentClearance}`);
      // Two straight segments tangent to a cylinder of radius 2 * RADIUS lift the polygonal apex to (2 * RADIUS) / sin(theta).
      const sinTheta: number = Math.abs(side[2] - apex[2]) / Math.hypot(side[1] - apex[1], side[2] - apex[2]);
      const expectedApex: number = (2 * RADIUS) / sinTheta;
      assert.ok(Math.abs(apex[1] - expectedApex) < 1e-3, `apex ${apex[1]} vs ${expectedApex}`);
    }
    for (const point of [0, 1, 2, 3, 5, 6, 7, 8])
      assert.ok(placeOf(lies, 1, point)[1] < 0, `point ${point} hangs below the line`);
    assert.ok(Math.min(placeOf(lies, 1, 0)[1], placeOf(lies, 1, 1)[1]) < -0.15, "its ends hang down");
    assert.ok(Math.abs(placeOf(lies, 1, 0)[1] - placeOf(lies, 1, 8)[1]) < 1e-3, "both halves hang alike");
    const met = lies.events.filter(({ kind }) => kind === "impact");
    assert.equal(met.length, 1);
    assert.ok(Math.abs(met[0].normal!.y + 1) < 1e-3 || Math.abs(met[0].normal!.y - 1) < 1e-3);
    assert.deepEqual(lies.assumed.map(({ friction }) => friction), [0.4]);
    const passes: ISimulated = simulate({ bodies: bodies(line, other), contacts: [between("passes")] });
    assert.ok(Math.abs(placeOf(passes, 1, 4)[1] - (0.05 - G / 2)) < 0.002);
  });

  test("two cords that meet in the air keep their common momentum", (): void => {
    const [first, second] = [{ points: row(4, [-0.2, 0, 0], [0.2, 0, 0]) }, { points: row(4, [0, 0.05, -0.2], [0, 0.05, 0.2]) }];
    const both = bodies(first, second);
    const found: ISimulated = simulate({
      bodies: both, gravity: { x: 0, y: 0, z: 0 }, interval: { start: 0, end: 0.25 },
      start: both.map(({ body }) => ({
        part: { body, link: null, loose: 0 }, places: Float64Array.from((body === 0 ? first : second).points.flat()), speeds: Float64Array.from({ length: 15 }, (_, k) => (k % 3 === 1 && body === 1 ? -1 : 0)), rest: null, memory: new Float64Array(0),
      })),
    });
    const height = (body: number): number => [1, 2, 2, 2, 1].reduce((sum, mass, point) => sum + (mass * placeOf(found, body, point)[1]) / 8, 0);
    assert.ok(found.events.length > 0);
    assert.ok(Math.abs(height(0) + height(1) - (0.05 - 0.25)) < 1e-4, "the middle of both goes on as before");
    // Limp orthogonal cords wrap around each other so their full-cord centers of mass invert,
    // while their crossing midpoints stay ordered and all segments keep at least 2 * RADIUS clearance.
    assert.ok(placeOf(found, 1, 2)[1] - placeOf(found, 0, 2)[1] >= 2 * RADIUS, "none goes through the other at the crossing");
    const leastGap: number = minCordGap(found, 0, 4, 1, 4);
    assert.ok(Math.abs(leastGap - 2 * RADIUS) < 1e-3, `closest segment clearance ${leastGap}`);

    // Verify full 3D linear momentum, angular momentum about the origin, non-increasing kinetic energy,
    // point-segment gap finiteness, oriented normal, and uninterrupted vs split resume across contact.
    assert.ok(Math.abs(segmentGap([0, 0, 0], [1, 0, 0], [0.5, 0.3, 0], [0.5, 0.3, 0]) - 0.3) < 1e-12);
    assert.ok(Math.abs(segmentGap([0.5, 0.3, 0], [0.5, 0.3, 0], [0, 0, 0], [1, 0, 0]) - 0.3) < 1e-12);
    assert.ok(Math.abs(segmentGap([1, 2, 3], [1, 2, 3], [1, 2, 5], [1, 2, 5]) - 2) < 1e-12);
    const weights: readonly number[] = [0.005, 0.01, 0.01, 0.01, 0.005]; // density 0.1 * 0.4 m = 0.04 kg per cord
    const totalMass: number = 0.04;
    let px: number = 0;
    let py: number = 0;
    let pz: number = 0;
    let lx: number = 0;
    let ly: number = 0;
    let lz: number = 0;
    let endKE: number = 0;
    for (const body of [0, 1]) {
      const endState = found.end.find(({ part }) => part.body === body)!;
      for (let pt: number = 0; pt < 5; ++pt) {
        const m: number = weights[pt]!;
        const x: number = endState.places[3 * pt]!;
        const y: number = endState.places[3 * pt + 1]!;
        const z: number = endState.places[3 * pt + 2]!;
        const vx: number = endState.speeds[3 * pt]!;
        const vy: number = endState.speeds[3 * pt + 1]!;
        const vz: number = endState.speeds[3 * pt + 2]!;
        px += m * vx;
        py += m * vy;
        pz += m * vz;
        lx += m * (y * vz - z * vy);
        ly += m * (z * vx - x * vz);
        lz += m * (x * vy - y * vx);
        endKE += 0.5 * m * (vx * vx + vy * vy + vz * vz);
      }
    }
    assert.ok(Math.abs(px) < 1e-4 && Math.abs(py - (-totalMass * 1)) < 1e-4 && Math.abs(pz) < 1e-4, `3D linear momentum (${px}, ${py}, ${pz})`);
    assert.ok(Math.hypot(lx, ly, lz) < 1e-4, `3D angular momentum (${lx}, ${ly}, ${lz}) should stay zero by symmetry`);
    const initKE: number = 0.5 * totalMass * 1;
    assert.ok(endKE <= initKE + 1e-6, `kinetic energy ${endKE} must not exceed initial ${initKE}`);
    const impact = found.events.find(({ kind }) => kind === "impact");
    assert.ok(impact !== undefined && Math.abs(Math.abs(impact.normal!.y) - 1) < 1e-3);
    // Split simulation across contact matches uninterrupted end state and event stream.
    const splitA = simulate({
      bodies: both, gravity: { x: 0, y: 0, z: 0 }, interval: { start: 0, end: 0.125 },
      start: both.map(({ body }) => ({
        part: { body, link: null, loose: 0 }, places: Float64Array.from((body === 0 ? first : second).points.flat()), speeds: Float64Array.from({ length: 15 }, (_, k) => (k % 3 === 1 && body === 1 ? -1 : 0)), rest: null, memory: new Float64Array(0),
      })),
    });
    const splitB = simulate({
      bodies: both, gravity: { x: 0, y: 0, z: 0 }, interval: { start: 0.125, end: 0.25 }, start: splitA.end,
    });
    assert.deepEqual(splitB.end, found.end);
    assert.ok(splitA.events.length >= 1, "first half records the crossing impact");
  });

  test("a cord that is stated to rebound rises by the square of its share", (): void => {
    const [height, share]: [number, number] = [0.2, 0.6];
    const time: number = Math.sqrt((2 * height) / G);
    const plate: AutoMoviePhysicsLooseSimulation.ILed = {
      body: 1, link: 0, material: null, move: stands,
      solid: { kind: "box", id: "plate", material: "stone", halfExtents: { x: 1, y: 0.5, z: 1 }, transform: { position: { x: 0, y: -0.5 - RADIUS, z: 0 }, rotation: still } },
    };
    const found: ISimulated = simulate({
      bodies: bodies({ points: row(4, [-0.2, height, 0], [0.2, height, 0]) }), led: [plate], interval: { start: 0, end: time * (1 + share) },
      contacts: [{ statement: 7, during: always, resists: null, breaks: null, response: { friction: 0, restitution: share, stated: true, compliance: null }, a: [{ body: 0, link: null, loose: 0 }], b: [{ body: 1, link: 0, loose: null }] }],
    });
    for (const point of [0, 2, 4]) assert.ok(Math.abs(placeOf(found, 0, point)[1] - share * share * height) < 0.006, `point ${point} at ${placeOf(found, 0, point)[1]}`);
    // All of the push: the fall is stopped and thrown back.
    const push: number = found.events[0].impulse.y;
    assert.ok(Math.abs(push + 0.04 * (1 + share) * G * time) < 0.05 * 0.04 * (1 + share) * G * time, `push ${push}`);
  });

  test("a request that goes on where cords touch gives what one long request gives", (): void => {
    const both = bodies(line, other);
    const whole: ISimulated = simulate({ bodies: both, interval: { start: 0, end: 0.5 } });
    const first: ISimulated = simulate({ bodies: both, interval: { start: 0, end: 0.25 } });
    const second: ISimulated = simulate({ bodies: both, interval: { start: 0.25, end: 0.5 }, start: first.end });
    assert.deepEqual(second.end, whole.end);
  });
});

import type {
  IAutoMovieRigSolid,
  IAutoMovieRigSolidMesh,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { listChords } from "./listChords";
import { prepareArc } from "./prepareArc";
import { prepareFlightCase } from "./prepareFlightCase";
import { prepareFlightSurfaces } from "./prepareFlightSurfaces";
import { rollBall } from "./rollBall";
import { staysOnSurface } from "./staysOnSurface";

/** Metres of the ball, and those that count as met. */
const [RADIUS, NEAR]: readonly [number, number] = [0.05, 0.001];
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };

const curve = (kind: "place" | "attitude", from: readonly number[], rate: readonly number[] = []): IAutoMovieStagedCurve => ({
  kind, width: from.length as 3 | 4, times: Float64Array.of(0, 10),
  coefficients: Float64Array.from(from.flatMap((value, k) => [value, rate[k] ?? 0, 0, 0])),
});
/** A floor whose height follows points along X. */
const relief = (profile: readonly (readonly [x: number, y: number])[]): IAutoMovieRigSolidMesh => ({
  kind: "mesh", id: "relief", material: "stone", closed: false, transform: { position: ZERO, rotation: STILL },
  positions: Float64Array.from(profile.flatMap(([x, y]) => [x, y, -1, x, y, 1])),
  indices: Uint32Array.from(profile.slice(1).flatMap((_, k) => [2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 2, 2 * k + 1, 2 * k + 3])),
});
const FLAT: IAutoMovieRigSolidMesh = relief([[-1, 0], [1, 0]]);
/** A ridge of 2 micrometres at its foot. */
const ridge = (x: number, height: number): IAutoMovieRigSolid =>
  relief([[-1, 0], [x - 1e-6, 0], [x, height], [x + 1e-6, 0], [1, 0]]);
const slot = (width: number): IAutoMovieRigSolid =>
  relief([[-1, 0], [-width / 2, 0], [-width / 2, -1], [width / 2, -1], [width / 2, 0], [1, 0]]);

const prepare = (solid: IAutoMovieRigSolid, change: Partial<AutoMoviePhysicsFlight.ISolid> = {}): IFlightCase => {
  const inertia: number = 0.4 * RADIUS * RADIUS;
  return prepareFlightCase(createFindingReport("stays"), {
    body: {
      body: 0, mass: 1,
      solids: [{ kind: "sphere", id: "ball", material: "rubber", radius: RADIUS, transform: { position: ZERO, rotation: STILL } }],
      shape: [{ second: 0, centre: ZERO, inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0), inner: ZERO }],
    },
    gravity: { x: 0, y: -9.81, z: 0 }, outside: null, tolerance: { distance: NEAR, angle: 0.1, time: 0.001 },
    solids: [{
      body: 1, link: 0, keeps: true, rolling: 0, resists: null, solid,
      response: { friction: 0, restitution: 0, stated: true, compliance: null },
      place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]), ...change,
    }],
  }, 0, 1);
};
/** A movement over one picture, about its middle at X = 0. */
const move = (speed: IAutoMovieVector3, pull: number = 0, z: number = 0): IFlightWay => prepareArc({
  state: Float64Array.of((-speed.x * PICTURE) / 2, RADIUS, z, 0, 0, 0, 1, speed.x, speed.y, speed.z, 0, 0, 0),
  start: 0, end: PICTURE, pull: [0, pull, 0], twist: [0, 0, 0],
});
/** One that is on the floor at both ends and `height` above it in the middle. */
const bow = (height: number): IFlightWay => {
  const pull: number = (-8 * height) / (PICTURE * PICTURE);
  return move({ x: 1, y: (-pull * PICTURE) / 2, z: 0 }, pull);
};
const SLIDE: IFlightWay = move({ x: 6, y: 0, z: 0 });

describe("staysOnSurface", (): void => {
  test("an arc that leaves its chord is judged by the arc", (): void => {
    const given = prepare(FLAT);
    // Both ends of each lie on the floor, so a chord alone would accept all of them.
    for (const [height, verdict] of [[0.0005, "stays"], [0.0015, "leaves"], [-0.0005, "stays"], [-0.0015, "leaves"]] as const)
      assert.equal(staysOnSurface(given, 0, bow(height)), verdict, `${height}`);
  });

  test("the straight ways enclose the movement over a floor that turns and slides", (): void => {
    const given = prepare(FLAT, {
      place: curve("place", [0.1, 0, 0], [0.5, 0, 2]), attitude: curve("attitude", [0, 0, 0, 1], [0, 6, 0, 0]),
    });
    const way = bow(0.002);
    const solid = given.solids[0]!;
    const surface = given.surfaces(0);
    assert.ok(surface !== null && surface !== "open");
    const chords = listChords(surface, solid, way, 0.0001);
    assert.ok(chords.length > 1);
    const state: Float64Array = new Float64Array(13);
    let widest: number = 0;
    for (const [k, { from, to, off }] of chords.entries()) {
      assert.ok(off <= 0.0001 * (1 + 1e-9), `${off}`);
      for (const share of [0, 0.25, 0.5, 0.75, 1]) {
        const second: number = (PICTURE * (k + share)) / chords.length;
        way.read(second, state);
        // The floor turns about Y by `a` with the tangent `6 t` of its half.
        const half: number = 6 * second;
        const [cosine, sine]: [number, number] = [(1 - half * half) / (1 + half * half), (2 * half) / (1 + half * half)];
        const [x, z]: [number, number] = [state[0]! - 0.1 - 0.5 * second, state[2]! - 2 * second];
        const own: readonly number[] = [cosine * x - sine * z, state[1]!, sine * x + cosine * z];
        const line: readonly number[] = (["x", "y", "z"] as const).map((axis) => from[axis] + share * (to[axis] - from[axis]));
        const beside: number = Math.sqrt(own.reduce((sum, one, axis) => sum + (one - line[axis]!) * (one - line[axis]!), 0));
        assert.ok(beside <= off, `${beside} is beyond ${off}`);
        widest = Math.max(widest, beside);
      }
    }
    assert.ok(widest > 0.00001);
  });

  test("a ridge counts by its height, however thin it is and wherever it lies", (): void => {
    for (const x of [-0.0437, -0.01, 0, 0.0213, 0.049]) {
      assert.equal(staysOnSurface(prepare(ridge(x, 0.0009)), 0, SLIDE), "stays", `${x}`);
      assert.equal(staysOnSurface(prepare(ridge(x, 0.0011)), 0, SLIDE), "leaves", `${x}`);
    }
  });

  test("a slot counts by how far the ball would sink into it", (): void => {
    // By 1 mm it sinks between sides that are 2 sqrt(2 r e - e^2) apart, 19.9 mm.
    assert.equal(staysOnSurface(prepare(slot(0.0195)), 0, SLIDE), "stays");
    assert.equal(staysOnSurface(prepare(slot(0.0203)), 0, SLIDE), "leaves");
  });

  test("a ridge that a floor carries under a still ball is found, and one that goes along is not", (): void => {
    const still = move(ZERO);
    const slides = curve("place", [-0.1, 0, 0], [12, 0, 0]);
    assert.equal(staysOnSurface(prepare(ridge(0, 0.01), { place: slides }), 0, still), "leaves");
    // At the same speed the ridge stays 10 cm behind the ball.
    assert.equal(staysOnSurface(prepare(ridge(-0.15, 0.01), { place: curve("place", [0, 0, 0], [6, 0, 0]) }), 0, SLIDE), "stays");
    // By 0.2 radians half a metre beside the axis passes 10 cm, and the axis itself nothing.
    const turns = { attitude: curve("attitude", [0, 0, 0, 1], [0, 6, 0, 0]) };
    const ridges = relief([[-1, 0], [-0.051, 0], [-0.05, 0.01], [-0.049, 0], [0.049, 0], [0.05, 0.01], [0.051, 0], [1, 0]]);
    assert.equal(staysOnSurface(prepare(ridges, turns), 0, move(ZERO, 0, 0.5)), "leaves");
    assert.equal(staysOnSurface(prepare(ridges, turns), 0, still), "stays");
  });

  test("a ground whose triangles miss its height by more than what is left is open", (): void => {
    // Only the last cell is no plane. Its middle lies a quarter of the last sample beside the rule.
    const ground = (rise: number): IAutoMovieRigSolid => ({
      kind: "terrain", id: "ground", material: "soil",
      ground: {
        kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", holes: [], depth: 1,
        boundary: [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 }],
        rule: {
          kind: "heightfield", originX: -2, originZ: -2, spacingX: 1, spacingZ: 1, columns: 5, rows: 5,
          samples: Array.from({ length: 25 }, (_, k) => (k === 24 ? rise : 0)),
        },
      },
    });
    assert.equal(staysOnSurface(prepare(ground(0)), 0, SLIDE), "stays");
    assert.equal(staysOnSurface(prepare(ground(0.002)), 0, SLIDE), "stays");
    assert.equal(staysOnSurface(prepare(ground(0.02)), 0, SLIDE), "open");
    // What is proved of the triangles stays proved.
    assert.equal(staysOnSurface(prepare(ground(0.02)), 0, bow(0.0015)), "leaves");
  });

  test("a movement without a bound proves nothing", (): void => {
    const { start, end, knots, step, read } = SLIDE;
    assert.equal(staysOnSurface(prepare(FLAT), 0, { start, end, knots, step, read }), "open");
  });

  test("a convex solid prepares and reads no triangles", (): void => {
    const box = prepare({
      kind: "box", id: "plate", material: "stone", halfExtents: { x: 1, y: 0.5, z: 1 },
      transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: STILL },
    });
    assert.equal(box.surfaces(0), null);
    assert.equal(staysOnSurface(box, 0, bow(0.0015)), "stays");
  });
});

describe("rollBall over triangles", (): void => {
  const SPEED: number = 6;
  /** Take the first step of a ball that slides along X from 0, and count the distances that it reads. */
  const step = (solid: IAutoMovieRigSolid): { readonly end: number; readonly reads: number } => {
    const given = prepare(solid);
    const reader = given.gapReader!;
    let reads: number = 0;
    const run: IFlightCase = {
      ...given,
      gapReader: {
        ...reader,
        readPair: (...args: Parameters<typeof reader.readPair>) => {
          ++reads;
          return reader.readPair(...args);
        },
      },
    };
    const roll = rollBall(
      run, 0, Float64Array.of(0, RADIUS, 0, 0, 0, 0, 1, SPEED, 0, 0, 0, 0, 0), 0, 1, 1e-6, new Map(), { normal: [0, 1, 0], gap: 0 },
    );
    assert.ok(roll);
    return { end: roll.way.end, reads };
  };

  test.each([0.1, 0.37, 0.5, 0.9])("ends its step at an edge with fewer readings than a bisection takes, at %f of it", (share) => {
    const met: number = share * PICTURE;
    const edge: number = SPEED * met;
    const { end, reads } = step(relief([[-1, 0], [edge, 0], [edge, -1], [edge + 0.04, -1], [edge + 0.04, 0], [1, 0]]));
    assert.ok(end <= met + 1e-9 && end >= met - PICTURE / 1024, `${end} is not ${met}`);
    // At most two in the whole step, in the least one and in each of two tries. Ten halvings lead to a 1024th.
    assert.ok(reads <= 8, `${reads}`);
  });

  test.each([0.1, 0.37, 0.5, 0.9])("ends its step at a ridge before it is deeper in it than what counts as met, at %f of it", (share) => {
    // It touches the top of 10 mm where its centre is 3 cm before it, and gets 6 mm deeper for each centimetre from there.
    const met: number = share * PICTURE;
    const { end } = step(ridge(SPEED * met + 0.03, 0.01));
    assert.ok(end >= met - PICTURE / 1024, `${end} is before ${met}`);
    const deep: number = SPEED * (end - met);
    assert.ok(Math.sqrt((0.03 - deep) * (0.03 - deep) + 0.04 * 0.04) >= RADIUS - NEAR - 1e-9, `${end} is behind ${met}`);
  });
});

describe("rollBall in its shortest step", (): void => {
  const SHORTEST_STEP: number = PICTURE / 1024;
  /** Take one step along X, and give it with what it tells. */
  const take = (given: IFlightCase, speed: number, x: number = 0, start: number = 0, end: number = 1) => {
    const known: number = given.report.findings.length;
    const roll = rollBall(
      given, 0, Float64Array.of(x, RADIUS, 0, 0, 0, 0, 1, speed, 0, 0, 0, 0, 0), start, end, 1e-6, new Map(), { normal: [0, 1, 0], gap: 0 },
    );
    assert.ok(roll);
    return {
      roll,
      told: given.report.findings.slice(known).map(({ kind, severity }) => `${kind} ${severity}`),
    };
  };
  /** At this speed the shortest step goes 48.8 mm, and what lies in its middle is over before its end. */
  const FAST: number = 3000;
  const MIDDLE: number = (FAST * SHORTEST_STEP) / 2;

  test("a ridge that it passes whole is told, and does not count as exact", (): void => {
    // The ball meets a ridge of 1.1 mm from 10.4 mm before it on, and one of 5 mm from 21.8 mm on.
    for (const height of [0.0011, 0.005]) {
      const { roll, told } = take(prepare(ridge(MIDDLE, height)), FAST);
      assert.deepEqual(told, ["undecided error"], `${height}`);
      assert.equal(roll.exact, false);
      assert.ok(Math.abs(roll.way.end - SHORTEST_STEP) <= 1e-9 * SHORTEST_STEP, `${roll.way.end}`);
    }
  });

  test("a slot that it passes whole is told", (): void => {
    const [near, far]: readonly [number, number] = [MIDDLE - 0.02, MIDDLE + 0.02];
    const { roll, told } = take(prepare(relief([[-1, 0], [near, 0], [near, -1], [far, -1], [far, 0], [1, 0]])), FAST);
    assert.deepEqual(told, ["undecided error"]);
    assert.equal(roll.exact, false);
  });

  test("a ridge just below what counts as met is passed in a longer step without a finding", (): void => {
    const { roll, told } = take(prepare(ridge(MIDDLE, 0.0009)), FAST);
    assert.deepEqual(told, []);
    assert.ok(roll.way.end > 2 * SHORTEST_STEP, `${roll.way.end}`);
  });

  test("a strike that is proved tells nothing, and one on triangles that cannot be read warns once", (): void => {
    // It touches the ridge after half of the shortest step, and turns the ball there.
    const given = prepare(ridge(0.03 + 3 * SHORTEST_STEP, 0.01));
    const proved = take(given, 6);
    assert.deepEqual(proved.told, []);
    assert.ok(Math.abs(proved.roll.way.end - SHORTEST_STEP) <= 1e-9 * SHORTEST_STEP, `${proved.roll.way.end}`);
    const unread: IFlightCase = { ...given, surfaces: () => "open" };
    const open = take(unread, 6);
    assert.deepEqual(open.told, ["undecided warning"]);
    assert.equal(open.roll.way.end, proved.roll.way.end);
    assert.deepEqual(take(unread, 6).told, []);
  });

  test("triangles that cannot be listed are open, and count neither as flat nor as proved", (): void => {
    const given = prepare(FLAT);
    const links = given.links!;
    const surfaces = prepareFlightSurfaces({
      ...links,
      links: links.links.map((link, k) => (k === 1 ? { ...link, solids: [{ ...FLAT, indices: new Uint32Array(0) }] } : link)),
    });
    assert.equal(surfaces(0), "open");
    assert.equal(staysOnSurface({ ...given, surfaces }, 0, SLIDE), "open");
  });

  test("a step in the last few numbers of a time has a length", (): void => {
    // A 1024th of eight neighbours of 1 is lost in rounding.
    const end: number = 1 + 8 * Number.EPSILON;
    const { roll, told } = take(prepare(ridge(0.02997, 0.01)), 6, 0, 1, end);
    assert.equal(roll.way.end, end);
    assert.deepEqual(told, []);
  });
});

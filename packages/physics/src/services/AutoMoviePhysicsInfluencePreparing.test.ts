import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigFlow, IAutoMovieRigSolid, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";

describe("Forces as a function of the state", (): void => {
  type Law = AutoMoviePhysicsInfluencePreparing.ILaw;
  type Fluid = AutoMoviePhysicsInfluencePreparing.ILaw.IFluid;
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const vector = (x: number = 0, y: number = 0, z: number = 0): IAutoMovieVector3 => ({ x, y, z });
  const interval = { start: 0, end: 600 };
  const curve = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[] = []): IAutoMovieStagedCurve => ({
    kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 600), coefficients: Float64Array.from(values.flatMap((value, index) => [value, rates[index] ?? 0, 0, 0])),
  });
  const moves = (place: readonly number[], rates: readonly number[] = [], attitude: readonly number[] = [0, 0, 0, 1]): AutoMoviePhysicsInfluencePreparing.IFrameMoving => ({
    type: "moves", move: { place: curve("place", place, rates), attitude: curve("attitude", attitude) },
  });
  const link = (x: number, y: number, z: number): AutoMoviePhysicsInfluencePreparing.IFrameOnLink => ({ type: "link", body: 0, link: 0, at: { position: vector(x, y, z), rotation: still } });
  const world = moves([0, 0, 0]);
  const base = { statement: 3, during: interval, size: null };
  const fluid = (change: Partial<Fluid> = {}): Fluid => ({ ...base, type: "fluid", on: [0], surface: world, bounded: true, density: 1000, viscosity: 0, flow: vector(), ...change });
  const at = { material: "stuff", transform: { position: vector(), rotation: still } };
  const sphere = (radius: number): IAutoMovieRigSolid => ({ ...at, kind: "sphere", id: "ball", radius });
  const box = (x: number, y: number, z: number): IAutoMovieRigSolid => ({ ...at, kind: "box", id: "block", halfExtents: vector(x, y, z) });
  const ask = (solids: readonly IAutoMovieRigSolid[], laws: readonly Law[], flow: IAutoMovieRigFlow | null = null, mass: number | null = 1): ReturnType<typeof AutoMoviePhysicsInfluencePreparing.prepare> =>
    AutoMoviePhysicsInfluencePreparing.prepare({ gravity: vector(0, -9.81, 0), interval, tolerance: 0.001, laws, body: { body: 0, links: [{ mass, centre: vector(), flow, moves: null, solids }] } });
  const prepare = (...props: Parameters<typeof ask>): AutoMoviePhysicsInfluencePreparing.IReader => {
    const reader = ask(...props);
    assert.ok(reader.success);
    return reader.value;
  };
  const state = (place: readonly number[] = [0, 0, 0], speed: readonly number[] = [0, 0, 0], turning: readonly number[] = [0, 0, 0], attitude: readonly number[] = [0, 0, 0, 1]): Float64Array =>
    Float64Array.from([...place, ...attitude, ...speed, ...turning]);
  const read = (reader: AutoMoviePhysicsInfluencePreparing.IReader, now: Float64Array, second: number = 1): Float64Array => {
    const out = new Float64Array(6);
    reader.read(second, now, out);
    return out;
  };
  const near = (actual: number, expected: number, error: number): void => assert.ok(Math.abs(actual - expected) <= error, `${actual} is not ${expected}`);

  test("each solid is lifted by the weight of what it displaces", (): void => {
    for (const [height, share] of [[0, 0.5], [-0.25, 0.75], [-3, 1], [2, 0]] as const)
      near(read(prepare([box(0.5, 0.5, 0.5)], [fluid()]), state([0, height, 0]))[1], 9810 * share, 1e-6);
    // The cap of a sphere by its depth.
    for (const depth of [0.01, 0.2, 0.5, 0.8])
      near(read(prepare([sphere(0.5)], [fluid()]), state([0, 0.5 - depth, 0]))[1], (9810 * Math.PI * depth * depth * (1.5 - depth)) / 3, 1e-8);
    // Round solids and a wedge, wholly below.
    for (const [solid, volume] of [
      [{ ...at, kind: "cylinder", id: "tube", radius: 0.1, halfLength: 0.3 }, Math.PI * 0.006],
      [{ ...at, kind: "capsule", id: "pill", radius: 0.1, halfLength: 0.3 }, Math.PI * (0.006 + 0.004 / 3)],
      [{ ...at, kind: "hull", id: "wedge", points: [vector(-1, 1, -1), vector(1, 1, -1), vector(0, 0, -1), vector(-1, 1, 1), vector(1, 1, 1), vector(0, 0, 1)] }, 2],
    ] as const satisfies readonly (readonly [IAutoMovieRigSolid, number])[])
      near(read(prepare([solid], [fluid()]), state([0, -5, 0]))[1], 9810 * volume, 1e-7 * volume * 9810);
    // Half of the depth of a wedge that stands on its edge holds a quarter of it.
    const wedge: IAutoMovieRigSolid = { ...at, kind: "hull", id: "wedge", points: [-1, 1].flatMap((z) => [vector(-1, 1, z), vector(1, 1, z), vector(0, 0, z)]) };
    near(read(prepare([wedge], [fluid()]), state([0, -0.5, 0]))[1], 9810 / 2, 1e-6);
    // A plane through the middle of a solid that is alike on both sides halves it at any tilt.
    for (let turn: number = 0.1; turn < 3; turn += 0.3) {
      const attitude = [Math.sin(turn) * 0.6, 0, Math.sin(turn) * 0.8, Math.cos(turn)];
      near(read(prepare([box(0.1, 0.4, 0.9)], [fluid()]), state(undefined, undefined, undefined, attitude))[1], 9810 * 0.144, 1e-8);
    }
  });

  test("a level face comes in over the tolerance, at any tilt without a jump", (): void => {
    const [speed, area] = [2, 1];
    const pool = prepare([box(0.5, 0.25, 0.5)], [fluid()], { face: 1 });
    /** The push on the faces that lie across the way down, less what the volume bears. */
    const push = (depth: number, angle: number = 0): number =>
      read(pool, state([0, 0.25 - depth, 0], [0, -speed, 0], undefined, [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)]))[1] - 9810 * area * Math.min(0.5, Math.max(0, depth));
    const half = 0.25 * 1000 * area * speed * speed;
    // The bottom takes half of the push of a plate, and the top the other half.
    for (const [depth, share] of [[0, 0], [0.00025, 0.25], [0.0005, 0.5], [0.001, 1], [0.3, 1], [0.5, 1], [0.5005, 1.5], [0.501, 2], [3, 2]] as const)
      near(push(depth), half * share, 1e-6 * half);
    // A tilt that spreads the face over a part of the width, all of it, and more changes nothing at once.
    for (const angle of [2e-4, 9.99e-4, 1e-3, 1.001e-3, 3e-3]) {
      let before = push(-0.003, angle);
      for (let depth: number = -0.003; depth < 0.004; depth += 1e-5) {
        const now = push(depth, angle);
        assert.ok(Math.abs(now - before) < 0.03 * half, `${now - before} at ${depth} for ${angle}`);
        before = now;
      }
    }
  });

  test("a hollow boat bears by its walls and floor until water stands above its rim", (): void => {
    // A trough along Z: 2 m wide and 1 m high outside, its walls and floor 0.1 m thick.
    const outline = [[-1, 0], [1, 0], [1, 1], [0.9, 1], [0.9, 0.1], [-0.9, 0.1], [-0.9, 1], [-1, 1]] as const;
    const sides = outline.flatMap((_, k) => { const next = (k + 1) % 8; return [k, next + 8, k + 8, k, next, next + 8]; });
    const lid = [[0, 1, 4], [0, 4, 5], [1, 2, 3], [1, 3, 4], [0, 5, 6], [0, 6, 7]] as const;
    const boat: IAutoMovieRigSolid = {
      ...at, kind: "mesh", id: "boat", closed: true,
      positions: Float64Array.from([-2, 2].flatMap((z) => outline.flatMap(([x, y]) => [x, y, z]))),
      indices: Uint32Array.from([...sides, ...lid.flatMap(([a, b, c]) => [a, c, b, a + 8, b + 8, c + 8])]),
    };
    // Its section is 0.2 below 0.1 m and 0.2 wide above.
    for (const [depth, section] of [[0.05, 0.1], [0.1, 0.2], [0.6, 0.3], [1, 0.38], [4, 0.38]] as const)
      near(read(prepare([boat], [fluid()]), state([0, -depth, 0]))[1], 9810 * 4 * section, 1e-7 * 9810);
  });

  test("a floating beam rights itself by its metacentre", (): void => {
    // Half of its weight in water: 1 m wide, 0.5 m high, 2 m long, turned by a degree.
    const angle = Math.PI / 180;
    const [, , , , , moment] = read(prepare([box(0.5, 0.25, 1)], [fluid()]), state(undefined, undefined, undefined, [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)]));
    near(moment / (-9810 * (2 / 12 - 0.5 * 0.125) * Math.sin(angle)), 1, 1e-3);
  });

  test("a stream pushes a plate by its angle, evenly from edge to face", (): void => {
    const air = prepare([box(0.5, 1e-7, 0.5)], [fluid({ bounded: false, density: 1.2 })], { face: 1 });
    const lift = 9.81 * 1.2 * 2e-7;
    const push = (degrees: number): number => {
      const angle = (degrees * Math.PI) / 180;
      return -(read(air, state(undefined, [3 * Math.cos(angle), 3 * Math.sin(angle), 0]))[1] - lift) / (0.5 * 1.2 * 9);
    };
    for (const degrees of [1, 20, 45, 80, 90]) {
      const sine = Math.sin((degrees * Math.PI) / 180);
      near(push(degrees), ((4 + Math.PI) * sine) / (4 + Math.PI * sine), 1e-5);
    }
    for (let degrees: number = 5; degrees < 90; degrees += 5) near(push(degrees + 0.01) / push(degrees), 1, 0.003);
    // A plate that turns about its middle line: a quarter of the push at its edge, by hand.
    near(read(air, state(undefined, undefined, [2, 0, 0]))[3], (-0.5 * 1.2 * 4) / 32, 1e-8);
  });

  test("a ball meets the resistance of slow and of fast flow", (): void => {
    const radius = 0.01;
    const syrup = prepare([sphere(radius)], [fluid({ bounded: false, viscosity: 1 })]);
    for (const reynolds of [0.001, 0.01, 0.1, 1]) {
      const speed = reynolds / (2000 * radius);
      near(-read(syrup, state(undefined, [speed, 0, 0]))[0] / (6 * Math.PI * radius * speed), 1 + (3 / 16) * reynolds, 0.1 * Math.max(reynolds, 0.01));
    }
    // Without a viscosity its coefficient is 0.4, so it sinks at the speed found by hand.
    const speed = Math.sqrt((2 * 0.05 * 9.81) / (0.4 * 1000 * Math.PI * radius * radius));
    near(-read(prepare([sphere(radius)], [fluid({ bounded: false })]), state(undefined, [speed, 0, 0]))[0], 0.05 * 9.81, 1e-9);
    // Its turning alone is braked by 8 pi mu r^3.
    near(read(syrup, state(undefined, undefined, [0, 5, 0]))[4], -8 * Math.PI * radius * radius * radius * 5, 1e-12);
  });

  test("a long rod has the measured resistance across and little along", (): void => {
    const rod: IAutoMovieRigSolid = { ...at, kind: "cylinder", id: "rod", radius: 0.01, halfLength: 5 };
    const water = prepare([rod], [fluid({ bounded: false, viscosity: 0.001 })]);
    for (const [reynolds, measured] of [[100, 1.4], [1000, 0.98], [2000, 0.9], [10_000, 1.1], [100_000, 1.2]] as const) {
      const speed = reynolds / 20_000;
      const push = -read(water, state(undefined, [speed, 0, 0]))[0];
      near(push / (500 * speed * speed * 0.2), measured, 0.1 * measured);
      assert.ok(9810 * Math.PI * 1e-3 - read(water, state(undefined, [0, speed, 0]))[1] < 0.1 * push);
    }
  });

  test("a ball that spins backward is lifted", (): void => {
    // A baseball at 40 m/s with 1,800 turns a minute: 1.5 S up to 0.1, then 0.09 + 0.6 S.
    const [radius, turning] = [0.0366, 60 * Math.PI];
    const lift = 0.5 * 1.2 * (0.09 + (0.6 * radius * turning) / 40) * Math.PI * radius * radius * 1600;
    const law = fluid({ bounded: false, density: 1.2, viscosity: 1.8e-5 });
    const bearing = (1.2 * 9.81 * 4 * Math.PI * radius * radius * radius) / 3;
    near(read(prepare([sphere(radius)], [law]), state(undefined, [40, 0, 0], [0, 0, turning]))[1] - bearing, lift, 1e-9);
    near(read(prepare([sphere(radius)], [law], { face: 1, spin: false }), state(undefined, [40, 0, 0], [0, 0, turning]))[1], bearing, 1e-12);
  });

  test("the fluid that moves along is that of the perfect fluid", (): void => {
    const mass = (solid: IAutoMovieRigSolid, place: readonly number[] = [0, 0, 0]): Float64Array => {
      const out = new Float64Array(36);
      prepare([solid], [fluid({ bounded: false })]).carried(1, state(place), out);
      return out;
    };
    const ball = mass(sphere(0.3));
    for (const k of [0, 7, 14]) near(ball[k], (2 / 3) * Math.PI * 27, 1e-9);
    near(ball[21], 0, 1e-12);
    // A disc takes 8/3 r^3 along across its face, and turning takes 16/45 r^5. The box
    // of these half extents stands for the ellipsoid of its volume, which nearly has them.
    const disc = mass(box(1, 1e-3, 1));
    near(disc[7] / (((8 / 3) * 1000 * 6) / Math.PI), 1, 2e-3);
    near(disc[21] / ((16 / 45) * 1000 * Math3.pow(6 / Math.PI, 5 / 3)), 1, 2e-3);
    assert.ok(disc[0] < 1e-3 * disc[7]);
    // Half of a ball in water carries half as much, and none carries nothing.
    const half = new Float64Array(36);
    prepare([sphere(0.3)], [fluid()]).carried(1, state(), half);
    near(half[0], ball[0] / 2, 1e-9);
    prepare([sphere(0.3)], [fluid()]).carried(1, state([0, 1, 0]), half);
    assert.ok(half.every((value) => value === 0));
  });

  test("a stream acts as the opposite speed does", (): void => {
    const shape = [box(0.1, 0.02, 0.25)];
    const [speed, turning] = [[1, 0.5, -0.3], [1, 2, -1.5]];
    const still = read(prepare(shape, [fluid({ bounded: false, viscosity: 0.01 })]), state([0, -2, 0], speed, turning));
    const law = fluid({ bounded: false, viscosity: 0.01, flow: vector(1, 0, 0), surface: moves([0, 0, 0], [1, -1, 0.5]) });
    const reader = prepare(shape, [law]);
    const now = state([0, -2, 0], [3, -0.5, 0.2], turning);
    const moved = read(reader, now);
    for (const k of [0, 1, 2]) near(moved[k], still[k], 1e-9);
    // Beside it stands the moment of the momentum that wanders with the stream.
    const [mass, driven] = [new Float64Array(36), new Float64Array(6)];
    reader.carried(1, now, mass);
    reader.driven(1, now, driven);
    const [px, py, pz] = [0, 1, 2].map((row) => driven[row] + [3, -0.5, 0.2].reduce((sum, value, column) => sum + mass[6 * row + column] * value, 0));
    for (const [k, value] of [-pz - 0.5 * py, 0.5 * px - 2 * pz, 2 * py + px].entries()) near(moved[3 + k], still[3 + k] + value, 1e-9);
  });

  test("a body that leaves a fluid leaves its momentum there", (): void => {
    // The surface cuts the ball at its middle with the area pi r^2 at 2 m/s.
    const reader = prepare([sphere(0.3)], [fluid()], { face: 0, round: 0, spin: false });
    const rest = read(reader, state())[1];
    const loss = ((3 / (4 * 0.3)) * 2) * (2 / 3) * Math.PI * 27 * 2;
    near(read(reader, state(undefined, [0, 2, 0]))[1] - rest, -loss, 1e-9);
    near(read(reader, state(undefined, [0, -2, 0]))[1], rest, 1e-9);
  });

  test("a fluid with a surface takes the place of one that fills all space", (): void => {
    const [air, water] = [fluid({ bounded: false, density: 1.2 }), fluid({ statement: 4 })];
    near(read(prepare([sphere(0.5)], [air, water]), state())[1], (9.81 * 1001.2 * Math.PI) / 12, 1e-8);
    // Of two at one place the first one stays, and the other acts when that one has ended.
    const two = ask([sphere(0.5)], [{ ...air, during: { start: 0, end: 300 } }, { ...air, statement: 4, density: 2, during: { start: 200, end: 600 } }]);
    assert.ok(!two.success);
    assert.deepEqual(two.errors.map(({ kind, value }) => [kind, value]), [["conflict", [3, 4, 200, 300]]]);
    for (const [second, density] of [[100, 1.2], [250, 1.2], [299.9, 1.2], [300, 2], [500, 2]] as const)
      near(read(two.value, state(), second)[1], (9.81 * density * Math.PI) / 6, 1e-8);
    assert.ok(two.value.jumps.includes(300) && !two.value.jumps.includes(200));
  });

  test("two fluids that meet for two seconds only are found to meet", (): void => {
    // The upper one hangs 0.001 (t - 180)^2 - 0.001 metres above the lower one, turned over.
    const hangs = (deep: number): AutoMoviePhysicsInfluencePreparing.IFrameMoving => ({ type: "moves", move: {
      place: { kind: "place", width: 3, times: Float64Array.of(0, 600), coefficients: Float64Array.of(0, 0, 0, 0, 32.4 - deep, -0.36, 0.001, 0, 0, 0, 0, 0) },
      attitude: curve("attitude", [1, 0, 0, 0]),
    } });
    const pair = (deep: number): ReturnType<typeof ask> => ask([sphere(0.5)], [fluid(), fluid({ statement: 4, surface: hangs(deep) })]);
    const met = pair(0.001);
    assert.ok(!met.success);
    assert.equal(met.errors[0].kind, "conflict");
    assert.ok(pair(-0.001).success);
  });

  test("gusts keep the stated mean and spread and grow with the height", (): void => {
    // Without a viscosity and with the coefficient 1 the push tells the speed.
    const blow = (seed: string): ((second: number, height: number) => number) => {
      const law = fluid({ bounded: false, density: 2, flow: vector(10), gusts: { intensity: 0.2, length: 5, seed }, shear: { reference: 10, exponent: 0.2 } });
      const reader = prepare([sphere(Math.sqrt(1 / Math.PI))], [law], { face: 1, round: 1 });
      return (second, height): number => {
        const [push] = read(reader, state([0, height, 0]), second);
        return Math.sign(push) * Math.sqrt(Math.abs(push));
      };
    };
    for (const seed of ["north", "south"]) {
      const wind = blow(seed);
      const all = Array.from({ length: 2400 }, (_, k) => wind(k / 4, 10));
      const mean = all.reduce((sum, value) => sum + value, 0) / all.length;
      near(mean, 10, 0.2);
      near(Math.sqrt(all.reduce((sum, value) => sum + (value - mean) ** 2, 0) / all.length), 2, 0.2);
      near(wind(7, 20) / wind(7, 10), Math3.pow(2, 0.2), 1e-9);
      near(wind(7, -1), 0, 0);
    }
    assert.notEqual(blow("north")(7, 10), blow("south")(7, 10));
  });

  test("a law that names links and solids reaches these alone", (): void => {
    const links = [1, 10].map((mass) => ({ mass, centre: vector(), solids: [box(0.5, 0.5, 0.5), box(0.05, 0.05, 0.05)], flow: null, moves: null }));
    const pushed = (laws: readonly Law[]): number => {
      const reader = AutoMoviePhysicsInfluencePreparing.prepare({ gravity: vector(0, -9.81), interval, tolerance: 0.001, laws, body: { body: 0, links } });
      assert.ok(reader.success);
      return read(reader.value, state([0, -5, 0]))[1];
    };
    const field: AutoMoviePhysicsInfluencePreparing.ILaw.IField = { ...base, type: "field", on: [0], in: world, even: vector(0, 2), central: 0 };
    near(pushed([{ ...field, only: [{ body: 0, link: 1, solids: null }] }]), 20, 1e-12);
    near(pushed([{ ...field, only: [] }]), 0, 0);
    near(pushed([fluid({ only: [{ body: 0, link: 0, solids: [1] }] })]), 9.81, 1e-9);
    // Two fluids at one place that reach different solids do not meet.
    near(pushed([fluid({ only: [{ body: 0, link: 0, solids: [1] }] }), fluid({ statement: 4, density: 2000, only: [{ body: 0, link: 1, solids: [1] }] })]), 3 * 9.81, 1e-9);
  });

  test("a push is told with its second and is in none of the forces", (): void => {
    const reader = prepare([box(0.5, 0.5, 0.5)], [{ ...base, type: "impulse", during: { start: 2, end: 2 }, at: link(0, 1, 0), in: world, impulse: vector(3), moment: vector(0, 5) }]);
    assert.deepEqual(reader.jumps, [2]);
    assert.deepEqual([...read(reader, state(), 2)], [0, 0, 0, 0, 0, 0]);
    const [push] = reader.pushes;
    assert.deepEqual([push.second, push.statement], [2, 3]);
    const out = new Float64Array(6);
    // Turned by a quarter about z, the place lies at (-1, 0, 0) from the root, and the axes of the push stay.
    push.read(state([4, 0, 0], undefined, undefined, [0, 0, Math.sqrt(0.5), Math.sqrt(0.5)]), out);
    for (const [k, value] of [3, 0, 0, 0, 5, 0].entries()) near(out[k], value, 1e-12);
    assert.deepEqual(reader.release(3).pushes, []);
  });

  test("a field pulls each weight alike, and one with a centre pulls a long body apart", (): void => {
    const field = (change: Partial<AutoMoviePhysicsInfluencePreparing.ILaw.IField>): Law => ({ ...base, type: "field", on: [0], in: world, even: null, central: 0, ...change });
    for (const mass of [0.5, 700]) near(read(prepare([], [field({ even: vector(2) })], null, mass), state())[0], 2 * mass, 1e-9);
    assert.ok(prepare([], [field({ even: vector(2) })]).even);
    const [x, y] = read(prepare([], [field({ central: 40 })]), state([3, 4, 0]));
    near(x, (-40 * 3) / 125, 1e-12);
    near(y, (-40 * 4) / 125, 1e-12);
    // Of two links the nearer one is pulled harder, which turns the body.
    const pair = AutoMoviePhysicsInfluencePreparing.prepare({
      gravity: vector(), interval, tolerance: 0.001, laws: [field({ central: 40 })],
      body: { body: 0, links: [1, -1].map((side) => ({ mass: 1, centre: vector(side, 0, 0), solids: [], flow: null, moves: null })) },
    });
    assert.ok(pair.success);
    near(read(pair.value, state([0, 2, 0]))[5], 0, 1e-12);
    near(read(pair.value, state([1, 2, 0]))[5], (-40 * 2) / Math3.pow(8, 1.5) + (40 * 2) / 8, 1e-12);
    // A mass that nobody stated is that of the volume in water, or one kilogram without one.
    for (const [solids, mass] of [[[box(0.1, 0.1, 0.1)], 8], [[], 1]] as const) {
      const assumed = ask(solids, [field({ even: vector(2) })], null, null);
      assert.ok(assumed.success);
      assert.equal(assumed.warnings?.[0]?.kind, "missing");
      near(read(assumed.value, state())[0], 2 * mass, 1e-9);
    }
    // Inside of a ball only what lies nearer to its middle than the centre of the field pulls.
    const whole = prepare([sphere(0.5)], [field({ central: 40 })]);
    assert.deepEqual(whole.limits, []);
    near(read(whole, state([0.2, 0, 0]))[0], (-40 * 0.2) / 0.125, 1e-9);
    near(read(whole, state([0.9, 0, 0]))[0], -40 / 0.81, 1e-9);
    // A long block whose end is nearer to the centre is turned towards it, by no more than it is pulled.
    const block = read(prepare([box(1, 0.1, 0.1)], [field({ central: 40 })]), state([1, 0.5, 0]));
    assert.ok(block[0] < 0 && block[1] < 0 && block[5] > 0);
    // The line of the pull runs through the centre of the field: the moment about the root is (0 - r) x F.
    near(block[5], -1 * block[1] + 0.5 * block[0], 1e-9);
    // Where no solid bounds a volume the limit tells how deep the centre is within the link.
    const shell: IAutoMovieRigSolid = {
      ...at, kind: "mesh", id: "shell", closed: false, positions: Float64Array.of(-0.5, 0, 0, 0.5, 0, 0, 0, 0.5, 0, 0, -0.5, 0), indices: Uint32Array.of(0, 1, 2, 1, 0, 3),
    };
    const reader = prepare([shell], [field({ central: 40 })]);
    const [limit] = reader.limits;
    assert.equal(limit.type, "inside");
    near(limit.over(1, state([0.2, 0, 0])), 0.3, 1e-12);
    near(limit.over(1, state([0.9, 0, 0])), -0.4, 1e-12);
    near(read(reader, state([0.2, 0, 0]))[0], -40 / 0.04, 1e-9);
  });

  test("a cord pulls only when it is too long, alike in all its parts", (): void => {
    const tie = (length: IAutoMovieStagedCurve, over: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = [], damping: number = 0): Law => ({
      ...base, type: "tie", a: moves([0, 3, 0]), over, b: link(0, 0, 0), length, stretch: 500, damping, breaks: null,
    });
    near(read(prepare([], [tie(curve("scalar", [2.5]))]), state())[1], 100, 1e-9);
    assert.equal(read(prepare([], [tie(curve("scalar", [3.5]))]), state())[1], 0);
    // Over a point 4 m aside it is 5 + 4 m long, and pulls to that side.
    near(read(prepare([], [tie(curve("scalar", [7.2]), [moves([4, 0, 0])])]), state())[0], (500 * 1.8) / 7.2, 1e-9);
    // A point of the body in between is pressed by both parts, and the whole tie by both ends.
    const loop = prepare([], [{ ...base, type: "tie", a: moves([-3, 4, 0]), over: [link(0, 0, 0)], b: moves([3, 4, 0]), length: curve("scalar", [8]), stretch: 400, damping: 0, breaks: null }]);
    near(read(loop, state())[1], 2 * 100 * 0.8, 1e-9);
    near(read(loop, state())[0], 0, 1e-12);
    // It is wound in by 0.1 m/s for two seconds: 2.5 - 0.1 at the second 1, with its rate in the damping.
    const strain = 3 / 2.4 - 1;
    const wound: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2, 600), coefficients: Float64Array.of(2.5, -0.1, 0, 0, 2.3, 0, 0, 0) };
    near(read(prepare([], [tie(wound, [], 30)]), state())[1], 500 * strain + (30 * 3 * 0.1) / (2.4 * 2.4), 1e-9);
    // It parts at its bound, and released it does nothing. One without a length is left out.
    const weak = prepare([], [{ ...tie(curve("scalar", [2.5])), breaks: 80 } as Law]);
    near(weak.limits[0].over(1, state()), 20, 1e-9);
    near(weak.limits[0].over(1, state([0, 0.2, 0])), -20, 1e-9);
    const loose = weak.release(3);
    assert.equal(loose.limits.length, 0);
    assert.equal(read(loose, state())[1], 0);
    const none = ask([], [tie(curve("scalar", [1], [-1]))]);
    assert.ok(!none.success);
    assert.equal(none.errors[0].kind, "range");
    assert.equal(read(none.value, state())[1], 0);
  });

  test("a force acts in its time, by its size and at its place", (): void => {
    const push: Law = {
      statement: 1, during: { start: 2, end: 5 }, size: curve("scalar", [0], [0.5]),
      type: "force", at: link(0, 0, 2), in: moves([9, 9, 9], [], [0, 0, Math.SQRT1_2, Math.SQRT1_2]), force: vector(6), moment: vector(0, 0, 1),
    };
    const reader = prepare([], [push]);
    assert.deepEqual([...reader.jumps], [2, 5]);
    assert.ok(!reader.even);
    // The axes turn X to Y. At the second 4 the size is 2.
    for (const [k, value] of [0, 12, 0, -24, 0, 2].entries()) near(read(reader, state(), 4)[k], value, 1e-12);
    for (const second of [1.9, 5]) assert.ok(read(reader, state(), second).every((value) => value === 0));
  });

  test("a push at one second is only a jump, and nothing acts unless it is stated", (): void => {
    const push: Law = { ...base, during: { start: 7, end: 7 }, type: "impulse", at: link(0, 0, 0), in: world, impulse: vector(5), moment: null };
    const reader = prepare([], [push]);
    assert.deepEqual([...reader.jumps], [7]);
    assert.ok(read(reader, state(), 7).every((value) => value === 0));
    const other = prepare([sphere(1)], [fluid({ on: [5] })]);
    assert.ok(other.even);
    assert.ok(read(other, state([0, -3, 0], [4, 4, 4])).every((value) => value === 0));
  });

  test("an open surface displaces nothing, and a wind pushes it", (): void => {
    const sheet: IAutoMovieRigSolid = { ...at, kind: "mesh", id: "sail", closed: false, positions: Float64Array.of(0, 0, 0, 2, 0, 0, 0, 0, 2), indices: Uint32Array.of(0, 2, 1) };
    const sunk = ask([sheet], [fluid()]);
    assert.ok(sunk.success);
    assert.equal(sunk.warnings?.[0]?.kind, "missing");
    near(read(sunk.value, state([0, -3, 0]))[1], 0, 1e-12);
    near(read(prepare([sheet], [fluid({ bounded: false, density: 1.2, flow: vector(0, 5, 0) })], { face: 1.2 }), state())[1], 0.5 * 1.2 * 1.2 * 2 * 25, 1e-9);
  });

  test("a plate that states nothing has the push that is measured for its sides", (): void => {
    const plate = (wide: number, long: number, rotation: IAutoMovieQuaternion = still): IAutoMovieRigSolid => ({
      kind: "mesh", id: "plate", material: "stuff", transform: { position: vector(), rotation }, closed: false,
      positions: Float64Array.of(-wide, 0, -long, wide, 0, -long, wide, 0, long, -wide, 0, long).map((value) => value / 2), indices: Uint32Array.of(0, 2, 1, 0, 3, 2),
    });
    const push = (solid: IAutoMovieRigSolid, flow: IAutoMovieVector3): Float64Array => read(prepare([solid], [fluid({ bounded: false, density: 1.2, flow })]), state());
    // White, Fluid Mechanics, table 7.3: plates by their sides, across the stream. The endless one is 2.
    for (const [ratio, measured] of [[1, 1.18], [5, 1.2], [10, 1.3], [20, 1.5], [1000, 2]] as const)
      for (const [wide, long] of [[1, ratio], [ratio, 1]] as const)
        near(push(plate(wide, long), vector(0, 5, 0))[1] / (0.5 * 1.2 * ratio * 25), measured, 0.03 * measured);
    // Turned with the stream, it is pushed as hard.
    const quarter = { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 };
    near(push(plate(1, 10, quarter), vector(5, 0, 0))[0], push(plate(1, 10), vector(0, 5, 0))[1], 1e-9);
  });

  test("a side that states its own push has it against the stream, and shares it in between", (): void => {
    const sheet: IAutoMovieRigSolid = { ...at, kind: "mesh", id: "bowl", closed: false, positions: Float64Array.of(0, 0, 0, 2, 0, 0, 0, 0, 2), indices: Uint32Array.of(0, 2, 1) };
    // 2 square metres that meet a stream of 5 m/s of air. Up is the hollow side.
    const push = (flow: IAutoMovieVector3, sides: IAutoMovieRigFlow["sides"]): number =>
      read(prepare([sheet], [fluid({ bounded: false, density: 1.2, flow })], { face: 0.4, sides }), state())[1] / (0.5 * 1.2 * 2 * 25);
    const hollow = { out: vector(0, 1, 0), face: 1.4 };
    near(push(vector(0, -5, 0), [hollow]), -1.4, 1e-12);
    near(push(vector(0, 5, 0), [hollow]), 0.4, 1e-12);
    // At 60 degrees from the side the square of the cosine is a quarter.
    const law = ((4 + Math.PI) * 0.5) / (4 + Math.PI * 0.5);
    near(push(vector(5 * Math.sqrt(0.75), -2.5, 0), [hollow]), -(0.25 * 1.4 + 0.75 * 0.4) * law, 1e-9);
    // Two sides that lie alike share what one would take.
    near(push(vector(0, -5, 0), [hollow, { ...hollow, face: 1 }]), -1.2, 1e-12);
  });

  test("what cannot be read is left out, and the rest still acts", (): void => {
    const push: Law = { ...base, statement: 1, type: "force", at: link(0, 0, 0), in: world, force: vector(7), moment: null };
    const left = ask([], [
      { ...base, type: "tie", a: { ...link(0, 0, 0), body: 8 }, over: [], b: link(0, 0, 0), length: curve("scalar", [1]), stretch: 5, damping: 0, breaks: null },
      { ...push, statement: 4, at: world }, push,
    ]);
    assert.ok(!left.success);
    assert.deepEqual(left.errors.map(({ kind }) => kind), ["reference", "unsupported"]);
    assert.deepEqual([...read(left.value, state())], [7, 0, 0, 0, 0, 0]);
  });
});

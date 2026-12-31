import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigFlow, IAutoMovieRigSolid, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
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

  /** Nothing but the lift of what they displace. */
  const calm: IAutoMovieRigFlow = { drag: 0, settles: 0 };

  test("signed tie ranges enclose nearby moving roots, slack, a size jump and release", (): void => {
    const tie: AutoMoviePhysicsInfluencePreparing.ILaw.ITie = {
      ...base, type: "tie", a: world, over: [], b: link(0, 0, 0),
      during: { start: 1, end: 3 }, stretch: 10, damping: 2, breaks: 4,
      length: curve("scalar", [1], [0.1]),
      size: { kind: "scalar", width: 1, times: Float64Array.of(0, 2, 600),
        coefficients: Float64Array.of(1, 0, 0, 0, 0.1, 0, 0, 0) },
    };
    const reader = prepare([], [tie]);
    const limit = reader.limits[0]!;
    const range = limit.bound?.range;
    assert.ok(range);
    const pace = { speed: 0.3, turning: 0, acceleration: 0, twist: 0 };
    const apart = { place: 0.01, speed: 0.05, turn: 0, turning: 0 };
    const root = state([2, 0, 0], [0.3, 0, 0]);
    const [least, greatest] = range(1, 1.1, root, pace, apart);
    assert.ok(least > 0 && greatest < 6);
    for (const time of [0, 0.027, 0.09, 0.1])
      for (const side of [-1, 1]) {
        const speed: number = 0.3 + side * 0.05;
        const over: number = limit.over(1 + time, state([2 + time * speed + side * 0.005, 0, 0], [speed, 0, 0]));
        assert.ok(least <= over && over <= greatest);
      }
    const jump = range(1.99, 2, root, pace, apart);
    assert.ok(jump[0] <= limit.over(2, root) && jump[1] >= limit.over(1.99, root));
    assert.ok(range(2, 2.1, root, pace, apart)[1] < 0);
    assert.equal(range(2.9, 3, root, pace, apart)[0], -Infinity);
    assert.deepEqual(range(3, 4, root, pace, apart), [-Infinity, -Infinity]);
    const slack = range(1, 1.1, state(), pace, apart);
    assert.ok(slack[0] <= -4 && slack[1] >= -4 && slack[1] < 0);
    assert.equal(reader.release(tie.statement).limits.length, 0);
    const reversed = prepare([], [{ ...tie, size: curve("scalar", [-1]) }]).limits[0]!;
    const negative = reversed.bound!.range!(1, 1.1, root, pace, apart);
    assert.ok(negative[0] <= reversed.over(1, root) && negative[1] < -4);
    const told: AutoMoviePhysicsInfluencePreparing.IFrameTold = {
      type: "told", read: (_, out) => out.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]),
    };
    assert.equal(prepare([], [{ ...tie, a: told }]).limits[0]!.bound?.range, undefined);
  });

  test("reuses the prepared solid through immersion edits and restores the fresh force and findings", () => {
    let transforms = 0;
    const solid = {
      ...box(0.5, 0.5, 0.5),
      get transform() { ++transforms; return at.transform; },
    };
    const result = ask([solid], [fluid()], calm, null);
    assert.ok(result.success);
    const prepared = transforms;
    assert.ok(prepared > 0);
    const root = state();
    for (const height of [0, 1, -1, 0]) {
      root[1] = height;
      const force = read(result.value, root);
      assert.equal(transforms, prepared);
      const fresh = ask([box(0.5, 0.5, 0.5)], [fluid()], calm, null);
      assert.ok(fresh.success);
      assert.deepEqual(result.warnings, fresh.warnings);
      assert.deepEqual(force, read(fresh.value, state([0, height, 0])));
      near(force[1]!, 9810 * (height === 0 ? 0.5 : height < 0 ? 1 : 0), 1e-6);
    }
  });

  test("ties share one placement until the second or the root state changes", (): void => {
    let placements: number = 0;
    const motion = moves([0, 0, 0], [1, 0, 0]).move;
    const result = AutoMoviePhysicsInfluencePreparing.prepare({
      gravity: vector(0, -9.81, 0), interval, tolerance: 0.001,
      body: { body: 0, links: [{ mass: 1, centre: vector(), solids: [], flow: null,
        get moves() {
          ++placements;
          return motion;
        } }] },
      laws: Array.from({ length: 8 }, (_, statement): Law => ({
        ...base, statement, type: "tie", a: world, b: link(0, 0, 0), over: [],
        length: curve("scalar", [0.5]), stretch: 10, damping: 1, breaks: 1,
      })),
    });
    assert.ok(result.success);
    placements = 0;
    const root = state();
    const over = (second: number): number[] => result.value.limits.map((limit) => limit.over(second, root));
    const first = over(1);
    assert.equal(first.length, 8);
    root[0] = 1;
    const moved = over(1);
    root[7] = 1;
    const faster = over(1);
    const later = over(2);
    assert.ok(first.every((pull, k) => pull < moved[k] && moved[k] < faster[k] && faster[k] < later[k]));
    assert.equal(placements, 4);
  });

  test("Prepare active influence readers once per declaration and solid", () => {
    const central: Law = { ...base, type: "field", on: [0], in: world, even: null, central: 40 };
    const even: Law = { ...central, even: vector(2), central: 0 };
    const totals: number[][] = [];
    for (const count of [8, 16]) {
      const visits = Array<number>(count).fill(0);
      const rotations = Array<number>(count).fill(0);
      const solids = visits.map((_, i): IAutoMovieRigSolid => ({
        kind: "mesh", id: "tet" + i, material: "stuff", closed: true,
        get transform() {
          ++rotations[i]!;
          return at.transform;
        },
        positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
        get indices() {
          ++visits[i]!;
          return Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3);
        },
      }));
      const origin = state([3, -4, 0]);
      function countWork(laws: Law[], mass: number | null): Float64Array {
        visits.fill(0);
        rotations.fill(0);
        const result = ask(solids, laws, calm, mass);
        assert.ok(result.success);
        const first = read(result.value, origin);
        assert.deepEqual(read(result.value, origin), first);
        const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
        totals.push([sum(visits), sum(rotations)]);
        return first;
      }
      assert.equal(countWork([even], 3)[0], 6);
      assert.deepEqual(countWork([{ ...central, on: [1] }], null), new Float64Array(6));
      const water = fluid({ only: [{ body: 0, link: 0, solids: [1] }] });
      near(countWork([water], 3)[1], 9810 / 6, 1e-9);
      const field = countWork([central, central], null);
      const mass = Array.from({ length: count }).reduce<number>((v) => v + 1 / 6, 0) * 1000;
      near(field[0]!, -2 * 40 * 3 * mass / 125, 1e-9);
      near(field[1]!, 2 * 40 * 4 * mass / 125, 1e-9);
      assert.deepEqual(countWork([central, water], null), countWork([water, central], null));
      assert.deepEqual(countWork([central, central], null), field);
    }
    assert.deepEqual(totals, [8, 16].flatMap((n) => [
      [0, 0], [0, 0], [1, 1], [n, 0], [n, 1], [n, 1], [n, 0],
    ]));
  });

  test("a solid is borne by the weight of what lies below the surface", (): void => {
    for (const [height, share] of [[0, 0.5], [-0.25, 0.75], [-3, 1], [2, 0]] as const)
      near(read(prepare([box(0.5, 0.5, 0.5)], [fluid()]), state([0, height, 0]))[1], 9810 * share, 1e-6);
    // Wholly below it is the volume, also of a hollow one.
    const outline = [[-1, 0], [1, 0], [1, 1], [0.9, 1], [0.9, 0.1], [-0.9, 0.1], [-0.9, 1], [-1, 1]] as const;
    const sides = outline.flatMap((_, k) => { const next = (k + 1) % 8; return [k, next + 8, k + 8, k, next, next + 8]; });
    const lid = [[0, 1, 4], [0, 4, 5], [1, 2, 3], [1, 3, 4], [0, 5, 6], [0, 6, 7]] as const;
    for (const [solid, volume] of [
      [sphere(0.5), Math.PI / 6],
      [{ ...at, kind: "cylinder", id: "tube", radius: 0.1, halfLength: 0.3 }, Math.PI * 0.006],
      [{ ...at, kind: "capsule", id: "pill", radius: 0.1, halfLength: 0.3 }, Math.PI * (0.006 + 0.004 / 3)],
      [{ ...at, kind: "hull", id: "wedge", points: [-1, 1].flatMap((z) => [vector(-1, 1, z), vector(1, 1, z), vector(0, 0, z)]) }, 2],
      [{
        ...at, kind: "mesh", id: "boat", closed: true,
        positions: Float64Array.from([-2, 2].flatMap((z) => outline.flatMap(([x, y]) => [x, y, z]))),
        indices: Uint32Array.from([...sides, ...lid.flatMap(([a, b, c]) => [a, c, b, a + 8, b + 8, c + 8])]),
      }, 4 * 0.38],
    ] as const satisfies readonly (readonly [IAutoMovieRigSolid, number])[])
      near(read(prepare([solid], [fluid()]), state([0, -9, 0]))[1], 9810 * volume, 1e-7 * volume * 9810);
    // A plane through the middle of a solid that is alike on both sides halves it at any tilt.
    for (let turn: number = 0.1; turn < 3; turn += 0.3) {
      const attitude = [Math.sin(turn) * 0.6, 0, Math.sin(turn) * 0.8, Math.cos(turn)];
      near(read(prepare([box(0.1, 0.4, 0.9)], [fluid()]), state(undefined, undefined, undefined, attitude))[1], 9810 * 0.144, 1e-8);
    }
  });

  test("a floating beam rights itself nearly as its metacentre says", (): void => {
    // A quarter of it is in water: 1 m wide, 0.5 m high, 2 m long, turned by a degree.
    const angle = Math.PI / 180;
    const [, , , , , moment] = read(prepare([box(0.5, 0.25, 1)], [fluid()]), state([0, 0.125, 0], undefined, undefined, [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)]));
    near(moment / (-9810 * (2 / 12 - 0.25 * 0.1875) * Math.sin(angle)), 1, 0.25);
  });

  test("what breaks the surface settles there, and what is sunk does not", (): void => {
    // Half in, its block of water is 0.5 m deep, and at 1 it is slowed by twice its mass times the root of g / d.
    const [speed, swing] = [0.2, Math.sqrt(9.81 / 0.5)];
    for (const [settles, share] of [[1, 1], [0.5, 0.5], [undefined, 0.25], [0, 0]] as const) {
      const block = prepare([box(0.5, 0.5, 0.5)], [fluid()], { drag: 0, ...(settles === undefined ? {} : { settles }) });
      for (const way of [-1, 1])
        near(read(block, state(undefined, [0, way * speed, 0]))[1], 4905 - way * share * 1000 * swing * speed, 1e-6);
      near(read(block, state([0, -3, 0], [0, speed, 0]))[1], 9810, 1e-6);
      // Along the surface nothing holds it.
      near(read(block, state(undefined, [speed, 0, 0]))[0], 0, 1e-9);
    }
  });

  test("a thing on waves lies at their height, along their slope and goes with them", (): void => {
    const [level, high, long] = [3, 0.3, 20];
    const sea = fluid({
      surface: moves([0, 2, 0]), waves: { type: "gerstner", level: 1, waves: [{ amplitude: high, length: long, direction: vector(1), steepness: 0 }] },
    });
    const height = (x: number): number => level + high * Math.cos((2 * Math.PI * x) / long);
    const ball = prepare([sphere(0.1)], [sea], calm);
    for (const x of [-7, 0, 3, 5, 10, 12.5]) {
      near(read(ball, state([x, height(x), 0]), 0)[1] / (9.81 * 1000 * (4 / 3) * Math.PI * 1e-3), 0.5, 0.01);
      near(read(ball, state([x, height(x) + 0.2, 0]), 0)[1], 0, 0);
    }
    // Where the water falls along X a level beam is turned down there, and one that leans with it is not.
    const beam = prepare([box(1, 0.1, 0.2)], [sea], calm);
    const turned = (angle: number): number => read(beam, state([long / 4, level, 0], undefined, undefined, [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)]), 0)[5];
    const slope = Math.atan((-2 * Math.PI * high) / long);
    assert.ok(turned(0) < 0 && Math.abs(turned(slope)) < -0.05 * turned(0), `${turned(0)}, ${turned(slope)}`);
    // Without horizontal particle displacement, drag alone has no X component.
    const vertical = prepare([sphere(0.1)], [sea], { drag: 1, settles: 0 });
    for (const x of [0, long / 2])
      near(read(vertical, state([x, height(x), 0]), 0)[0], 0, 1e-12);
    // A circular orbit has horizontal reach equal to the amplitude. Water
    // goes with the wave on its crest and against it in its trough.
    const drifts = prepare([sphere(0.1)], [fluid({
      surface: sea.surface,
      waves: { type: "gerstner", level: 1, waves: [{ amplitude: high, length: long, direction: vector(1), steepness: 2 * Math.PI * high / long }] },
    })]);
    assert.ok(read(drifts, state([0, height(0), 0]), 0)[0] > 0 && read(drifts, state([long / 2, height(long / 2), 0]), 0)[0] < 0);
    // Waves that cannot be are told, and the surface stays plain.
    const flat = ask([sphere(0.1)], [{ ...sea, waves: { type: "gerstner", level: 1, waves: [{ amplitude: -1, length: long, direction: vector(1), steepness: 0 }] } }], calm);
    assert.ok(!flat.success);
    assert.deepEqual(flat.errors.map(({ kind }) => kind), ["range"]);
    near(read(flat.value, state([0, 2, 0]))[1], (9.81 * 1000 * (2 / 3)) * Math.PI * 1e-3, 1e-9);
  });

  test("a stream pushes by one number over the area that is shown to it", (): void => {
    const air = fluid({ bounded: false, density: 1.2 });
    const sail: IAutoMovieRigSolid = { ...at, kind: "mesh", id: "sail", closed: false, positions: Float64Array.of(0, 0, 0, 0, 2, 0, 0, 0, 2), indices: Uint32Array.of(0, 1, 2) };
    const rod: IAutoMovieRigSolid = { ...at, kind: "cylinder", id: "rod", radius: 0.1, halfLength: 0.5 };
    for (const [solid, shown] of [[sphere(0.5), Math.PI / 4], [box(0.1, 0.2, 0.3), 0.24], [rod, 0.2], [sail, 2]] as const)
      for (const drag of [undefined, 0.4, 2]) {
        const push = read(prepare([solid], [air], drag === undefined ? null : { drag }), state(undefined, [3, 0, 0]))[0];
        near(push, -0.5 * 1.2 * (drag ?? 1) * shown * 9, 1e-9);
      }
    // Along its plane a sail is not pushed, and a cube is by the same area from every side.
    near(read(prepare([sail], [air]), state(undefined, [0, 0, 3]))[2], 0, 1e-12);
    const cube = read(prepare([box(0.5, 0.5, 0.5)], [air]), state(undefined, [1.8, 0, 2.4]));
    near(cube[0], -0.6 * 9 * 0.6, 1e-9);
    near(cube[2], -0.6 * 9 * 0.8, 1e-9);
    // Half in water it has a half of the push.
    near(read(prepare([sphere(0.5)], [fluid()]), state(undefined, [2, 0, 0]))[0], (-500 * 4 * Math.PI) / 8, 1e-8);
  });

  test("a push that no rig states is told once for a body and its fluid, with the links and the number", (): void => {
    const told = (laws: readonly Law[], ...flows: readonly (IAutoMovieRigFlow | null)[]) => {
      const { warnings = [] } = AutoMoviePhysicsInfluencePreparing.prepare({
        gravity: vector(0, -9.81, 0), interval, tolerance: 0.001, laws,
        body: { body: 0, links: flows.map((flow, link) => ({ mass: 1, centre: vector(), flow, solids: [sphere(0.5), sphere(0.2)], moves: link === 0 ? null : moves([0, 2, 0]).move })) },
      });
      return warnings.map(({ kind, value }) => [kind, value]);
    };
    const air = fluid({ bounded: false, density: 1.2 });
    assert.deepEqual(told([air], null, { drag: 0.4 }, { lift: 1 }), [["missing", [air.statement, 0, 1, 0, 2]]]);
    assert.deepEqual(told([air], { drag: 0.4 }, { drag: 0 }), []);
    // What weighs nothing pushes nothing but by its thickness.
    assert.deepEqual(told([{ ...air, density: 0, viscosity: 1 }], null), []);
  });

  test("a share of settling that no rig states is told where a surface makes it act", (): void => {
    const told = (law: Law, solid: IAutoMovieRigSolid, flow: IAutoMovieRigFlow) =>
      (ask([solid], [law], flow).warnings ?? []).map(({ kind, value }) => [kind, value]);
    assert.deepEqual(told(fluid(), sphere(0.5), { drag: 1 }), [["missing", [3, 0, 0.25, 0]]]);
    assert.deepEqual(told(fluid(), sphere(0.5), { drag: 1, settles: 0 }), []);
    // Without a surface, a weight or a volume nothing swings.
    assert.deepEqual(told(fluid({ bounded: false }), sphere(0.5), { drag: 1 }), []);
    assert.deepEqual(told(fluid({ density: 0 }), sphere(0.5), { drag: 1 }), []);
    const sail: IAutoMovieRigSolid = { ...at, kind: "mesh", id: "sail", closed: false, positions: Float64Array.of(0, 0, 0, 0, 2, 0, 0, 0, 2), indices: Uint32Array.of(0, 1, 2) };
    assert.deepEqual(told(fluid({ density: 1.2 }), sail, { drag: 1 }), []);
  });

  test("a rule that may name no frame is told when nobody takes such seconds, also inside of another", (): void => {
    const place = { position: vector(), rotation: still };
    const aimed = (undecided?: AutoMoviePhysicsInfluencePreparing.IFrameMade["undecided"]): AutoMoviePhysicsInfluencePreparing.IFrameMade => ({
      type: "made", at: place, rule: { type: "aimed", axis: vector(1), upright: null },
      members: [{ frame: world, weight: 1 }, { frame: world, weight: 0 }], ...(undecided === undefined ? {} : { undecided }),
    });
    const mean = (frame: AutoMoviePhysicsInfluencePreparing.IFrame): AutoMoviePhysicsInfluencePreparing.IFrameMade => ({ type: "made", at: place, members: [{ frame, weight: 1 }] });
    const doubts: string[] = [];
    const heard = aimed((_, doubt): void => void doubts.push(doubt));
    for (const [frame, count] of [[aimed(), 1], [mean(aimed()), 1], [heard, 0], [mean(heard), 0], [mean(world), 0]] as const) {
      const push: Law = { ...base, type: "force", at: link(0, 0, 0), in: frame, force: vector(2), moment: null };
      const answer = ask([], [push, push]);
      assert.ok(answer.success);
      assert.deepEqual((answer.warnings ?? []).map(({ kind, value }) => [kind, value]), count === 0 ? [] : [["missing", 3]]);
      // Heard or not, the push is the same.
      near(read(answer.value, state())[0], 4, 1e-12);
    }
    assert.ok(doubts.length > 0);
  });

  test("a thick fluid holds a ball as slow flow does", (): void => {
    const radius = 0.01;
    const syrup = prepare([sphere(radius)], [fluid({ bounded: false, viscosity: 1 })], calm);
    near(read(syrup, state(undefined, [0.3, 0, 0]))[0], -6 * Math.PI * radius * 0.3, 1e-12);
    near(read(syrup, state(undefined, undefined, [0, 5, 0]))[4], -8 * Math.PI * radius * radius * radius * 5, 1e-15);
  });

  test("spin lifts a ball only where that is stated", (): void => {
    const law = fluid({ bounded: false, density: 1.2 });
    const lift = (flow: IAutoMovieRigFlow): number => read(prepare([sphere(0.5)], [law], flow), state(undefined, [40, 0, 0], [0, 0, 9]))[1] - (9.81 * 1.2 * Math.PI) / 6;
    near(lift({ lift: 0.6 }), 0.6 * 1.2 * (Math.PI / 6) * 360, 1e-9);
    near(lift({}), 0, 1e-12);
  });

  test("a stream acts as the opposite speed does", (): void => {
    const shape = [box(0.1, 0.02, 0.25)];
    const turning = [1, 2, -1.5];
    const own = read(prepare(shape, [fluid({ bounded: false, viscosity: 0.01 })]), state([0, -2, 0], [1, 0.5, -0.3], turning));
    const law = fluid({ bounded: false, viscosity: 0.01, flow: vector(1, 0, 0), surface: moves([0, 0, 0], [1, -1, 0.5]) });
    const moved = read(prepare(shape, [law]), state([0, -2, 0], [3, -0.5, 0.2], turning));
    for (const [k, value] of own.entries()) near(moved[k], value, 1e-9);
  });

  test("a fluid takes what the ones before it leave of a solid", (): void => {
    const [air, water] = [fluid({ bounded: false, density: 1.2 }), fluid({ statement: 4 })];
    near(read(prepare([sphere(0.5)], [air, water]), state())[1], (9.81 * 1001.2 * Math.PI) / 12, 1e-8);
    // Of two that fill all space the first one stays, and the other acts when that one has ended.
    const two = ask([sphere(0.5)], [{ ...air, during: { start: 0, end: 300 } }, { ...air, statement: 4, density: 2, during: { start: 200, end: 600 } }]);
    assert.ok(!two.success);
    assert.deepEqual(two.errors.map(({ kind, value }) => [kind, value]), [["conflict", [3, 4, 200, 300]]]);
    for (const [second, density] of [[100, 1.2], [250, 1.2], [299.9, 1.2], [300, 2], [500, 2]] as const)
      near(read(two.value, state(), second)[1], (9.81 * density * Math.PI) / 6, 1e-8);
    assert.ok(two.value.jumps.includes(300));
    // Oil lies over water: half of the ball is in the one, and the rest of it in the other.
    const layers = ask([sphere(0.5)], [water, fluid({ statement: 5, density: 800, surface: moves([0, 1, 0]) })], { drag: 1, settles: 0.25 });
    assert.ok(layers.success);
    assert.deepEqual(layers.warnings?.map(({ kind, value }) => [kind, value]), [["missing", [4, 5, 0, 600]]]);
    near(read(layers.value, state())[1], (9.81 * 1800 * Math.PI) / 12, 1e-8);
  });

  test("gusts keep the stated mean and spread and grow with the height", (): void => {
    // Without a viscosity and with the coefficient 1 the push tells the speed.
    const blow = (seed: string): ((second: number, height: number) => number) => {
      const law = fluid({ bounded: false, density: 2, flow: vector(10), gusts: { intensity: 0.2, length: 5, seed }, shear: { reference: 10, exponent: 0.2 } });
      const reader = prepare([sphere(Math.sqrt(1 / Math.PI))], [law], { drag: 1 });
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
      near(wind(7, 20) / wind(7, 10), AutoMovieGeometryMath.pow(2, 0.2), 1e-9);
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

  test("rejects overflowing translations and velocities in told frames", () => {
    for (const slot of [0, 2, 12, 17]) {
      const reader = prepare([], [{
        ...base, type: "impulse", during: { start: 2, end: 2 },
        at: link(0, 1, 0), impulse: vector(3), moment: null,
        in: { type: "told", read: (_, out) => {
          out.fill(0);
          out[3] = out[7] = out[11] = 1;
          out[slot] = Number.MAX_VALUE * 2;
        } },
      }]);
      assert.throws(() => reader.pushes[0]!.read(state(), new Float64Array(6)), RangeError);
    }
  });

  test("shares a told frame within one read and refreshes it on the next read at the same second", () => {
    let calls = 0;
    let sign = 1;
    const axes: AutoMoviePhysicsInfluencePreparing.IFrameTold = {
      type: "told",
      read: (_, out) => {
        ++calls;
        out.fill(0);
        out[3] = out[7] = sign;
        out[11] = 1;
      },
    };
    const build = (direction: number) => prepare([], [1, 2].map((statement): Law => ({
      ...base,
      statement,
      type: "force",
      in: {
        type: "told",
        read: (_, out) => {
          out.fill(0);
          out[3] = out[7] = direction;
          out[11] = 1;
        },
      },
      at: link(0, 0, 0),
      force: vector(1),
      moment: null,
    })));
    const reader = prepare([], [1, 2].map((statement): Law => ({
      ...base, statement, type: "force", in: axes, at: link(0, 0, 0), force: vector(1), moment: null,
    })));
    const first = read(reader, state(), 1);
    assert.equal(first[0], 2);
    assert.equal(calls, 1);
    for (const next of [-1, 1]) {
      sign = next;
      const measured = read(reader, state(), 1);
      assert.deepEqual(measured, read(build(next), state(), 1));
      if (next === 1) assert.deepEqual(measured, first);
    }
    assert.equal(calls, 3);
  });

  test("shares placements across read and IPush.read without limits, reuses scratch on release and restores undecided doubts", () => {
    let placements = 0;
    const motion = moves([0, 0, 0], [1, 0, 0]).move;
    const pushLaw: Law = {
      ...base, statement: 9, type: "impulse", during: { start: 2, end: 2 },
      at: link(0, 1, 0), in: world, impulse: vector(3), moment: null,
    };
    const forceLaw: Law = {
      ...base, statement: 3, type: "force", at: link(0, 0, 0), in: world, force: vector(2), moment: null,
    };
    const prepared = AutoMoviePhysicsInfluencePreparing.prepare({
      gravity: vector(0, -9.81, 0), interval, tolerance: 0.001,
      body: {
        body: 0,
        links: [{
          mass: 1, centre: vector(), solids: [], flow: null,
          get moves() {
            ++placements;
            return motion;
          },
        }],
      },
      laws: [forceLaw, pushLaw],
    });
    assert.ok(prepared.success);
    placements = 0;
    const root = state();
    const out = new Float64Array(6);
    prepared.value.read(2, root, out);
    prepared.value.pushes[0]!.read(root, out);
    assert.equal(placements, 1);

    const Original = Float64Array;
    let f64Allocs = 0;
    let released: AutoMoviePhysicsInfluencePreparing.IReader;
    try {
      globalThis.Float64Array = new Proxy(Original, {
        construct(target, args) {
          ++f64Allocs;
          return Reflect.construct(target, args);
        },
      });
      released = prepared.value.release(9);
    } finally {
      globalThis.Float64Array = Original;
    }
    assert.equal(f64Allocs, 0);
    assert.deepEqual(released.pushes, []);
    const fresh = prepare([], [forceLaw]);
    assert.deepEqual(read(released, root, 2), read(fresh, root, 2));

    // Edit/restore parity for IFrameMade.undecided doubts and findings against fresh preparation.
    const makeAimed = (
      x: number,
      onDoubt: (second: number, doubt: string) => void,
    ): Law => ({
      ...base,
      type: "force",
      at: link(0, 0, 0),
      in: {
        type: "made",
        rule: { type: "aimed", axis: vector(1), upright: null },
        at: { position: vector(), rotation: still },
        members: [{ frame: world, weight: 1 }, { frame: moves([x, 0, 0]), weight: 0 }],
        undecided: onDoubt,
      },
      force: vector(4),
      moment: null,
    });
    const runAimed = (x: number) => {
      const doubts: [number, string][] = [];
      const res = ask([], [makeAimed(x, (s, d) => void doubts.push([s, d]))]);
      assert.ok(res.success);
      return { force: read(res.value, state(), 1), doubts, warnings: res.warnings };
    };
    const firstDoubt = runAimed(0);
    assert.ok(firstDoubt.doubts.length > 0);
    const clearAim = runAimed(2);
    assert.deepEqual(clearAim.doubts, []);
    const restoredDoubt = runAimed(0);
    assert.deepEqual(restoredDoubt, firstDoubt);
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

  test.each([1e-110, 1e110])("the inverse square at %s remains finite when the cube does not", (r) => {
    const field: Law = { ...base, type: "field", on: [0], in: world, even: null, central: r * r };
    const reader = prepare([], [field]);
    const start = state([r, 0, 0]);
    const [x, y, z] = read(reader, start);
    near(x, -1, 1e-14);
    assert.ok(y === 0 && z === 0);
    const pace = { speed: 0, turning: 0, acceleration: 0, twist: 0 };
    const peak = reader.size!.most(0, 0.001, start, pace);
    assert.ok(peak >= 1 && peak < 1.001);
    const { force } = reader.changes!.read(0, 0.001, start, start, { place: [0, 0, 0, 0], turn: [0, 0, 0, 0] });
    assert.ok(force.rest >= 1 && force.rest < 1.001);
  });

  test.each(["world", "link"])("the size of a %s field keeps a strong point pull finite", (frame) => {
    const field: Law = {
      ...base, type: "field", on: [0], even: null, central: 1e160, size: curve("scalar", [1e-160]),
      in: frame === "world" ? moves([1e-80, 0, 0]) : link(1e-80, 0, 0),
    };
    const [x, y, z] = read(prepare([], [field]), state());
    near(x / 1e160, 1, 1e-14);
    assert.ok(y === 0 && z === 0);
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
    near(read(pair.value, state([1, 2, 0]))[5], (-40 * 2) / AutoMovieGeometryMath.pow(8, 1.5) + (40 * 2) / 8, 1e-12);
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

  test.each([8, 16])("ties check the minimum over %i passes and the held end", (count): void => {
    const length = { ...curve("scalar", [1]), times: Float64Array.of(0, 1) };
    const tie = (change: Partial<IAutoMovieStagedCurve>): Law => ({
      ...base, type: "tie", a: moves([0, 3, 0]), over: [], b: link(0, 0, 0),
      length: { ...length, ...change }, stretch: 500, damping: 0, breaks: null,
    });
    const repeats = { count, rise: Float64Array.of(-1 / count) };
    assert.ok(ask([], [tie({ repeats })]).success);
    for (const change of [
      { repeats: { count, rise: Float64Array.of(-2 / count) } },
      { terminal: Float64Array.of(0) },
      { repeats, terminal: Float64Array.of(0.5) },
    ]) {
      const made = ask([], [tie(change)]);
      assert.ok(!made.success);
      assert.equal(made.errors[0].kind, "range");
      assert.equal(read(made.value, state(), count + 1)[1], 0);
    }
  });

  test.each(["terminal", "rise"])("a field with a changed %s cannot be folded into gravity", (kind): void => {
    const attitude = {
      ...world.move.attitude,
      times: Float64Array.of(0, 1),
      ...(kind === "terminal"
        ? { terminal: Float64Array.of(0, 0, 1, 1) }
        : { repeats: { count: 2, rise: Float64Array.of(0, 0, 1, 0) } }),
    };
    const reader = prepare([], [{
      ...base, type: "field", on: [0], even: vector(1), central: 0,
      in: { ...world, move: { ...world.move, attitude } },
    }]);
    near(read(reader, state(), 0.5)[0], 1, 1e-12);
    near(read(reader, state(), 1.5)[1], 1, 1e-12);
    assert.equal(reader.even, false);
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

  test("an open surface displaces nothing, and comes in over the tolerance", (): void => {
    const sheet: IAutoMovieRigSolid = { ...at, kind: "mesh", id: "sail", closed: false, positions: Float64Array.of(0, 0, 0, 2, 0, 0, 0, 0, 2), indices: Uint32Array.of(0, 2, 1) };
    const sunk = ask([sheet], [fluid()], { drag: 1.2 });
    assert.ok(sunk.success);
    assert.equal(sunk.warnings?.[0]?.kind, "missing");
    near(read(sunk.value, state([0, -3, 0]))[1], 0, 1e-12);
    // It has 2 square metres and sinks level at 5 m/s.
    for (const [height, share] of [[0.001, 0], [0.00025, 0.25], [0, 0.5], [-0.00025, 0.75], [-0.0005, 1], [-3, 1]] as const)
      near(read(sunk.value, state([0, height, 0], [0, -5, 0]))[1], share * 500 * 1.2 * 2 * 25, 1e-6);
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

  test("rescales prepare, IFrameTold.read, IFrameMade.undecided, and IPush.read across length, mass, and time units", (): void => {
    const sL: number = 2.5;
    const sM: number = 3.0;
    const sT: number = 1.6;
    const sF: number = (sM * sL) / (sT * sT);
    const sTau: number = sF * sL;
    const sP: number = (sM * sL) / sT;
    const sLmom: number = sP * sL;

    // 1. IFrameTold.read driving a force frame across rescaled units.
    const toldFrame = (scaleL: number, scaleV: number): AutoMoviePhysicsInfluencePreparing.IFrameTold => ({
      type: "told",
      read: (_second, out): void => {
        out.set([2 * scaleL, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.5 * scaleV, 0, 0, 0, 0, 0]);
      },
    });
    const runForces = (scaleL: number, scaleM: number, scaleT: number): {
      readonly wrench: Float64Array;
      readonly pushOut: Float64Array;
      readonly doubts: number;
    } => {
      const fScale: number = (scaleM * scaleL) / (scaleT * scaleT);
      const vScale: number = scaleL / scaleT;
      const rhoScale: number = scaleM / (scaleL ** 3);
      const pScale: number = (scaleM * scaleL) / scaleT;
      let doubts: number = 0;
      const made: AutoMoviePhysicsInfluencePreparing.IFrameMade = {
        type: "made",
        at: { position: vector(), rotation: still },
        rule: { type: "aimed", axis: vector(1, 0, 0), upright: null },
        members: [
          { frame: moves([0, 0, 0]), weight: 1 },
          { frame: moves([0, 0, 0]), weight: 0 },
        ],
        undecided: (): void => {
          ++doubts;
        },
      };
      const scaledInterval = { start: 0, end: 600 * scaleT };
      const res = AutoMoviePhysicsInfluencePreparing.prepare({
        gravity: vector(0, -9.81 * (scaleL / (scaleT * scaleT)), 0),
        interval: scaledInterval,
        tolerance: 0.001 * scaleL,
        body: {
          body: 0,
          links: [{ mass: 2 * scaleM, centre: vector(), solids: [box(0.5 * scaleL, 0.5 * scaleL, 0.5 * scaleL)], flow: { drag: 0.8 }, moves: null }],
        },
        laws: [
          {
            statement: 1,
            during: scaledInterval,
            size: null,
            type: "fluid",
            on: [0],
            surface: toldFrame(scaleL, vScale),
            bounded: true,
            density: 1000 * rhoScale,
            viscosity: 0,
            flow: vector(2 * vScale, 0, 0),
          },
          {
            statement: 2,
            during: scaledInterval,
            size: null,
            type: "force",
            at: link(0, 0.5 * scaleL, 0),
            in: made,
            force: vector(4 * fScale, 0, 0),
            moment: vector(0, 0, 1.5 * fScale * scaleL),
          },
          {
            statement: 3,
            during: { start: 2 * scaleT, end: 2 * scaleT },
            size: null,
            type: "impulse",
            at: link(0, 1 * scaleL, 0),
            in: world,
            impulse: vector(3 * pScale, 0, 0),
            moment: vector(0, 5 * pScale * scaleL, 0),
          },
        ],
      });
      assert.ok(res.success);
      const wrench = read(
        res.value,
        state([0, -0.25 * scaleL, 0], [0, -1 * vScale, 0]),
        1 * scaleT,
      );
      const pushOut = new Float64Array(6);
      res.value.pushes[0]!.read(
        state([4 * scaleL, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, Math.SQRT1_2, Math.SQRT1_2]),
        pushOut,
      );
      return { wrench, pushOut, doubts };
    };

    const baseRun = runForces(1, 1, 1);
    const scaledRun = runForces(sL, sM, sT);
    assert.ok(baseRun.doubts > 0 && scaledRun.doubts === baseRun.doubts);
    for (let k: number = 0; k < 3; ++k) {
      near(scaledRun.wrench[k]!, baseRun.wrench[k]! * sF, 1e-6 * sF);
      near(scaledRun.wrench[k + 3]!, baseRun.wrench[k + 3]! * sTau, 1e-6 * sTau);
      near(scaledRun.pushOut[k]!, baseRun.pushOut[k]! * sP, 1e-11 * sP);
      near(scaledRun.pushOut[k + 3]!, baseRun.pushOut[k + 3]! * sLmom, 1e-11 * sLmom);
    }

    // IFrameTold.read throws RangeError on a frame whose axes are zero, mirrored or no units.
    for (const badFrame of [
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    ]) {
      const badReader = prepare(
        [box(0.5, 0.5, 0.5)],
        [
          {
            ...base,
            type: "force",
            at: link(0, 0, 0),
            in: {
              type: "told",
              read: (_second, out): void => {
                out.set(badFrame);
              },
            },
            force: vector(1, 0, 0),
            moment: null,
          },
        ],
      );
      assert.throws(() => read(badReader, state(), 1), RangeError);
    }
  });

  type Vector3 = readonly [number, number, number];
  type Attitude = readonly [number, number, number, number];
  type Apart = AutoMoviePhysicsInfluencePreparing.IApart;
  const sizeOf = ([x, y, z]: Vector3): number => Math.sqrt(x * x + y * y + z * z);
  const dot = (a: Vector3, b: Vector3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** The sum of the first vector and a multiple of the second one. */
  const plus = (a: Vector3, b: Vector3, share: number): Vector3 => [a[0] + share * b[0], a[1] + share * b[1], a[2] + share * b[2]];
  const turnAbout = ([x, y, z]: Vector3, angle: number): Attitude => {
    const sine = Math.sin(angle / 2);
    return [x * sine, y * sine, z * sine, Math.cos(angle / 2)];
  };
  /** The attitude of a first turn that a second one follows in world axes. */
  const follow = ([bx, by, bz, bw]: Attitude, [ax, ay, az, aw]: Attitude): Attitude => [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
  const directions: readonly Vector3[] = [
    [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.6, 0, 0.8], [-0.48, 0.64, 0.6],
  ];
  const direct = (index: number): Vector3 => directions[index % directions.length]!;
  const alike = (size: number): Apart => ({ place: size, turn: size, speed: size, turning: size });

  /** A root with even accelerations from the second 1 on. */
  const course = {
    place: [0.2, 0.1, -0.3], speed: [1.2, -0.7, 0.4], gains: [3, -9.81, 1],
    axis: [0.48, 0.64, 0.6], angle: 0.4, turning: 2, twist: 5,
  } as const;
  /** Its state some seconds later, and one that is as far away as is stated, in one of the directions. */
  const pairAt = (time: number, apart: Apart, index: number): readonly [Float64Array, Float64Array] => {
    const place = plus(plus(course.place, course.speed, time), course.gains, time * time / 2);
    const speed = plus(course.speed, course.gains, time);
    const turning = plus([0, 0, 0], course.axis, course.turning + course.twist * time);
    const attitude = turnAbout(course.axis, course.angle + course.turning * time + course.twist * time * time / 2);
    return [
      state(place, speed, turning, attitude),
      state(
        plus(place, direct(index), apart.place), plus(speed, direct(index + 3), apart.speed),
        plus(turning, direct(index + 5), apart.turning), follow(attitude, turnAbout(direct(index + 1), apart.turn)),
      ),
    ];
  };
  const boundFrom = (
    reader: AutoMoviePhysicsInfluencePreparing.IReader, length: number, apart: Apart,
  ): AutoMoviePhysicsInfluencePreparing.IVariation => {
    assert.ok(reader.varies);
    return reader.varies.read(1, 1 + length, pairAt(0, apart, 0)[0], {
      speed: sizeOf(course.speed) + sizeOf(course.gains) * length, acceleration: sizeOf(course.gains),
      turning: course.turning + course.twist * length, twist: course.twist,
    }, apart);
  };
  /** Compare the bound with the difference of both readings at several seconds of the time, and give it. */
  const enclose = (
    reader: AutoMoviePhysicsInfluencePreparing.IReader, length: number, apart: Apart,
  ): AutoMoviePhysicsInfluencePreparing.IVariation => {
    const bound = boundFrom(reader, length, apart);
    for (const share of length === 0 ? [0] : [0, 0.25, 0.5, 0.75, 0.99])
      for (const index of directions.keys()) {
        const second = 1 + length * share;
        const [own, other] = pairAt(second - 1, apart, index);
        const [before, after] = [read(reader, own, second), read(reader, other, second)];
        const differ = (at: number): Vector3 => [after[at]! - before[at]!, after[at + 1]! - before[at + 1]!, after[at + 2]! - before[at + 2]!];
        const [force, moment] = [differ(0), differ(3)];
        /** What both readings round. */
        const loose = 1e-12 * (1 + Math.max(...[...before, ...after].map(Math.abs)));
        const told = `${length} s, ${apart.place} m, direction ${index}, share ${share}`;
        assert.ok(sizeOf(force) <= bound.force + loose, `${told}: ${sizeOf(force)} N is above ${bound.force}`);
        assert.ok(sizeOf(moment) <= bound.moment + loose, `${told}: ${sizeOf(moment)} N m is above ${bound.moment}`);
        // Nothing but the driving part can add power to the difference of the speeds.
        const power = dot(force, direct(index + 3)) * apart.speed + dot(moment, direct(index + 5)) * apart.turning;
        const driven = bound.driving.force * apart.speed + bound.driving.moment * apart.turning;
        assert.ok(power <= driven + loose * (apart.speed + apart.turning), `${told}: ${power} W is above ${driven}`);
      }
    return bound;
  };
  /** A length that is wound in up to the second 2. */
  const winding: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 2, 600), coefficients: Float64Array.of(2, -0.1, 0, 0, 1.8, 0, 0, 0) };
  const cord = (
    length: IAutoMovieStagedCurve, over: readonly AutoMoviePhysicsInfluencePreparing.IFrame[] = [],
  ): AutoMoviePhysicsInfluencePreparing.ILaw.ITie => ({
    ...base, type: "tie", a: moves([0, 3, 0], [0.2, 0, 0]), over, b: link(0.1, 0.2, 0), length, stretch: 500, damping: 30, breaks: null,
  });
  const breeze = fluid({
    bounded: false, density: 1.2, viscosity: 0.1, flow: vector(10), surface: moves([0, -4, 0], [0, 0.5, 0]),
    gusts: { intensity: 0.2, length: 5, seed: "north" }, shear: { reference: 10, exponent: 0.2 },
  });
  const pond = fluid({ viscosity: 1, flow: vector(0.5), surface: moves([0, 0.1, 0], [0, 0.2, 0]) });
  /** Waves over a surface that lies as high as the pond at the second 1 and rises with it. */
  const swell = (steepness: number, change: Partial<Fluid> = {}): Fluid => fluid({
    viscosity: 1, flow: vector(0.5), surface: moves([0, -0.9, 0], [0, 0.2, 0]),
    waves: { type: "gerstner", level: 1, waves: [{ amplitude: 0.15, length: 3, direction: vector(1), steepness }] }, ...change,
  });
  /** The pond over a bed that reaches into what floats there. */
  const shallow: Fluid = { ...pond, volume: { bedY: -0.1 } };
  /** The wind as a second statement beside a water. */
  const air: Fluid = { ...breeze, statement: 4 };
  /** A second fluid with a surface at some height. */
  const oilAt = (height: number): Fluid => fluid({ statement: 5, density: 800, surface: moves([0, height, 0]) });
  const pull = (place: readonly number[]): Law => ({ ...base, type: "field", on: [0], in: moves(place, [0.5, 0, 0]), even: vector(0, 2), central: 40 });
  const float = (laws: readonly Law[]): AutoMoviePhysicsInfluencePreparing.IReader => prepare([box(0.5, 0.3, 0.4)], laws, { drag: 1, settles: 0.5 });

  test.each([
    ["a force that turns with the body and grows", () => prepare([], [{ ...base, type: "force", size: curve("scalar", [1], [0.5]), at: link(0.3, 0.2, 0), in: link(0, 0, 0), force: vector(6, -2, 1), moment: vector(0, 1, 2) }])],
    ["a centre outside of a ball", () => prepare([sphere(0.5)], [pull([2.5, 0, 0])])],
    ["a centre within a ball", () => prepare([sphere(0.5)], [pull([-0.2, 0.1, -0.3])])],
    ["a centre at the border of a ball", () => prepare([sphere(0.5)], [pull([-0.8, 0.1, -0.3])])],
    ["a centre that comes out of a ball within the time", () => prepare([sphere(0.5)], [pull([-0.77, 0.1, -0.3])])],
    ["a taut tie that is wound in over a point", () => prepare([], [cord(winding, [moves([1, 1.5, 0])])])],
    ["a box in wind with gusts", () => prepare([box(0.1, 0.2, 0.15)], [breeze], { drag: 1.1, lift: 0.4 })],
    ["a leaf in wind", () => prepare([box(0.2, 0.01, 0.3)], [breeze], { drag: 1.1 })],
    ["a box that breaks a rising surface", () => float([pond])],
    ["a box that breaks waves", () => float([swell(0)])],
    ["a box of which water takes a part and wind the rest", () => float([pond, air])],
    ["a box over a bed that takes a part of it", () => float([shallow])],
    ["a box over a bed of which water takes a part and wind the rest", () => float([shallow, air])],
    ["a box of which water takes a part and oil the rest", () => float([pond, oilAt(1)])],
    ["a box in water with a low sheet of oil beside it", () => float([pond, oilAt(0.2)])],
    ["a box of which waves take a part and oil the rest", () => float([swell(0), oilAt(1)])],
    ["a link that moves on the body", () => {
      const motion = { place: curve("place", [0, 1, 0], [0.3, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1], [0, 0, 0.1, 0]) };
      const reader = AutoMoviePhysicsInfluencePreparing.prepare({
        gravity: vector(0, -9.81, 0), interval, tolerance: 0.001,
        laws: [pull([3, 0, 0]), { ...base, type: "force", at: { ...link(0.2, 0, 0), link: 1 }, in: { ...link(0, 0, 0), link: 1 }, force: vector(3, 1), moment: null }],
        body: { body: 0, links: [null, motion].map((move) => ({ mass: 1, centre: vector(0.1), solids: [sphere(0.2)], flow: null, moves: move })) },
      });
      assert.ok(reader.success);
      return reader.value;
    }],
  ] as const)("the bound between two near states encloses their difference at every second of a time: %s", (_, build): void => {
    const reader = build();
    for (const length of [0, 1 / 480, 1 / 60, 0.1])
      for (const size of [0.1, 1e-3, 1e-6]) enclose(reader, length, alike(size));
    for (const length of [0, 1 / 60]) {
      // Equal states differ by nothing, however far they go together.
      const { force, moment } = boundFrom(reader, length, alike(0));
      assert.deepEqual([force, moment], [0, 0]);
      // A thousandth of the way leaves less than a hundredth of the bound.
      const [wide, small] = [1e-3, 1e-6].map((size) => boundFrom(reader, length, alike(size)));
      assert.ok(wide!.force < Infinity && wide!.moment < Infinity);
      assert.ok(small!.force <= 0.01 * wide!.force && small!.moment <= 0.01 * wide!.moment,
        JSON.stringify({ length, wide, small }));
    }
    // A short time comes down to its first second.
    const [instant, short] = [0, 1e-9].map((length) => boundFrom(reader, length, alike(1e-3)));
    near(short!.force, instant!.force, 1e-3 * instant!.force);
    near(short!.moment, instant!.moment, 1e-3 * instant!.moment);
  });

  test("the bound between two near states covers direct wave phases near and far from the carrier", (): void => {
    // Whole wavelengths give the same exact crest, but the large horizontal
    // coordinate puts the second wave outside the short phase reduction.
    for (const x of [0, 3 * 2 ** 14]) {
      const water = swell(0, { surface: moves([x, -0.9, 0], [0, 0.2, 0]) });
      const reader = float([water, oilAt(1)]);
      for (const apart of [1e-3, 1e-6]) {
        const bound = enclose(reader, 1 / 60, alike(apart));
        assert.ok(Number.isFinite(bound.force) && Number.isFinite(bound.moment));
      }
    }
  });

  test("the bound between two near states holds where a tie gets taut, and has none where its length may be lost", (): void => {
    const start = pairAt(0, alike(0), 0)[0];
    // The end of the tie on the body, by the reading of a cord that is far too short.
    const [x, y, z] = read(prepare([], [{ ...cord(curve("scalar", [0.001])), damping: 0, stretch: 1 }]), start);
    const way = 0.001 * (sizeOf([x!, y!, z!]) + 1);
    const slack = prepare([], [cord(curve("scalar", [way + 0.01]))]);
    assert.equal(read(slack, start)[1], 0);
    for (const length of [0, 1 / 60, 0.1])
      for (const size of [0.1, 0.02, 1e-3]) enclose(slack, length, alike(size));
    // One that stays slack in both states all the time gives nothing.
    assert.equal(boundFrom(prepare([], [cord(curve("scalar", [way + 2]))]), 1 / 60, alike(0.01)).force, 0);
    // It comes down to 0.05 m without passing 0, which its greatest rate alone does not tell over the whole second.
    const drawn = prepare([], [cord({ kind: "scalar", width: 1, times: Float64Array.of(0, 1, 600), coefficients: Float64Array.of(0.2, -0.3, 0.15, 0, 0.05, 0, 0, 0) })]);
    assert.ok(drawn.varies);
    assert.deepEqual(drawn.varies.knots, [0, 1, 600]);
    const pace = { speed: 2, turning: 2, acceleration: 0, twist: 0 };
    assert.equal(drawn.varies.read(0, 1, start, pace, alike(1e-3)).force, Infinity);
    assert.ok(drawn.varies.read(0, 0.25, start, pace, alike(1e-3)).force < Infinity);
  });

  test("what only slows the difference of two states is left out of its driving part over a time", (): void => {
    const speeds: Apart = { place: 0, turn: 0, speed: 0.1, turning: 0.1 };
    const lost = enclose(float([pond]), 1 / 60, speeds);
    assert.ok(lost.force > 0 && lost.moment > 0);
    assert.deepEqual(lost.driving, { force: 0, moment: 0 });
    // A fluid that the body itself carries takes no such power.
    const carried = enclose(prepare([box(0.5, 0.3, 0.4)], [fluid({ bounded: false, viscosity: 1, surface: link(0, 1, 0) })], { drag: 1 }), 1 / 60, speeds);
    assert.deepEqual(carried.driving, { force: carried.force, moment: carried.moment });
  });

  test.each([
    ["alone", (): readonly Law[] => [swell(0.3)]],
    ["with wind over them", (): readonly Law[] => [swell(0.3), air]],
  ] as const)("the bound between two near states holds over waves that also move the water sideways: %s", (_, laws): void => {
    const reader = float(laws());
    for (const length of [0, 1 / 480, 1 / 60, 0.1])
      for (const size of [0.1, 1e-3, 1e-6]) enclose(reader, length, alike(size));
    for (const length of [0, 1 / 60]) {
      const { force, moment } = boundFrom(reader, length, alike(0));
      assert.deepEqual([force, moment], [0, 0]);
      const small = boundFrom(reader, length, alike(1e-3));
      assert.ok(small.force < Infinity && small.moment < Infinity);
    }
  });

  test("a later fluid at one place is bounded by what the first one leaves of a solid", (): void => {
    const level = (height: number, change: Partial<Fluid> = {}): Fluid => fluid({ viscosity: 1, surface: moves([0, height, 0]), ...change });
    const oil = oilAt(1);
    const over = (laws: readonly Law[]): AutoMoviePhysicsInfluencePreparing.IVariation => enclose(float(laws), 1 / 60, alike(1e-3));
    const same = (actual: AutoMoviePhysicsInfluencePreparing.IVariation, expected: AutoMoviePhysicsInfluencePreparing.IVariation): void => {
      assert.ok(expected.force > 0 && expected.force < Infinity);
      near(actual.force, expected.force, 1e-12 * expected.force);
      near(actual.moment, expected.moment, 1e-12 * expected.moment);
      near(actual.driving.force, expected.driving.force, 1e-12 * expected.force);
    };
    // Water far below leaves all, and water far above leaves nothing.
    for (const other of [air, oil]) {
      same(over([level(-5), other]), over([other]));
      same(over([level(5), other]), over([level(5)]));
    }
    // A bed far below changes nothing, and one above the solid leaves none of it in the water.
    const deep = { volume: { bedY: -9 } };
    same(over([level(0.3, deep)]), over([level(0.3)]));
    same(over([level(0.3, deep), air]), over([level(0.3), air]));
    same(over([level(5, { volume: { bedY: 3 } }), air]), over([air]));

    // Of two that fill all space only the first one acts, until it ends.
    const calmer: Fluid = { ...breeze, statement: 5, density: 2, flow: vector(3), during: { start: 0.5, end: 600 } };
    const both = ask([box(0.5, 0.3, 0.4)], [{ ...air, during: { start: 0, end: 2 } }, calmer], { drag: 1, settles: 0.5 });
    assert.ok(!both.success);
    same(enclose(both.value, 1 / 60, alike(1e-3)), over([air]));
    const later = (reader: AutoMoviePhysicsInfluencePreparing.IReader): AutoMoviePhysicsInfluencePreparing.IVariation => {
      assert.ok(reader.varies);
      return reader.varies.read(3, 3 + 1 / 60, pairAt(0, alike(0), 0)[0], { speed: 2, turning: 3, acceleration: Infinity, twist: Infinity }, alike(1e-3));
    };
    same(later(both.value), later(float([calmer])));
  });

  test("the bound between two near states holds wherever the surfaces of two fluids cut a solid", (): void => {
    // Both shares of the second fluid come down to 0 where the first one is high and the second one low.
    for (const water of [-0.3, 0.1, 0.4, 0.6])
      for (const oil of [-0.5, -0.3, 0.1, 0.5]) {
        const reader = float([fluid({ viscosity: 1, flow: vector(0.5), surface: moves([0, water, 0]) }), oilAt(oil)]);
        for (const length of [0, 1 / 60])
          for (const size of [0.1, 1e-3]) assert.ok(enclose(reader, length, alike(size)).force < Infinity);
        const { force, moment } = boundFrom(reader, 1 / 60, alike(0));
        assert.deepEqual([force, moment], [0, 0]);
      }
  });

  test("the bound between two near states holds at a shore, and does not see one that is out of reach", (): void => {
    /** The pond up to a straight shore, and one with an island from there on. */
    const upTo = (x: number): Fluid => ({ ...pond, volume: { outline: [{ x: -9, y: -9 }, { x: -9, y: 9 }, { x, y: 9 }, { x, y: -9 }] } });
    const around = (x: number): Fluid => ({ ...pond, volume: { holes: [[{ x, y: -9 }, { x, y: 9 }, { x: 9, y: 9 }, { x: 9, y: -9 }]] } });
    const whole = boundFrom(float([pond]), 1 / 60, alike(1e-3));
    let crossed = 0;
    for (const lay of [upTo, around]) {
      for (let step = -4; step <= 8; ++step) {
        const reader = float([lay(step / 10), air]);
        for (const length of [0, 1 / 60])
          for (const size of [0.1, 1e-3]) assert.ok(enclose(reader, length, alike(size)).force < Infinity);
        // Equal states are at one place in the water, wherever its shore is.
        const { force, moment } = boundFrom(reader, 1 / 60, alike(0));
        assert.deepEqual([force, moment], [0, 0]);
        if (boundFrom(float([lay(step / 10)]), 1 / 60, alike(1e-3)).force > 2 * whole.force) ++crossed;
      }
      assert.deepEqual(boundFrom(float([lay(5)]), 1 / 60, alike(1e-3)), whole);
      const { force, moment } = boundFrom(float([lay(-5)]), 1 / 60, alike(1e-3));
      assert.deepEqual([force, moment], [0, 0]);
    }
    // A part that may pass the shore counts with all that it bears, which is far more than so small a way changes.
    assert.ok(crossed > 0);
  });

  test("a fluid whose surface is told at each call may take any share of what a later one bears", (): void => {
    const told: AutoMoviePhysicsInfluencePreparing.IFrameTold = { type: "told", read: (_, out) => out.set([0, 0.1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]) };
    const water = fluid({ viscosity: 1, surface: told });
    for (const other of [air, oilAt(0.3)]) {
      const reader = float([water, other]);
      assert.equal(reader.varies, undefined);
      // It still takes its share of the other one once its own force is released.
      const rest = reader.release(water.statement);
      for (const size of [0.1, 1e-3]) assert.ok(enclose(rest, 1 / 60, alike(size)).force < Infinity);
    }
  });

  /** A movement from the second 1 on, with the greatest size of each Taylor coefficient of its way over a time. */
  interface IRoute {
    readonly at: (time: number) => Float64Array;
    readonly way: (length: number) => AutoMoviePhysicsInfluencePreparing.IWay;
  }
  /** Coefficients of a rotation about one axis by `w t + k t² / 2`, from the first order on: `n cₙ = w cₙ₋₁ + k cₙ₋₂`. */
  const turnsOf = (w: number, k: number): readonly number[] => {
    const terms = [1, w];
    for (let order = 2; order <= 5; ++order) terms.push((w * terms[order - 1]! + k * terms[order - 2]!) / order);
    return terms.slice(1);
  };
  const thrown: IRoute = {
    at: (time) => pairAt(time, alike(0), 0)[0],
    way: (length) => ({
      place: [sizeOf(course.speed) + sizeOf(course.gains) * length, sizeOf(course.gains) / 2, 0, 0, 0],
      turn: turnsOf(course.turning + course.twist * length, course.twist),
    }),
  };
  /** A leaf that lies level just above the pond, sinks into it and tips over. */
  const settling: IRoute = {
    at: (time) => state([0, 0.3006 - 0.1 * time, 0], [0, -0.1, 0], [0, 0, 0.3], turnAbout([0, 0, 1], 0.3 * time)),
    way: () => ({ place: [0.1, 0, 0, 0, 0], turn: turnsOf(0.3, 0) }),
  };
  /** Compare the bound of a change with readings along the movement, and give the most by which it lets both leave a line. */
  const accompany = (
    reader: AutoMoviePhysicsInfluencePreparing.IReader, { at: place, way }: IRoute, length: number,
  ): readonly [force: number, moment: number] => {
    assert.ok(reader.changes);
    const last = 1 + length;
    const time = last - 1;
    const [begin, end] = [place(0), place(time)];
    const { force, moment } = reader.changes.read(1, last, begin, end, way(length));
    const [first, final] = [read(reader, begin, 1), read(reader, end, last)];
    for (let k = 1; k < 60; ++k) {
      const share = k / 60;
      const now = read(reader, place(time * share), 1 + time * share);
      /** What the readings round. */
      const loose = 1e-11 * (1 + Math.max(...[...first, ...final, ...now].map(Math.abs)));
      for (const [from, { terms, rest }] of [[0, force], [3, moment]] as const) {
        const size = (one: (axis: number) => number): number => sizeOf([one(from), one(from + 1), one(from + 2)]);
        const told = `${from === 0 ? "force" : "moment"} over ${length} s at ${share}`;
        for (const [name, found, most] of [
          ["size", size((axis) => now[axis]!), terms[0]! + rest],
          ["change", size((axis) => now[axis]! - first[axis]!), terms[1]! * time * share + 2 * rest],
          ["bend", size((axis) => now[axis]! - first[axis]! * (1 - share) - final[axis]! * share), terms[2]! * time * time / 4 + 2 * rest],
        ] as const)
          assert.ok(found <= most + loose, `${told}: the ${name} ${found} is above ${most}`);
      }
    }
    const bends = ({ terms, rest }: AutoMoviePhysicsInfluencePreparing.IChange): number => terms[2]! * time * time / 4 + 2 * rest;
    return [bends(force), bends(moment)];
  };
  const leaf: IAutoMovieRigSolid = {
    ...at, kind: "mesh", id: "leaf", closed: false,
    positions: Float64Array.of(-0.5, 0, -0.5, 0.5, 0, -0.5, -0.5, 0, 0.5), indices: Uint32Array.of(0, 2, 1),
  };
  const bank = [{ x: -3, y: -3 }, { x: -3, y: 3 }, { x: 0.5, y: 3 }, { x: 0.5, y: -3 }];

  test.each([
    ["a box in wind", thrown, () => prepare([box(0.1, 0.2, 0.15)], [breeze], { drag: 1.1, lift: 0.4 })],
    ["a box that breaks a rising surface", thrown, () => float([pond])],
    ["a box that breaks waves", thrown, () => float([swell(0)])],
    ["a box that breaks waves which move the water sideways", thrown, () => float([swell(0.3)])],
    ["a box over a bed that takes a part of it", thrown, () => float([{ ...pond, volume: { bedY: -0.1 } }])],
    ["a box that goes over a shore", thrown, () => float([{ ...pond, volume: { bedY: -5, outline: bank } }])],
    ["a box of which water takes a part and wind the rest", thrown, () => float([pond, air])],
    ["a box of which waves take a part and wind the rest", thrown, () => float([swell(0.3), air])],
    ["a box of which water takes a part and oil the rest", thrown, () => float([pond, fluid({ statement: 5, density: 800, surface: moves([0, 1, 0]) })])],
    ["a sheet lower than the tolerance that tips out of the level", settling, () => prepare([box(0.5, 0.0004, 0.5)], [pond], { drag: 1, settles: 0.5 })],
    ["a face without a height that tips out of the level", settling, () => prepare([leaf], [pond], { drag: 1 })],
  ] as const)("the bound of a change encloses the forces along a movement: %s", (_, route, build): void => {
    const reader = build();
    for (const length of [1 / 480, 1 / 60, 0.1]) accompany(reader, route, length);
    assert.ok(accompany(reader, route, 1 / 480).every((most) => most < Infinity));
  });

  test("a change is bounded closer over a shorter time, also where only four orders of the way are known", (): void => {
    for (const reader of [float([pond]), float([swell(0)])]) {
      const [short, long] = [1 / 480, 1 / 60].map((length) => accompany(reader, thrown, length));
      assert.ok(short!.every((most, index) => most < long![index]! / 2));
    }
    // A drag needs the fifth order of the way for its fourth one, which a line does not ask for.
    const wind = prepare([box(0.1, 0.2, 0.15)], [breeze], { drag: 1.1 });
    assert.ok(wind.changes);
    const length = 1 / 60;
    const { place, turn } = thrown.way(length);
    const [whole, cut] = [5, 4].map((orders) =>
      wind.changes!.read(1, 1 + length, thrown.at(0), thrown.at(length), { place: place.slice(0, orders), turn: turn.slice(0, orders) }));
    for (const key of ["force", "moment"] as const) {
      const bounds: string = JSON.stringify({ key, whole, cut });
      assert.equal(whole![key].rest, 0, bounds);
      assert.equal(cut![key].rest, 0, bounds);
      assert.equal(cut![key].terms[2], whole![key].terms[2]);
    }
  });

  test("nothing bounds what reads a frame that is told or projected, until that statement is released", (): void => {
    const told: AutoMoviePhysicsInfluencePreparing.IFrameTold = { type: "told", read: (_, out) => out.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]) };
    const place = { position: vector(), rotation: still };
    const projected: AutoMoviePhysicsInfluencePreparing.IFrameMade = {
      type: "made", at: place, rule: { type: "projected", along: vector(0, -1), sunk: 0.001, onto: [box(9, 1, 9)] },
      members: [{ frame: moves([0, 4, 0]), weight: 1 }, { frame: world, weight: 1 }], undecided: (): void => undefined,
    };
    /** One that is only carried by such a frame has no bound either. */
    const mean: AutoMoviePhysicsInfluencePreparing.IFrameMade = { type: "made", at: place, members: [{ frame: projected, weight: 1 }, { frame: world, weight: 1 }], undecided: (): void => undefined };
    for (const frame of [told, projected, mean])
      for (const law of [
        { ...base, type: "force", at: link(0, 0, 0), in: frame, force: vector(1), moment: null },
        { ...base, type: "field", on: [0], in: frame, even: vector(1), central: 0 },
        { ...base, type: "field", on: [0], in: frame, even: null, central: 40 },
        { ...cord(curve("scalar", [1])), a: frame },
        fluid({ surface: frame }),
        fluid({ surface: frame, bounded: false }),
        swell(0.3, { surface: frame }),
      ] satisfies readonly Law[]) {
        const reader = float([law, { ...pull([5, 0, 0]), statement: 8 }]);
        assert.equal(reader.varies, undefined);
        assert.equal(reader.changes, undefined);
        const rest = reader.release(law.statement);
        assert.ok(rest.varies && rest.changes);
        enclose(rest, 1 / 60, alike(1e-3));
        accompany(rest, thrown, 1 / 60);
      }
  });

  test("a told force hides only the intervals in which it acts", (): void => {
    let calls = 0;
    const told: AutoMoviePhysicsInfluencePreparing.IFrameTold = {
      type: "told",
      read: (_, out) => {
        ++calls;
        out.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
      },
    };
    const unknown = (statement: number, start: number, end: number): Law => ({
      ...base, statement, during: { start, end }, type: "force", at: link(0, 0, 0), in: told, force: vector(1), moment: null,
    });
    const known: Law = { ...base, type: "force", at: link(0, 0, 0), in: world, force: vector(2), moment: null };
    const reader = prepare([], [unknown(5, 3, interval.end), known, unknown(4, 0, 2)]);
    const { varies, changes } = reader;
    assert.ok(varies && changes);
    for (const bound of [varies, changes]) {
      assert.ok(bound.knots.includes(2));
      assert.ok(bound.knots.includes(3));
    }
    const pace = { speed: 0, turning: 0, acceleration: 0, twist: 0 };
    const way = { place: [0], turn: [0] };
    const root = state();
    const before = calls;
    for (const t of [0, 3, interval.end]) {
      const by = varies.read(t, t, root, pace, alike(0.01));
      assert.deepEqual([by.force, by.moment, by.driving.force, by.driving.moment], [Infinity, Infinity, Infinity, Infinity]);
      const over: AutoMoviePhysicsInfluencePreparing.IWrenchChange = changes.read(t, t, root, root, way);
      for (const value of [over.force, over.moment]) {
        assert.equal(value.rest, Infinity);
        assert.equal(value.terms[0], Infinity);
        assert.ok(value.terms.every((one: number) => one === Infinity));
      }
    }
    const by = varies.read(2, 2.5, root, pace, alike(0.01));
    assert.deepEqual([by.force, by.moment], [0, 0]);
    const over = changes.read(2, 2.5, root, root, way);
    near(over.force.terms[0], 2, 1e-9);
    assert.equal(over.moment.terms[0], 0);
    assert.equal(calls, before);
    const covered = prepare([], [unknown(5, 2, interval.end), known, unknown(4, 0, 3)]);
    assert.equal(covered.varies, undefined);
    assert.equal(covered.changes, undefined);
    const released = covered.release(4);
    assert.ok(released.varies && released.changes);
    near(released.changes.read(0, 1, root, root, way).force.terms[0], 2, 1e-9);
    assert.equal(calls, before);
  });

  test("axes that may turn over at once count twice between two states and have no rate", (): void => {
    const aimed: AutoMoviePhysicsInfluencePreparing.IFrameMade = {
      type: "made", at: { position: vector(), rotation: still }, rule: { type: "aimed", axis: vector(1), upright: null },
      members: [{ frame: world, weight: 1 }, { frame: moves([2, 1, 0]), weight: 0 }], undecided: (): void => undefined,
    };
    const reader = prepare([], [{ ...base, type: "force", at: link(0, 0, 0), in: aimed, force: vector(3), moment: null }]);
    near(enclose(reader, 1 / 60, alike(1e-3)).force, 6, 1e-9);
    assert.equal(reader.changes, undefined);
  });

  test("a frame on the points of a loose part is refused with the body that is not here", (): void => {
    const answer = ask([], [{
      ...base, type: "force", at: link(0, 0, 0), force: vector(1), moment: null,
      in: { type: "points", body: 7, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
    }]);
    assert.ok(!answer.success);
    assert.deepEqual(answer.errors.map(({ kind, value }) => [kind, value]), [["reference", [3, 7]]]);
    assert.deepEqual([...read(answer.value, state())], [0, 0, 0, 0, 0, 0]);
  });

  test("an impulse enclosure needs no axis reading and survives state edits and release", () => {
    for (const length of [0.5, 2]) {
      let reads = 0, sign = 1;
      const reader = prepare([], [{
        ...base, type: "impulse", during: { start: 1, end: 1 }, at: link(0, length, 0),
        in: { type: "told", read: (_, out) => {
          ++reads;
          out.set([0, 0, 0, sign, 0, 0, 0, sign, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]);
        } },
        impulse: vector(3), moment: null,
      }]);
      const [push] = reader.pushes;
      assert.equal(push.varies, undefined);
      assert.ok(push.enclosure);
      const apart = { place: 0, turn: 0, speed: 0, turning: 0 };
      const current = state(), out = new Float64Array(6);
      const initial = push.enclosure(current, apart);
      assert.ok(initial.force >= 6 && initial.moment >= 6 * length);
      assert.equal(reads, 0);
      for (const spin of [0, 1, 0]) {
        current[5] = spin;
        current[6] = 1 - spin;
        const prior: number = reads;
        assert.deepEqual(push.enclosure(current, apart), initial);
        assert.equal(reads, prior);
        for (sign of [1, -1]) {
          push.read(current, out);
          assert.equal(out[0], 3 * sign);
          assert.equal(out[5], (spin ? 1 : -1) * 3 * sign * length);
        }
        assert.equal(reads, prior + 2);
      }
      assert.equal(reader.release(base.statement).pushes.length, 0);
      assert.deepEqual(push.enclosure(current, apart), initial);
      assert.equal(reads, 6);
    }
  });

  test("the bound of a push encloses how far it differs between two near states", (): void => {
    const strike = (axes: AutoMoviePhysicsInfluencePreparing.IFrame): AutoMoviePhysicsInfluencePreparing.IReader =>
      prepare([], [{ ...base, type: "impulse", during: { start: 1, end: 1 }, size: curve("scalar", [1], [0.5]), at: link(0.3, 1, 0), in: axes, impulse: vector(3, 1), moment: vector(0, 5) }]);
    for (const axes of [link(0, 0, 0), world]) {
      const [push] = strike(axes).pushes;
      assert.ok(push.varies);
      const [before, after] = [new Float64Array(6), new Float64Array(6)];
      for (const size of [0.1, 1e-3, 1e-6])
        for (const index of directions.keys()) {
          const [own, other] = pairAt(0, alike(size), index);
          push.read(own, before);
          push.read(other, after);
          const bound = push.varies(own, alike(size));
          const differ = (at: number): number => sizeOf([after[at]! - before[at]!, after[at + 1]! - before[at + 1]!, after[at + 2]! - before[at + 2]!]);
          // Some roundings of both readings, which are below 10.
          assert.ok(differ(0) <= bound.force + 1e-13 && differ(3) <= bound.moment + 1e-13);
        }
      const own = pairAt(0, alike(0), 0)[0];
      // Its speeds do not count, and in the axes of the world only the lever turns.
      assert.deepEqual(push.varies(own, { place: 1, turn: 0, speed: 1, turning: 1 }), { force: 0, moment: 0 });
      const { force, moment } = push.varies(own, alike(1e-3));
      assert.ok(moment > 0 && (axes === world ? force === 0 : force > 0));
      const small = push.varies(own, alike(1e-6));
      near(small.force, 1e-3 * force, 1e-5 * force);
      near(small.moment, 1e-3 * moment, 1e-2 * moment);
    }
    // Nothing tells how far a frame goes that is told at each call.
    const told: AutoMoviePhysicsInfluencePreparing.IFrameTold = { type: "told", read: (_, out) => out.set([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]) };
    assert.equal(strike(told).pushes[0]!.varies, undefined);
    assert.equal(prepare([], [{ ...base, type: "force", at: link(0, 0, 0), in: told, force: vector(1), moment: null }]).varies, undefined);
  });
});

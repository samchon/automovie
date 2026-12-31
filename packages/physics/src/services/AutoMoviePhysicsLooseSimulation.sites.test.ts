import type { IAutoMovieResolvedRig, IAutoMovieRigidTransform, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type ISimulated = AutoMoviePhysicsLooseSimulation.ISimulated;

describe("Holds in the axes of a place on a cord", (): void => {
  const G: number = 9.81;
  const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };
  const [count, length]: [number, number] = [10, 0.5];
  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
    return { kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) };
  }
  /** A cord that lies along x at rest, its first point where the root of its body is. */
  function cord(fixed: readonly number[]): AutoMoviePhysicsLooseSimulation.IBody {
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig", id: "cord", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }],
        loose: [{
          type: "cord", id: "cord", closed: false, radius: 0.004, density: 0.1, stretch: null, bend: 0, twist: 0, damping: 0, material: "hemp",
          rest: Float64Array.from({ length: 3 * (count + 1) }, (_, k) => (k % 3 === 0 ? (length * k) / 3 / count : 0)),
          fixed: fixed.length > 0 ? [{ link: "root", points: Uint32Array.from(fixed) }] : [],
        }],
      },
      digest: "cord", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    return {
      body: 0, loose: [0], shape: [], rig,
      pieces: { body: 0, interval: { start: 0, end: 100 }, holder: -1, place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1]), coordinates: [], still: new Float64Array(0) },
    };
  }
  /** Something that stands far below, with a frame in the origin that is turned about z. */
  function stand(angle: number): AutoMoviePhysicsLooseSimulation.ILed {
    return {
      body: 5, link: 0, material: null, move: { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)]) },
      solid: { kind: "sphere", id: "far", material: "stone", radius: 0.01, transform: { position: { x: 0, y: -50, z: 0 }, rotation: still } },
    };
  }
  function points(point: number, at?: IAutoMovieRigidTransform): AutoMoviePhysicsLooseSimulation.IEnd {
    return { type: "points", body: 0, part: 0, points: Uint32Array.of(point), weights: Float64Array.of(1), ...(at ? { at } : {}) };
  }
  function ask(props: Pick<IProps, "bodies"> & Partial<IProps>): ReturnType<typeof AutoMoviePhysicsLooseSimulation.simulate> {
    return AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -G, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.25 }, start: "settled", most: 1e12, ...props,
    });
  }
  function last({ loose: [blocks] }: ISimulated): number[] {
    const { places, points: size } = blocks[blocks.length - 1];
    return [...places.slice(-3 * size)];
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }
  const hold = { statement: 3, during: always, breaks: null, rows: [], directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1) };

  test("a cord leaves what holds its attitude in the direction that it is given, and hangs from there", (): void => {
    const piece: number = length / count;
    for (const degrees of [0, 40, -60]) {
      const angle: number = (degrees * Math.PI) / 180;
      const found = ask({ bodies: [cord([])], led: [stand(angle)], holds: [{ ...hold, turns: true, a: points(0), b: { type: "link", body: 5, link: 0, at: { position: zero, rotation: still } } }] });
      assert.ok(found.success, found.success ? "" : found.errors[0].reason);
      // The points of a cord tell no twist, so the turn about its line is taken as free.
      assert.deepEqual(found.warnings?.map(({ kind }) => kind), ["missing"]);
      const places = last(found.value);
      near(places[3], piece * Math.cos(angle), 0.001, `x of the second point at ${degrees} degrees`);
      near(places[4], piece * Math.sin(angle), 0.001, `y of the second point at ${degrees} degrees`);
      near(places[3 * count], places[3], 0.001, "the rest hangs below that point");
      near(places[3 * count + 1], places[4] - (length - piece), 0.001, "as long as it is");
    }
  });

  test("a turn that is held by a number and one that is held whole are the same", (): void => {
    const [whole, rows] = [true, false].map((turns) => ask({
      bodies: [cord([])], led: [stand(0.5)],
      holds: [{ ...hold, turns, rows: turns ? [] : ([3, 4, 5] as const).map((axis) => ({ axis, least: curve("scalar", [0]), most: curve("scalar", [0]) })), a: points(0), b: { type: "link", body: 5, link: 0, at: { position: zero, rotation: still } } }],
    }));
    const [one, other] = [whole, rows].map(({ value }) => last(value!));
    for (const [k, value] of one.entries()) near(other[k], value, 0.001, `number ${k}`);
  });

  test("a cord hangs from a place beside its end", (): void => {
    // Its axes are those of the part at rest, where the cord runs along x. So the place is before its end.
    const before: number = 0.05;
    const found = ask({
      bodies: [cord([])], led: [stand(0)],
      holds: [{ ...hold, turns: false, a: points(0, { position: { x: -before, y: 0, z: 0 }, rotation: still }), b: { type: "link", body: 5, link: 0, at: { position: zero, rotation: still } } }],
    });
    assert.ok(found.success, found.success ? "" : found.errors[0].reason);
    const places = last(found.value);
    near(places[1], -before, 0.001, "the end is under the place that is held");
    near(places[3 * count + 1], -before - length, 0.001, "and the cord under it");
  });

  /** A cord with ten pieces that runs along x, its last two pieces along y when it is bent. Its two points at the root are fixed when it is gripped. */
  function wire(bent: boolean, gripped: boolean): AutoMoviePhysicsLooseSimulation.IBody {
    const own = cord(gripped ? [0, 1] : [0]);
    const [line] = own.rig.rig.loose!;
    assert.ok(line.type === "cord");
    const rest = Float64Array.from({ length: 3 * (count + 1) }, (_, k) => {
      const [point, axis] = [Math.floor(k / 3), k % 3];
      return 0.1 * [bent ? Math.min(point, 8) : point, bent ? Math.max(0, point - 8) : 0, 0][axis];
    });
    return { ...own, rig: { ...own.rig, rig: { ...own.rig.rig, loose: [{ ...line, rest, bend: 0.5, twist: 0.2, damping: 0.5 }] } } };
  }
  /** A moment about x at the fifth point, without a weight. */
  function twist(body: AutoMoviePhysicsLooseSimulation.IBody, moment: number): ReturnType<typeof ask> {
    const world = { type: "moves" as const, move: stand(0).move };
    return ask({
      bodies: [body], gravity: zero, interval: { start: 0, end: 0.1 },
      laws: [{ type: "force", statement: 9, during: always, size: null, at: { type: "points", body: 0, part: 0, points: Uint32Array.of(4), weights: Float64Array.of(1) }, in: world, force: zero, moment: { x: moment, y: 0, z: 0 } }],
    });
  }

  test("a moment about the line of a cord twists it as an even rod, and turns what stands off that line", (): void => {
    for (const moment of [0.05, -0.02]) {
      const found = twist(wire(true, true), moment);
      assert.ok(found.success, found.success ? "" : found.errors[0].reason);
      assert.deepEqual(found.warnings ?? [], []);
      // The angle of twist of a rod is moment times length over stiffness, from the middle of the piece that is held to the place.
      const angle: number = (moment * (0.4 - 0.05)) / 0.2;
      const places = last(found.value);
      near(places[3 * count + 1], 0.2 * Math.cos(angle), 0.002, "y of the end that stands off");
      near(places[3 * count + 2], 0.2 * Math.sin(angle), 0.002, "z of the end that stands off");
      near(places[3 * 8 + 1], 0, 0.002, "y of the corner");
      near(places[3 * 8 + 2], 0, 0.002, "z of the corner");
    }
  });

  test("a twist that nothing holds is told where the shape would show it, and nowhere else", (): void => {
    for (const [bent, told] of [[true, ["missing"]], [false, []]] as const) {
      const found = twist(wire(bent, false), 0.05);
      assert.ok(found.success, found.success ? "" : found.errors[0].reason);
      assert.deepEqual((found.warnings ?? []).map(({ kind }) => kind), told);
      for (const [k, value] of last(found.value).entries()) assert.ok(Number.isFinite(value), `number ${k}`);
    }
  });

  test("a point impulse belongs to just one group of close timestamps", (): void => {
    const gap: number = 3 / 4_294_967_296;
    const run = (middle: number) => ask({
      bodies: [cord([])], gravity: zero, start: [], interval: { start: 0, end: 0.1 },
      laws: [0, middle, 2].map((index, statement) => {
        const second: number = 0.05 + index * gap;
        return {
          type: "impulse" as const, statement, during: { start: second, end: second },
          size: null, at: { type: "points" as const, body: 0, part: 0, points: Uint32Array.of(4), weights: Float64Array.of(1) },
          in: { type: "moves" as const, move: stand(0).move },
          impulse: { ...zero, x: 0.005 }, moment: null,
        };
      }),
    });
    const grouped = run(0);
    const adjacent = run(1);
    assert.ok(grouped.success && adjacent.success);
    // Three 0.005 N s impulses on 0.05 kg of cord.
    near(adjacent.value.end[0]!.speeds[0]!, 0.3, 1e-7, "speed along the cord");
    assert.deepEqual(adjacent.value.end, grouped.value.end);
    assert.deepEqual(adjacent.warnings, grouped.warnings);
  });

  test("a push of one second twists no cord, which is told where the shape would show it", (): void => {
    for (const [bent, told] of [[true, ["missing"]], [false, []]] as const) {
      const found = ask({
        bodies: [wire(bent, true)], gravity: zero, interval: { start: 0, end: 0.1 },
        laws: [{ type: "impulse", statement: 9, during: { start: 0.05, end: 0.05 }, size: null, at: { type: "points", body: 0, part: 0, points: Uint32Array.of(4), weights: Float64Array.of(1) }, in: { type: "moves", move: stand(0).move }, impulse: zero, moment: { x: 0.001, y: 0, z: 0 } }],
      });
      assert.ok(found.success, found.success ? "" : found.errors[0].reason);
      assert.deepEqual((found.warnings ?? []).map(({ kind }) => kind), told);
    }
  });

  test("one direction in the axes of a cord leaves the others free", (): void => {
    // Along the cord the place that is held is as deep as the end that hangs straight down, and beside it nothing pulls.
    const found = ask({
      bodies: [cord([0])], led: [stand(0)],
      holds: [{ ...hold, turns: false, directions: Float64Array.of(1, 0, 0), a: { type: "link", body: 5, link: 0, at: { position: { x: 0.2, y: -length, z: 0 }, rotation: still } }, b: points(count) }],
    });
    assert.ok(found.success, found.success ? "" : found.errors[0].reason);
    const places = last(found.value);
    near(places[3 * count], 0, 0.001, "beside");
    near(places[3 * count + 1], -length, 0.001, "depth");
  });
});

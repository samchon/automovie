import type {
  AutoMovieStagingFindingKind,
  IAutoMovieResolvedRig,
  IAutoMovieRigLooseCord,
  IAutoMovieRigMaterial,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../internal/findings/createFindingReport";
import { loadEnd } from "../internal/loose-simulation/loadEnd";
import { prepareLoose } from "../internal/loose-simulation/prepareLoose";
import { prepareSystem } from "../internal/loose-simulation/prepareSystem";
import { pushPoints } from "../internal/loose-simulation/pushPoints";
import { readEnd } from "../internal/loose-simulation/readEnd";
import { twistCords } from "../internal/loose-simulation/twistCords";
import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type ISimulated = AutoMoviePhysicsLooseSimulation.ISimulated;

describe("Cord loose-simulation contracts, findings and continuation", (): void => {
  const G: number = 9.81;
  const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };
  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[] = []): IAutoMovieStagedCurve {
    return { kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value, k) => [value, rates[k] ?? 0, 0, 0])) };
  }
  function move(place: readonly number[], speed: readonly number[] = []): AutoMoviePhysicsLooseSimulation.ILed["move"] {
    return { place: curve("place", place, speed), attitude: curve("attitude", [0, 0, 0, 1]) };
  }
  /** A cord on a root that stands in the origin, its points as given. */
  function body(points: readonly (readonly [number, number, number])[], fixed: readonly number[], more: Partial<IAutoMovieRigLooseCord> = {}): AutoMoviePhysicsLooseSimulation.IBody {
    const cord: IAutoMovieRigLooseCord = {
      type: "cord", id: "cord", closed: false, radius: 0.004, density: 0.1, stretch: null, bend: 0, twist: 0, damping: 0, material: "hemp",
      rest: Float64Array.from(points.flat()), fixed: fixed.length > 0 ? [{ link: "root", points: Uint32Array.from(fixed) }] : [], ...more,
    };
    const rig: IAutoMovieResolvedRig = {
      rig: { type: "rig", id: "one", links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }], loose: [cord] },
      digest: "one", links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null,
    };
    return {
      body: 0, loose: [0], shape: [], rig,
      pieces: { body: 0, interval: { start: 0, end: 100 }, holder: -1, ...move([0, 0, 0]), coordinates: [], still: new Float64Array(0) },
    };
  }
  function ask(props: Pick<IProps, "bodies"> & Partial<IProps>): ReturnType<typeof AutoMoviePhysicsLooseSimulation.simulate> {
    return AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -G, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.25 }, start: "settled", most: 1e12, ...props,
    });
  }
  function simulate(props: Pick<IProps, "bodies"> & Partial<IProps>): ISimulated {
    const read = ask(props);
    assert.ok(read.success, read.success ? "" : read.errors[0].reason);
    return read.value;
  }
  /** What is played although something is wrong with it, asserting exact ordered errors and warnings separately. */
  function told(
    props: Pick<IProps, "bodies"> & Partial<IProps>,
    expected: {
      readonly errors: readonly AutoMovieStagingFindingKind[];
      readonly warnings?: readonly AutoMovieStagingFindingKind[];
    },
    what: string = [...expected.errors, ...(expected.warnings ?? [])].join(),
  ): ISimulated {
    const read = ask(props);
    const actualErrors: readonly AutoMovieStagingFindingKind[] = read.success
      ? []
      : read.errors.map(({ kind }) => kind);
    const actualWarnings: readonly AutoMovieStagingFindingKind[] = (
      read.warnings ?? []
    ).map(({ kind }) => kind);
    const expectedWarnings: readonly AutoMovieStagingFindingKind[] =
      expected.warnings ?? [];
    assert.equal(
      read.success,
      expected.errors.length === 0,
      `${what}: expected success=${expected.errors.length === 0}`,
    );
    assert.deepEqual(
      actualErrors,
      expected.errors,
      `${what}: errors ${read.success ? "" : read.errors.map(({ reason }) => reason).join(" | ")}`,
    );
    assert.deepEqual(
      actualWarnings,
      expectedWarnings,
      `${what}: warnings ${(read.warnings ?? []).map(({ reason }) => reason).join(" | ")}`,
    );
    return read.value;
  }
  /** The last stored places, three numbers for each point. */
  function last({ loose: [blocks] }: ISimulated): number[] {
    const { places, points } = blocks[blocks.length - 1];
    return [...places.slice(-3 * points)];
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }
  function lay(places: readonly (readonly number[])[]): IProps["start"] {
    return [{ part: { body: 0, link: null, loose: 0 }, places: Float64Array.from(places.flat()), speeds: new Float64Array(3 * places.length), rest: null, memory: new Float64Array(0) }];
  }
  function row(count: number, length: number, at: readonly [number, number, number] = [0, 0, 0], way: readonly [number, number, number] = [1, 0, 0]): [number, number, number][] {
    return Array.from({ length: count + 1 }, (_, k) => [at[0] + (way[0] * length * k) / count, at[1] + (way[1] * length * k) / count, at[2] + (way[2] * length * k) / count]);
  }
  function plate(material: IAutoMovieRigMaterial | null, tilt: number = 0): AutoMoviePhysicsLooseSimulation.ILed {
    const solid: IAutoMovieRigSolid = { kind: "box", id: "plate", material: "stone", halfExtents: { x: 3, y: 0.5, z: 1 }, transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: still } };
    return { body: 1, link: 0, material, solid, move: { place: curve("place", [0, 0, 0]), attitude: curve("attitude", [0, 0, Math.sin(tilt / 2), Math.cos(tilt / 2)]) } };
  }
  function rubs(friction: number): AutoMoviePhysicsLooseSimulation.IContact {
    return {
      statement: 7, during: always, resists: null, breaks: null, response: { friction, restitution: 0, stated: true, compliance: null },
      a: [{ body: 0, link: null, loose: 0 }], b: [{ body: 1, link: 0, loose: null }],
    };
  }
  const material: IAutoMovieRigMaterial = { id: "stone", friction: 0.5, restitution: 0 };

  test("a jump along a cord separates an ending force from the new impulse", () => {
    const points: [number, number, number][] = [[0, 0, 0], [1, 0, 0], [3, 0, 0], [4, 0, 0]];
    const along = {
      type: "along", body: 0, part: 0,
      at: { kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
        coefficients: Float64Array.of(0.25, 0, 0, 0, 3.75, 0, 0, 0) },
    } as const;
    const hold = {
      statement: 3, during: always, turns: true, breaks: null, directions: Float64Array.of(1, 0, 0),
      a: { type: "made", at: { position: zero, rotation: still }, members: [{ weight: 1, end: along }] },
      b: { type: "link", body: 0, link: 0, at: { position: { ...zero, x: 3.75 }, rotation: still } },
    } as const;
    const bodies = [body(points, [])];
    const start = lay(points);
    const held = simulate({
      bodies, gravity: zero, start, interval: { start: 1, end: 1.01 },
      holds: [{ ...hold, a: along, turns: false }],
    });
    assert.deepEqual(last(held), points.flat());

    const at = { type: "points", body: 0, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) } as const;
    const common = { at, in: { type: "moves", move: move([0, 0, 0]) }, size: null, moment: null } as const;
    const prepared = prepareLoose(createFindingReport("along"), {
      bodies, start, led: [], changes: [], contacts: [], holds: [hold], gravity: zero,
      interval: { start: 0, end: 2 }, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, most: 1e9,
      laws: [
        { ...common, type: "force", statement: 4, during: { start: 0, end: 1 }, force: { ...zero, x: 4 } },
        { ...common, type: "impulse", statement: 5, during: { start: 1, end: 1 }, impulse: { ...zero, x: 4 } },
      ],
    });
    const end = prepared.holds[0].a;
    const pushes = prepared.pushes.map(({ law }) => ({ law, at: end, axes: end }));
    const one = { ...prepared, pushes };
    const places = Float64Array.of(0, 0, 0, 1, 0, 0, 3, 0, 0, 3, 1, 0);
    const states = new Float64Array(0);
    for (const side of ["left", "right"] as const) {
      const known = readEnd(one, end, places, states, 1, side);
      assert.deepEqual(known.place, side === "left" ? [0.25, 0, 0] : [3, 0.75, 0]);
      const loads = loadEnd(one, end, {
        statement: 5, point: known.place, force: [0, 0, 0], moment: [1, 0, 0],
      }, places, states, 1, known, side);
      assert.deepEqual(loads[0].cord, side === "left" ? [0, 1, 2] : [2, 3, 1]);
    }
    const force = pushPoints(one, "force", places, states, 1);
    const impulse = pushPoints(one, "impulse", places, states, 1);
    assert.ok(force && impulse);
    assert.deepEqual([...force], [3, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
    const unit = 1 / Math.sqrt(5);
    [0, 0, 0, 0, 0, 0, unit, 2 * unit, 0, 3 * unit, 6 * unit, 0].forEach(
      (value, i) => near(impulse[i], value, 1e-13, "outgoing impulse"),
    );
    const twist = pushes.map(({ law, ...rest }) => ({ ...rest, law: { ...law, moment: { ...zero, x: 1 } } }));
    const loads = twistCords({ ...one, pushes: twist }, prepareSystem(one, [true], []),
      Float64Array.from(points.flat()), states, 1.25, { second: 1, length: 0.25, places, rigids: states });
    assert.equal(loads.length, 1);
    assert.deepEqual(loads[0].point, [3, 0.75, 0]);
  });

  test("a finest point track reports lost Float32 precision and preserves the continuation", (): void => {
    const base: number = 65536;
    const offset: number = 1 / 512;
    for (const height of [base, base + offset]) {
      const points = row(8, 1, [0, height, 0]);
      const result = told({
        bodies: [body(points, [])], start: lay(points), gravity: zero, interval: { start: 0, end: 1 / 60 },
      }, { errors: height === base ? [] : ["undecided"] });
      assert.equal(result.end[0].places[1], height);
      assert.equal(last(result)[1], base);
      const blocks = result.loose[0];
      assert.ok(blocks.length > 0);
      for (const block of blocks) {
        assert.ok(block.error >= height - base);
        assert.ok(block.error <= height - base + 1e-12);
      }
    }
  });

  test("thin cords that pass each other between two frames are seen", (): void => {
    const thin: Partial<IAutoMovieRigLooseCord> = { radius: 0.0005, stretch: 1_000 };
    function fall(beside: number, response: "passes" | null): ReturnType<typeof ask> {
      const lines: readonly (readonly [number, number, number][])[] = [row(10, 1), row(10, 1, [0.52 + beside, 0.05, -0.5], [0, 0, 1])];
      return ask({
        bodies: lines.map((points, index) => {
          const own = body(points, index === 0 ? [0, 10] : [], thin);
          return { ...own, body: index, pieces: { ...own.pieces!, body: index } };
        }),
        start: lines.map((points, index) => ({
          part: { body: index, link: null, loose: 0 }, places: Float64Array.from(points.flat()), rest: null, memory: new Float64Array(0),
          speeds: Float64Array.from(points.flatMap(() => [0, -6 * index, 0])),
        })),
        contacts: response === null ? [] : [{ statement: 1, during: always, resists: null, breaks: null, response, a: [{ body: 0, link: null, loose: 0 }], b: [{ body: 1, link: null, loose: 0 }] }],
        interval: { start: 0, end: 1 / 60 },
      });
    }
    const met = fall(0, null);
    assert.ok(met.success, met.success ? "" : met.errors.map(({ reason }) => reason).join(" | "));
    assert.equal(met.value.events.filter(({ kind }) => kind === "impact").length, 1);
    function above({ value: { end } }: ReturnType<typeof ask>): number {
      return end[1].places[16] - end[0].places[16];
    }
    assert.ok(above(met) > 0, "one lies on the other");
    const passed = fall(0, "passes");
    assert.ok(passed.success && above(passed) < -0.04, "stated to pass");
    const miss = fall(0.6, null);
    assert.ok(miss.success, "beside the end of the other");
    assert.equal(miss.value.events.filter(({ kind }) => kind === "impact").length, 0, "near-miss has zero impacts");
    const dt: number = 1 / 60;
    const expectedY: number = 0.05 - 6 * dt - 0.5 * G * dt * dt;
    near(miss.value.end[1]!.places[16]!, expectedY, 1e-3, "near-miss follows unobstructed trajectory");
  });

  test("a cord that is drawn too far between two frames parts", (): void => {
    const [length, stretch, speed]: [number, number, number] = [0.5, 1_000, 2];
    const turning: number = Math.sqrt(stretch / length / (0.1 * length / 2));
    const strain: number = speed / turning / length;
    assert.ok(Math.PI / 2 / turning < 1 / 60 && Math.sin(turning / 60) < 0);
    function pull(breaks: number): ReturnType<typeof ask> {
      return ask({
        bodies: [body(row(1, length), [0], { stretch, breaks })], gravity: zero, interval: { start: 0, end: 1 / 60 },
        start: [{ part: { body: 0, link: null, loose: 0 }, places: Float64Array.of(0, 0, 0, length, 0, 0), speeds: Float64Array.of(0, 0, 0, speed, 0, 0), rest: null, memory: new Float64Array(0) }],
      });
    }
    const parts = pull(0.9 * strain);
    assert.ok(parts.success, parts.success ? "" : parts.errors[0].reason);
    const [torn] = parts.value.events;
    assert.deepEqual([parts.value.events.length, torn.kind, torn.statement], [1, "parted", -1]);
    near(torn.second, Math.asin(0.9) / turning, 0.002, "second of the tear");
    const [block] = parts.value.loose[0];
    assert.equal(block.points, 4);
    assert.deepEqual([...block.from!.weights.slice(6)], [0.5, 0.5, 0, 0.5, 0.5, 0]);
    const whole = pull(1.1 * strain);
    assert.ok(whole.success);
    assert.deepEqual([whole.value.events.length, whole.value.loose[0][0].points], [0, 2]);
  });

  test("a begin of other lengths is brought to them without a speed, and named when it is far", (): void => {
    const [count, piece, radius]: [number, number, number] = [12, 0.02, 0.1];
    function arc(short: number, turned: boolean): readonly (readonly number[])[] {
      const angle: number = 2 * Math.asin((piece - short) / (2 * radius));
      const points = Array.from({ length: count + 1 }, (_, k) => [radius * Math.sin(angle * (k - count / 2)), radius * Math.cos(angle * (k - count / 2)), 0]);
      return turned ? points.reverse() : points;
    }
    const lies = (short: number, turned: boolean): ReturnType<typeof ask> => ask({ bodies: [body(row(count, count * piece), [])], gravity: zero, start: lay(arc(short, turned)) });
    const near10 = lies(3e-5, false);
    assert.ok(near10.success, near10.success ? "" : near10.errors[0].reason);
    const places = last(near10.value);
    const given = arc(3e-5, false).flat();
    for (let k: number = 0; k < count; ++k)
      near(Math.hypot(...[0, 1, 2].map((axis) => places[3 * k + 3 + axis] - places[3 * k + axis])), piece, 1e-6, `length of piece ${k}`);
    for (const [k, value] of places.entries()) near(value, given[k], 0.001, `number ${k} stays near`);
    for (const { speeds } of near10.value.loose[0]) assert.ok(speeds.every((speed) => Math.abs(speed) < 1e-4), "nothing moves");
    const back = lies(3e-5, true);
    assert.ok(back.success);
    const other = last(back.value);
    for (let k: number = 0; k <= count; ++k)
      for (let axis: number = 0; axis < 3; ++axis) near(other[3 * (count - k) + axis], places[3 * k + axis], 1e-6, `point ${k} from the other end`);
    const far = lies(0.002, false);
    assert.ok(!far.success && far.value !== null);
    assert.deepEqual(far.errors.map(({ kind }) => kind), ["conflict"]);
    assert.match(far.errors[0].reason, /loose part 0 of body 0/);
  });

  test("a cord begins with the speed of what holds it and not of its own root", (): void => {
    const hold: AutoMoviePhysicsLooseSimulation.IHold = {
      statement: 3, during: always, turns: false, breaks: null, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
      a: { type: "points", body: 0, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) },
      b: { type: "link", body: 5, link: 0, at: { position: zero, rotation: still } },
    };
    const found = simulate({
      bodies: [body(row(10, 0.5, [0, 0, 0], [0, -1, 0]), [])], holds: [hold], interval: { start: 0, end: 0.1 },
      led: [{ body: 5, link: 0, material: null, move: move([0, 0, 0], [2, 0, 0]), solid: { kind: "sphere", id: "far", material: "stone", radius: 0.01, transform: { position: { x: 0, y: 50, z: 0 }, rotation: still } } }],
    });
    const [{ speeds, points }] = found.loose[0];
    for (let point: number = 0; point < points; ++point) near(speeds[3 * point], 2, 1e-6, `speed of point ${point}`);
    const places = last(found);
    for (let point: number = 0; point < points; ++point) near(places[3 * point], 0.2, 0.001, `way of point ${point}`);
  });

  test("a cord is stored with few states, in the axes of the link that carries it", async ({ annotate }): Promise<void> => {
    const count: number = 10;
    const hangs = body(row(count, 0.5, [0, 0, 0], [0, -1, 0]), [0]);
    const { loose: [carried], end: [carriedEnd] } = simulate({ bodies: [{ ...hangs, pieces: { ...hangs.pieces!, ...move([0, 0, 0], [2, 0, 0]) } }], interval: { start: 0, end: 0.1 } });
    assert.deepEqual(carried.map(({ link, places }) => [link, places.length]), [[0, 3 * (count + 1)]], "one state");
    for (const [k, value] of carried[0].places.entries())
      near(value, k % 3 === 1 ? -0.05 * (Math.floor(k / 3) % (count + 1)) : 0, 0.001, `number ${k} in the link`);

    const points = row(count, 0.5);
    const { loose: [falls], end: [fallsEnd] } = simulate({ bodies: [body(points, [])], start: lay(points), interval: { start: 0, end: 0.5 } });
    const states: number = falls.reduce((sum, { places }) => sum + places.length / 3 / (count + 1), 0);
    assert.ok(states < 30, `a parabola over 30 frames takes ${states} states`);
    assert.ok(falls.every(({ link, error }) => link === -1 && error <= 1e-4));
    for (const [name, blocks, final] of [["carried", carried, carriedEnd], ["falling", falls, fallsEnd]] as const) {
      assert.equal(blocks.at(-1)!.memory?.data, final.memory);
      const knots = blocks.map(({ places }) => places.length / (3 * (count + 1)));
      const buffers = new Set(blocks.flatMap(({ places, speeds }) => [places.buffer, speeds.buffer]));
      const bytes = [...buffers].reduce((sum, buffer) => sum + buffer.byteLength, 0);
      assert.equal(bytes, 2 * 132 * knots.reduce((a, b) => a + b, 0));
      assert.equal(final.memory.buffer.byteLength, 8 * (1 + 9 + 4 * 33 + 10 * count + 2));
      assert.ok(!buffers.has(final.memory.buffer));
      await annotate(JSON.stringify({ name, points: count + 1, blocks: blocks.length, knots,
        places: bytes / 2, speeds: bytes / 2, memory: final.memory.buffer.byteLength }));
    }
  });

  test("what passes through a solid minds no clearance", (): void => {
    const points = row(4, 0.2, [0, 0.05, 0]);
    const props = { bodies: [body(points, [])], start: lay(points), interval: { start: 0, end: 0.2 }, contacts: [{ ...rubs(0), response: "passes" as const, resists: 1 }] };
    assert.deepEqual(last(simulate({ ...props, led: [{ ...plate(material), clearance: 0.02 }] })), last(simulate({ ...props, led: [plate(material)] })));
  });

  test("a pair does what is stated", (): void => {
    const points = row(4, 0.2, [0, 0.05, 0]);
    const props = { bodies: [body(points, [])], led: [plate(material)], start: lay(points), interval: { start: 0, end: 0.25 } };
    const passes = { ...rubs(0), response: "passes" as const };
    assert.deepEqual(last(simulate({ ...props, contacts: [passes] })), last(simulate({ ...props, led: [] })));
    const weight: number = 0.02 * G;
    const slowed = last(simulate({ ...props, contacts: [{ ...passes, resists: 3 * weight }] }));
    near(slowed[1], 0.004 - 0.046 / 2, 0.002, "depth in what resists");
    const stuck = last(simulate({ ...props, led: [{ ...plate(material), move: move([0, 0, 0], [0, 1, 0]) }], contacts: [{ ...rubs(0), response: "sticks" }] }));
    assert.ok(stuck.every((one, k) => k % 3 !== 1 || Math.abs(one - 0.254) < 0.002), "rides on the plate");
    const loose = simulate({ ...props, led: [{ ...plate(material), move: move([0, 0, 0]) }], contacts: [{ ...rubs(0), response: "sticks", breaks: weight / 2 }] });
    assert.ok(loose.events.some(({ kind }) => kind === "parted"));
  });

  test("a cord goes to another rest shape, and a request goes on in the middle of it", (): void => {
    const count: number = 6;
    const line = row(count, 0.3);
    const angle: number = Math.PI / 2 / count;
    const wide: number = 0.3 / (Math.PI / 2);
    const bent: number[] = Array.from({ length: count + 1 }, (_, k) => [wide * Math.sin(k * angle), wide * (1 - Math.cos(k * angle)), 0]).flat();
    const props = {
      bodies: [body(line, [0, 1], { bend: 0.01, twist: 0.01, damping: 0.9 })], gravity: zero,
      changes: [{ type: "shape" as const, statement: 4, part: { body: 0, link: null, loose: 0 }, rest: Float64Array.from(bent), during: { start: 0.05, end: 0.25 } }],
    };
    const whole = simulate({ ...props, start: lay(line), interval: { start: 0, end: 0.3 } });
    const first = simulate({ ...props, start: lay(line), interval: { start: 0, end: 0.15 } });
    const { rest: half } = first.end[0], { rest: full } = whole.end[0];
    assert.ok(half && full);
    for (const [k, value] of bent.entries()) {
      near(full[k], value, 1e-12, "rest shape at the end");
      near(half[k], (line.flat()[k] + value) / 2, 1e-12, "rest shape in the middle");
    }
    assert.deepEqual(simulate({ ...props, start: first.end, interval: { start: 0.15, end: 0.3 } }).end, whole.end);
  });

  test("two rest shapes of one part at the same time keep the first and tell of the other", (): void => {
    const line = row(4, 0.2);
    const part = { body: 0, link: null, loose: 0 };
    const rest: Float64Array = Float64Array.from(line.flat(), (value, k) => (k % 3 === 1 ? value + 0.01 : value));
    const shape = (statement: number, start: number, end: number) =>
      ({ type: "shape" as const, statement, part, rest, during: { start, end } });
    const props = { bodies: [body(line, [0, 1], { bend: 0.01, twist: 0.01, damping: 0.9 })], interval: { start: 0, end: 0.15 }, start: lay(line) };
    for (const [start, end] of [[0.05, 0.15], [0.02, 0.1], [0, 0.1]] as const) {
      const played = told({ ...props, changes: [shape(4, 0, 0.1), shape(5, start, end)] }, { errors: ["range"] });
      assert.deepEqual(played.end, simulate({ ...props, changes: [shape(4, 0, 0.1)] }).end);
    }
    simulate({ ...props, changes: [shape(4, 0, 0.1), shape(5, 0.1, 0.15)] });
  });

  test("a part whose own damping nobody stated is named", (): void => {
    const points = row(4, 0.2);
    assert.deepEqual(simulate({ bodies: [body(points, [0])] }).undamped, []);
    assert.deepEqual(simulate({ bodies: [body(points, [0], { damping: undefined })], start: lay(points) }).undamped, [{ body: 0, link: null, loose: 0 }]);
  });

  test("a request that goes on in a touch gives the bits of one long request", (): void => {
    const points = row(4, 0.2, [0, 0.05, 0]);
    const props = { bodies: [body(points, [], { damping: 0.3 })], led: [plate(material)], contacts: [rubs(0.5)] };
    const whole = simulate({ ...props, start: lay(points), interval: { start: 0, end: 0.25 } });
    const first = simulate({ ...props, start: lay(points), interval: { start: 0, end: 0.125 } });
    const second = simulate({ ...props, start: first.end, interval: { start: 0.125, end: 0.25 } });
    assert.deepEqual(second.end, whole.end);
    assert.deepEqual(simulate({ ...props, start: lay(points), interval: { start: 0, end: 0.25 } }), whole);
  });

  test("what is wrong is told beside what is played", (): void => {
    const hung = body(row(10, 1), [0]);
    const hold: AutoMoviePhysicsLooseSimulation.IHold = {
      statement: 3, during: always, turns: false, breaks: null, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
      a: { type: "points", body: 0, part: 0, points: Uint32Array.of(10), weights: Float64Array.of(1) },
      b: { type: "link", body: 1, link: 0, at: { position: { x: 1.1, y: 0, z: 0 }, rotation: still } },
    };
    const far = { ...plate(material), move: move([0, 0, 0]), solid: { ...plate(material).solid, transform: { position: { x: 0, y: -40, z: 0 }, rotation: still } } } as AutoMoviePhysicsLooseSimulation.ILed;
    const drawn = last(told({ bodies: [hung], led: [far], holds: [hold] }, { errors: ["conflict"] }, "ends farther apart than the cord is long"));
    for (const [axis, wanted] of [1.1, 0, 0].entries()) near(drawn[30 + axis], wanted, 0.001, "the held end is where it is held");
    const alone = last(told({ bodies: [hung], holds: [{ ...hold, b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } } }] }, { errors: ["reference"] }, "a hold on nothing"));
    near(alone[31], -1, 0.002, "without the hold it hangs down");
    const low = row(4, 0.2, [0, 0.01, 0]);
    const strange = ask({ bodies: [body(low, [])], led: [plate(null)], start: lay(low) });
    assert.ok(strange.success);
    assert.match(strange.warnings?.[0].reason ?? "", /friction is not known. 0.5 is assumed/);
    assert.deepEqual(strange.value.end, simulate({ bodies: [body(low, [])], led: [plate(material)], contacts: [rubs(0.5)], start: lay(low) }).end, "as with a stated friction of 0.5");
    const inside = row(4, 0.2, [0, -0.1, 0]);
    const deep = last(told({ bodies: [body(inside, [])], led: [plate(material)], contacts: [rubs(0.5)], start: lay(inside) }, { errors: ["conflict"] }, "an overlap at the begin"));
    near(deep[1], -0.1, 0.002, "it stays where it was laid");
    told({ bodies: [body(low, [], { damping: 1 })], start: lay(low) }, { errors: ["range"] });
    assert.deepEqual(last(told({ bodies: [body(low, [])], start: lay(low), most: 10 }, { errors: ["undecided"] }, "too few operations")), last(simulate({ bodies: [body(low, [])], start: lay(low), gravity: zero })), "it stands");
    const few = ask({ bodies: [body(low, [])], start: lay(low), most: 10 });
    assert.ok(!few.success);
    const lacks: number = Number(/lacks ([0-9.]+)/.exec(few.errors.find(({ kind }) => kind === "undecided")!.reason)![1]);
    assert.ok(lacks > 0);
    const less = ask({ bodies: [body(low, [])], start: lay(low), most: 9 });
    assert.ok(!less.success);
    assert.ok(less.errors.some(({ reason }) => reason.includes(`lacks ${lacks + 1}.`)));
    const falls = last(told({ bodies: [body(low, [])] }, { errors: ["undecided"] }, "nothing on which it can rest"));
    near(falls[1], 0.01 - (G * 0.25 * 0.25) / 2, 0.001, "it falls from where it was laid");

    const flat: readonly (readonly [number, number, number])[] = [[0, 0, 0], [0, 0, 0], [0.1, 0, 0]];
    const dropped = last(told({ bodies: [body(flat, [])], start: lay(flat) }, { errors: ["range"] }, "a piece without a length"));
    for (const point of [0, 1, 2]) near(dropped[3 * point + 1], -(G * 0.25 * 0.25) / 2, 0.001, `height of point ${point}`);
    const light = last(told({ bodies: [body(low, [], { density: 0 })], start: lay(low) }, { errors: ["range"] }, "no density"));
    near(light[1], 0.01 - (G * 0.25 * 0.25) / 2, 0.001, "it falls as if it were of water");
    const stranger = lay(low) as readonly AutoMoviePhysicsLooseSimulation.IState[];
    told({ bodies: [body(low, [])], start: [...stranger, { ...stranger[0], part: { body: 4, link: null, loose: 0 } }] }, { errors: ["reference"] }, "a state of nothing");

    const mixed = last(told(
      { bodies: [body(low, [], { damping: 1 })], led: [plate(null)], start: lay(low) },
      { errors: ["range"], warnings: ["missing", "missing"] },
      "invalid damping error alongside unknown friction and restitution warnings",
    ));
    near(mixed[1], 0.004, 1e-3, "cord still settles onto the plate despite mixed findings");
  });
});

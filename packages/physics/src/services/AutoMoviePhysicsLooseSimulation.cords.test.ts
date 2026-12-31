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

describe("Cords that hang, swing, bend, slide and stick", (): void => {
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

    // Public loads name points. Exercise the prepared push with the
    // moving end of the hold, both as the place and as the axes.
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
    // Last edge plus a quarter of the preceding 2 m edge points along (1,2).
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
    // At 2^16 the Float32 spacing above the origin is 1/128 m. A
    // quarter of that spacing must round down even at every solver knot.
    const base: number = 2 ** 16;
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

  test("a cord on an elastic tie hangs lower by its weight, and higher when a force bears a part of it", (): void => {
    const [length, stretch, weight]: readonly number[] = [0.5, 5, 0.1 * G];
    const world = { type: "moves", move: move([0, length, 0]) } as const;
    const top = { type: "points", body: 0, part: 0, points: Uint32Array.of(0), weights: Float64Array.of(1) } as const;
    const tie: IProps["laws"][number] = {
      type: "tie", statement: 4, during: always, size: null, a: world, over: [], b: top, length: curve("scalar", [length]), stretch, damping: 0, breaks: null,
    };
    for (const share of [0, 0.5]) {
      const [, y]: readonly number[] = last(simulate({
        bodies: [body(row(8, 1, [0, 0, 0], [0, -1, 0]), [])],
        laws: [tie, { type: "force", statement: 5, during: always, size: null, at: top, in: world, force: { x: 0, y: share * weight, z: 0 }, moment: null }],
      }));
      near(y, (-(1 - share) * weight * length) / stretch, 2e-3, `height of the top with ${share} of the weight borne`);
    }
  });

  test("a slack cord hangs in a catenary", (): void => {
    for (const [span, rise, length] of [[1, 0, 1.5], [0.4, 0.3, 2], [1, 0.2, 1.05]]) {
      const count: number = 60;
      const found = last(simulate({
        bodies: [body(row(count, length), [0])],
        holds: [{
          statement: 3, during: always, turns: false, breaks: null, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
          a: { type: "points", body: 0, part: 0, points: Uint32Array.of(count), weights: Float64Array.of(1) },
          b: { type: "link", body: 5, link: 0, at: { position: zero, rotation: still } },
        }],
        led: [{ body: 5, link: 0, material: null, move: move([span, rise, 0]), solid: { kind: "sphere", id: "far", material: "stone", radius: 0.01, transform: { position: { x: 0, y: 50, z: 0 }, rotation: still } } }],
      }));
      // y = a cosh((x - m) / a) + c. `a` follows from the length by halving, `m` from the rise.
      let [low, high]: [number, number] = [1e-3, 1e3];
      const flat: number = Math.sqrt(length * length - rise * rise);
      for (let turn: number = 0; turn < 200; ++turn) {
        const a: number = (low + high) / 2;
        if (2 * a * Math.sinh(span / 2 / a) > flat) low = a;
        else high = a;
      }
      const middle: number = span / 2 - low * Math.asinh(rise / (2 * low * Math.sinh(span / 2 / low)));
      const deepest: number = low * (1 - Math.cosh(middle / low));
      near(Math.min(...found.filter((_, k) => k % 3 === 1)), deepest, 0.003, `lowest place over ${span} metres`);
    }
  });

  test("a mass on a rod swings with the period of the elliptic integral", (): void => {
    for (const [length, degrees] of [[1, 60], [0.3, 120], [2, 10]]) {
      const angle: number = (degrees * Math.PI) / 180;
      let [a, b]: [number, number] = [1, Math.cos(angle / 2)];
      while (Math.abs(a - b) > 1e-14) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
      const period: number = (2 * Math.PI * Math.sqrt(length / G)) / a;
      const start = lay([[0, 0, 0], [length * Math.sin(angle), -length * Math.cos(angle), 0]]);
      const [, , , x, y] = last(simulate({ bodies: [body(row(1, length), [0])], start, interval: { start: 0, end: period / 4 } }));
      near(x, 0, 0.002, "side at a quarter");
      near(y, -length, 0.001, "height at a quarter");
    }
  });

  test("a thin rod bends under its own weight as a beam", (): void => {
    const [count, length, bend]: [number, number, number] = [30, 0.3, 0.01];
    const piece: number = length / count;
    const found = last(simulate({ bodies: [body(row(count + 1, length + piece), [0, 1], { bend, density: 0.01 })] }));
    // The bend of the first free point stands for half a piece on both sides of it.
    const free: number = length + piece / 2;
    const deep: number = (0.01 * G * free * free * free * free) / (8 * bend);
    near(-found[found.length - 2], deep, 0.03 * deep, "depth of the end");
  });

  test("thin cords that pass each other between two frames are seen", (): void => {
    const thin: Partial<IAutoMovieRigLooseCord> = { radius: 0.0005, stretch: 1_000 };
    /** One cord hangs between its ends. Another one crosses it from above, a tenth of a metre in each frame. */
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
    /** How far the middle of the falling cord is above that of the other one. */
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
    // A mass on a spring: it is farthest after a quarter of its period, and back at the end of the frame.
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

  test("a cord that gives grows by its weight", (): void => {
    const [length, stretch]: [number, number] = [2, 50];
    const found = last(simulate({ bodies: [body(row(20, length), [0], { stretch })] }));
    near(-found[found.length - 2], length + (0.1 * G * length * length) / 2 / stretch, 0.001, "length");
  });

  test("a cord that hangs at rest tears in the first picture where it cannot bear its own weight", (): void => {
    // While the rest is searched nothing tears, so only the play can tell it.
    const [count, length, stretch]: [number, number, number] = [20, 2, 50];
    const highest: number = (0.1 * G * length * (count - 0.5)) / count / stretch;
    const pull = (breaks: number): ISimulated => simulate({ bodies: [body(row(count, length, [0, 0, 0], [0, -1, 0]), [0], { stretch, breaks })] });
    const [torn] = pull(0.9 * highest).events;
    assert.ok(torn?.kind === "parted" && torn.second <= 1 / 60, `torn at ${torn?.second} s`);
    assert.deepEqual(pull(1.1 * highest).events, []);
  });

  test("a cord over a post holds up to the law of the capstan and slides beyond it", (): void => {
    const [count, length, radius]: [number, number, number] = [96, 1.92, 0.1];
    const wide: number = radius + 0.004;
    // From one end up, half around, and down again. The other side is twice as long.
    const places: readonly (readonly number[])[] = Array.from({ length: count + 1 }, (_, k) => {
      const way: number = (length * k) / count - 0.5;
      if (way < 0) return [-wide, way, 0];
      const angle: number = way / wide;
      return angle < Math.PI ? [-wide * Math.cos(angle), wide * Math.sin(angle), 0] : [wide, -(way - Math.PI * wide), 0];
    });
    const post: AutoMoviePhysicsLooseSimulation.ILed = {
      body: 1, link: 0, material: null, move: move([0, 0, 0]),
      solid: { kind: "sphere", id: "post", material: "stone", radius, transform: { position: zero, rotation: still } },
    };
    function slip(friction: number): number {
      const found = last(simulate({
        bodies: [body(row(count, length), [])], led: [post], contacts: [rubs(friction)], start: lay(places),
        tolerance: { distance: 0.005, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.3 },
      }));
      return places[count][1] - found[3 * count + 1];
    }
    // Tails of 0.5 and 1.09 metres: 2.2 to one, and with the arc 2.4 at most.
    const [held, slides]: readonly number[] = [slip(0.4), slip(0.1)];
    assert.ok(held < 0.005, `exp(0.4 pi) = 3.5 holds, and it slid by ${held}`);
    assert.ok(slides > 0.05, `exp(0.1 pi) = 1.4 does not, and it slid by ${slides}`);
  });

  test("a begin of other lengths is brought to them without a speed, and named when it is far", (): void => {
    // Each piece is given too short, in an arc without a weight, so that nothing else could move it.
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
    // From the other end the same places come out.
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

  test("a cord that lies evenly over a post rests where friction holds it", (): void => {
    const [count, length, radius]: [number, number, number] = [80, 1.6, 0.1];
    const wide: number = radius + 0.004;
    const over: readonly [number, number, number][] = Array.from({ length: count + 1 }, (_, k) => {
      const way: number = (length * k) / count - length / 2;
      const angle: number = way / wide;
      if (Math.abs(angle) <= Math.PI / 2) return [wide * Math.sin(angle), wide * Math.cos(angle), 0];
      return [Math.sign(way) * wide, (Math.PI / 2) * wide - Math.abs(way), 0];
    });
    const props = {
      bodies: [body(over, [])], tolerance: { distance: 0.005, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.1 },
      led: [{
        body: 1, link: 0, material: null, move: move([0, 0, 0]),
        solid: { kind: "capsule", id: "post", material: "stone", radius, halfLength: 0.5, transform: { position: zero, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } },
      } satisfies AutoMoviePhysicsLooseSimulation.ILed],
    };
    const resting = last(simulate({ ...props, contacts: [rubs(0.5)] }));
    assert.equal(resting.length, 3 * over.length);
    for (const [i, [x, y, z]] of over.entries()) {
      const dx = resting[3 * i]! - x;
      const dy = resting[3 * i + 1]! - y;
      const dz = resting[3 * i + 2]! - z;
      const moved = Math.sqrt(dx * dx + dy * dy + dz * dz);
      assert.ok(moved <= props.tolerance.distance, JSON.stringify({ i, moved }));
    }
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
    // It hangs under a holder that does not change its speed, so it goes on as it is.
    const places = last(found);
    for (let point: number = 0; point < points; ++point) near(places[3 * point], 0.2, 0.001, `way of point ${point}`);
  });

  test("a cord that creeps slowly is not taken for one at rest", (): void => {
    const [length, stretch, retardation, second]: [number, number, number, number] = [1, 10, 500, 3];
    const points = row(20, length, [0, 0, 0], [0, -1, 0]);
    const whole: number = (0.1 * G * length * length) / 2 / stretch;
    const found = last(simulate({ bodies: [body(points, [0], { stretch, retardation })], start: lay(points), interval: { start: 0, end: second } }));
    const grown: number = whole * (1 - Math.exp(-second / retardation));
    near(-found[found.length - 2] - length, grown, 0.1 * grown, "length");
  });

  test("a cord on a slope stands below the angle of friction and slides above it", (): void => {
    for (const degrees of [25, 30]) {
      const tilt: number = (degrees * Math.PI) / 180;
      const along: [number, number, number] = [-Math.cos(tilt), -Math.sin(tilt), 0];
      const at: [number, number, number] = [-0.004 * Math.sin(tilt), 0.004 * Math.cos(tilt), 0];
      const points = row(10, 0.4, at, along);
      const found = last(simulate({ bodies: [body(points, [])], led: [plate(material, tilt)], contacts: [rubs(0.5)], start: lay(points), interval: { start: 0, end: 0.5 } }));
      const slid: number = (found[0] - at[0]) * along[0] + (found[1] - at[1]) * along[1];
      near(slid, Math.max(0, (G * (Math.sin(tilt) - 0.5 * Math.cos(tilt)) * 0.25) / 2), 0.001, `way at ${degrees} degrees`);
    }
  });

  test("a cord that slides has the friction in motion until it lies still", (): void => {
    const [speed, sliding]: [number, number] = [1, 0.3];
    const points = row(10, 0.4, [0, 0.004, 0]);
    const [begin] = lay(points) as readonly AutoMoviePhysicsLooseSimulation.IState[];
    const start = [{ ...begin, speeds: Float64Array.from(points.flatMap(() => [speed, 0, 0])) }];
    const contacts = [{ ...rubs(0.5), response: { friction: 0.5, sliding, restitution: 0, stated: true, compliance: null } }];
    const props = { bodies: [body(points, [])], led: [plate(material)], contacts, start };
    const whole = simulate({ ...props, interval: { start: 0, end: 0.5 } });
    near(last(whole)[0], (speed * speed) / (2 * sliding * G), 0.002, "way to rest");
    const first = simulate({ ...props, interval: { start: 0, end: 0.25 } });
    assert.deepEqual(simulate({ ...props, start: first.end, interval: { start: 0.25, end: 0.5 } }).end, whole.end);
  });

  test("a cord at rest loads what bears it with its weight, and nothing moves on", (): void => {
    const points = row(10, 0.4, [0, 0.05, 0]);
    const found = simulate({ bodies: [body(points, [])], led: [plate(material)], contacts: [rubs(0.5)], start: lay(points), interval: { start: 0, end: 2 } });
    const load = found.loads.find((one) => one.body === 1);
    assert.ok(load);
    near(load.force.coefficients[load.force.coefficients.length - 8], -0.1 * 0.4 * G, 1e-4, "weight");
    const [blocks] = found.loose;
    const { places, speeds, points: count, depth, interval: { end } } = blocks[blocks.length - 1];
    assert.deepEqual([places.length, end], [3 * count, 2], "one state tells of the whole rest");
    assert.ok(speeds.slice(-3 * count).every((one) => one === 0));
    assert.ok(depth !== null && depth <= 1e-4);
    assert.deepEqual(found.events.map(({ kind, statement }) => [kind, statement]), [["impact", 7]]);
    assert.equal(found.assumed.length, 0);
    // The sum over time is what stops the fall.
    const { times, coefficients } = load.force;
    let sum: number = 0;
    for (let piece: number = 0; piece + 1 < times.length; ++piece) sum += coefficients[12 * piece + 4] * (times[piece + 1] - times[piece]);
    near(sum, -0.04 * G * 2, 0.04 * G * 0.002, "momentum of two seconds");
  });

  test("a cord is stored with few states, in the axes of the link that carries it", async ({ annotate }): Promise<void> => {
    const count: number = 10;
    const hangs = body(row(count, 0.5, [0, 0, 0], [0, -1, 0]), [0]);
    const { loose: [carried], end: [carriedEnd] } = simulate({ bodies: [{ ...hangs, pieces: { ...hangs.pieces!, ...move([0, 0, 0], [2, 0, 0]) } }], interval: { start: 0, end: 0.1 } });
    // It hangs still in the axes of the link that carries it, however fast that one goes.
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
      // Mesh, header, four point arrays, ten histories per segment, marks and laps.
      assert.equal(final.memory.buffer.byteLength, 8 * (1 + 9 + 4 * 33 + 10 * count + 2));
      assert.ok(!buffers.has(final.memory.buffer));
      await annotate(JSON.stringify({ name, points: count + 1, blocks: blocks.length, knots,
        places: bytes / 2, speeds: bytes / 2, memory: final.memory.buffer.byteLength }));
    }
  });

  test("a cord that falls on something firm does not rise again", (): void => {
    const points = row(10, 0.4, [0, 0.05, 0]);
    // It meets the plate after 97 milliseconds with nearly one metre per second.
    const { loose: [blocks] } = simulate({ bodies: [body(points, [])], led: [plate(material)], contacts: [rubs(0.5)], start: lay(points), interval: { start: 0, end: 0.4 } });
    let [lowest, risen]: [number, number] = [Infinity, 0];
    for (const { places } of blocks)
      for (let k: number = 1; k < places.length; k += 3) {
        lowest = Math.min(lowest, places[k]);
        risen = Math.max(risen, places[k] - lowest);
      }
    near(lowest, 0.004, 1e-4, "where it lies");
    assert.ok(risen < 2e-4, `it rises again by ${risen} metres`);
  });

  test.each([0, 0.002, 0.05])("a solid that keeps %s metres clear bears a cord there, or at half of the cord", (clearance): void => {
    const height: number = Math.max(0.004, clearance);
    const contacts = [rubs(0.5)], interval = { start: 0, end: 0.5 };
    const flat = row(4, 0.2, [0, 0.08, 0]);
    const lies = last(simulate({ bodies: [body(flat, [])], led: [{ ...plate(material), clearance }], contacts, start: lay(flat), interval }));
    for (let k: number = 1; k < lies.length; k += 3) near(lies[k], height, 1e-3, `height of point ${(k - 1) / 3}`);
    // One piece lies across a ball, which none of its points meets.
    const across = row(1, 0.2, [-0.1, 0.08, 0]);
    const ball: IAutoMovieRigSolid = { kind: "sphere", id: "ball", material: "stone", radius: 0.02, transform: { position: zero, rotation: still } };
    const [, left, , , right] = last(simulate({ bodies: [body(across, [])], led: [{ ...plate(material), solid: ball, clearance }], contacts, start: lay(across), interval }));
    near((left + right) / 2, 0.02 + height, 1e-3, "height of the middle over the ball");
  });

  test("what passes through a solid minds no clearance", (): void => {
    const points = row(4, 0.2, [0, 0.05, 0]);
    const props = { bodies: [body(points, [])], start: lay(points), interval: { start: 0, end: 0.2 }, contacts: [{ ...rubs(0), response: "passes" as const, resists: 1 }] };
    assert.deepEqual(last(simulate({ ...props, led: [{ ...plate(material), clearance: 0.02 }] })), last(simulate({ ...props, led: [plate(material)] })));
  });

  test("a pair does what is stated", (): void => {
    const points = row(4, 0.2, [0, 0.05, 0]);
    const props = { bodies: [body(points, [])], led: [plate(material)], start: lay(points), interval: { start: 0, end: 0.5 } };
    const passes = { ...rubs(0), response: "passes" as const };
    assert.deepEqual(last(simulate({ ...props, contacts: [passes] })), last(simulate({ ...props, led: [] })));
    // It falls 46 mm to the touch. Three weights against one stop it after half of that, and hold it.
    const weight: number = 0.02 * G;
    const slowed = last(simulate({ ...props, contacts: [{ ...passes, resists: 3 * weight }] }));
    near(slowed[1], 0.004 - 0.046 / 2, 0.002, "depth in what resists");
    const stuck = last(simulate({ ...props, led: [{ ...plate(material), move: move([0, 0, 0], [0, 1, 0]) }], contacts: [{ ...rubs(0), response: "sticks" }] }));
    assert.ok(stuck.every((one, k) => k % 3 !== 1 || Math.abs(one - 0.504) < 0.002), "rides on the plate");
    const loose = simulate({ ...props, led: [{ ...plate(material), move: move([0, 0, 0]) }], contacts: [{ ...rubs(0), response: "sticks", breaks: weight / 2 }] });
    assert.ok(loose.events.some(({ kind }) => kind === "parted"));
  });

  test("a cord reaches the speed at which the air bears it", (): void => {
    const points = row(4, 0.2);
    const density: number = 1.2;
    for (const face of [undefined, 2]) {
      const read = ask({
        bodies: [body(points, [], { density: 0.002, ...(face !== undefined && { face }) })], start: lay(points), interval: { start: 0, end: 3 },
        laws: [{ type: "fluid", statement: 1, during: always, size: null, on: [0], bounded: false, density, viscosity: 1.8e-5, flow: zero, surface: { type: "moves", move: move([0, 0, 0]) } }],
      });
      assert.ok(read.success);
      // Half of the density times the squared speed and the width bears what is left of its weight.
      const weight: number = (0.002 - density * Math.PI * 0.004 * 0.004) * G;
      const speed: number = Math.sqrt(weight / (0.5 * density * 0.008 * (face ?? 1)));
      near(-read.value.end[0].speeds[1], speed, 0.01 * speed, "speed");
      // The number that nobody states is told.
      assert.equal((read.warnings ?? []).filter(({ reason }) => reason.includes("how strongly a stream pushes cord")).length, face === undefined ? 1 : 0);
    }
  });

  test("a cord that is bent at rest keeps its shape and hangs from it as a bent beam", (): void => {
    const [count, radius, bend, twist, density]: [number, number, number, number, number] = [24, 0.2, 0.01, 0.005, 0.01];
    const angle: number = Math.PI / 2 / count;
    // The first piece is clamped. The bend at its end stands for half a piece on both sides of it.
    const ring: [number, number, number][] = Array.from({ length: count + 2 }, (_, k) => [radius * Math.sin(k * angle), 0, radius * (1 - Math.cos(k * angle))]);
    const props = { bodies: [body(ring, [0, 1], { bend, twist, density })] };
    const kept = last(simulate({ ...props, gravity: zero }));
    for (const [k, value] of ring.flat().entries()) near(kept[k], value, 1e-6, `number ${k} without a weight`);
    // Moment and twist at an angle from the free end, times those of a unit load there, after Castigliano.
    let deep: number = 0;
    const [whole, parts]: [number, number] = [angle * (count + 0.5), 1000];
    for (let k: number = 0; k < parts; ++k) {
      const at: number = (whole * (k + 0.5)) / parts;
      deep += ((1 - Math.cos(at)) * Math.sin(at) / bend + ((at - Math.sin(at)) * (1 - Math.cos(at))) / twist) * (whole / parts);
    }
    deep *= density * G * radius ** 4;
    const found = last(simulate(props));
    near(-found[found.length - 2], deep, 0.03 * deep, "depth of the end");
  });

  test("a stiff line between two places that are nearer than it is long lies as an elastica", (): void => {
    const [count, length, chord]: [number, number, number] = [40, 1, 0.8];
    // The complete integrals of both kinds: chord / length = 2 E / K - 1, height / length = k / K.
    function integrals(modulus: number): [number, number] {
      let [first, second]: [number, number] = [0, 0];
      for (let k: number = 0; k < 2000; ++k) {
        const root: number = Math.sqrt(1 - (modulus * Math.sin(((k + 0.5) * Math.PI) / 4000)) ** 2);
        first += Math.PI / 4000 / root;
        second += (Math.PI / 4000) * root;
      }
      return [first, second];
    }
    let [low, high]: [number, number] = [0, 0.9];
    for (let turn: number = 0; turn < 60; ++turn) {
      const middle: number = (low + high) / 2;
      const [first, second] = integrals(middle);
      if ((2 * second) / first - 1 > chord / length) low = middle;
      else high = middle;
    }
    const height: number = (low / integrals(low)[0]) * length;
    // It could rest on any side as well, so the choice is told.
    const found = last(told({
      bodies: [body(row(count, length), [], { bend: 0.01, twist: 0.01, fixed: [{ link: "root", points: Uint32Array.of(0, count), at: Float64Array.of(0, 0, 0, chord, 0, 0) }] })], gravity: zero,
    }, { errors: [], warnings: ["missing"] }));
    // A stored place has 32 bits.
    near(found[3 * count], Math.fround(chord), 1e-9, "end");
    near(Math.sqrt(found[3 * (count / 2) + 1] ** 2 + found[3 * (count / 2) + 2] ** 2), height, 0.01 * height, "height");
  });

  test("a cord whose stress runs ahead creeps to its length", (): void => {
    const [length, stretch, retardation, density]: [number, number, number, number] = [1, 10, 1, 0.1];
    const points = row(20, length, [0, 0, 0], [0, -1, 0]);
    const whole: number = (density * G * length * length) / 2 / stretch;
    for (const second of [0.5, 1]) {
      const found = last(simulate({ bodies: [body(points, [0], { stretch, retardation, density })], start: lay(points), interval: { start: 0, end: second } }));
      near(-found[found.length - 2] - length, whole * (1 - Math.exp(-second / retardation)), 0.03 * whole, `length after ${second} seconds`);
    }
  });

  test("a cord grows by its weight under any gravity", (): void => {
    for (const gravity of [0, 1.62, 24.8]) {
      const found = last(simulate({ bodies: [body(row(20, 1, [0, 0, 0], [0, -1, 0]), [0], { stretch: 50 })], gravity: { x: 0, y: -gravity, z: 0 } }));
      near(-found[found.length - 2], 1 + (0.1 * gravity) / 2 / 50, 0.001, `length at ${gravity}`);
    }
  });

  test("a cord sinks into a layer as deep as the layer was pressed in a test", (): void => {
    const radius: number = 0.004;
    const points = row(10, 0.4, [0, radius, 0]);
    // 100 pascals at one millimetre, and three times that at two.
    const soft: IAutoMovieRigMaterial = { ...material, pressed: { area: 0.01, rows: [{ force: 1, depth: 0.001 }, { force: 3, depth: 0.002 }], greatest: 0.01 } };
    const found = last(simulate({ bodies: [body(points, [])], led: [plate(soft)], contacts: [rubs(0.5)] }));
    let [low, high]: [number, number] = [0, radius];
    for (let turn: number = 0; turn < 60; ++turn) {
      const depth: number = (low + high) / 2;
      const segment: number = radius * radius * Math.acos((radius - depth) / radius) - (radius - depth) * Math.sqrt(depth * (2 * radius - depth));
      const pressure: number = depth < 0.001 ? 1e5 * depth : 100 + 2e5 * (depth - 0.001);
      if ((segment / depth) * pressure < 0.1 * G) low = depth;
      else high = depth;
    }
    near(radius - found[3 * 5 + 1], low, 2e-4, "depth");
  });

  test("a cord goes to another rest shape, and a request goes on in the middle of it", (): void => {
    const count: number = 12;
    const line = row(count, 0.3);
    const angle: number = Math.PI / 2 / count;
    const wide: number = 0.3 / (Math.PI / 2);
    const bent: number[] = Array.from({ length: count + 1 }, (_, k) => [wide * Math.sin(k * angle), wide * (1 - Math.cos(k * angle)), 0]).flat();
    const props = {
      bodies: [body(line, [0, 1], { bend: 0.01, twist: 0.01, damping: 0.9 })], gravity: zero,
      changes: [{ type: "shape" as const, statement: 4, part: { body: 0, link: null, loose: 0 }, rest: Float64Array.from(bent), during: { start: 0.1, end: 0.4 } }],
    };
    const whole = simulate({ ...props, start: lay(line), interval: { start: 0, end: 0.5 } });
    const first = simulate({ ...props, start: lay(line), interval: { start: 0, end: 0.25 } });
    const { rest: half } = first.end[0], { rest: full } = whole.end[0];
    assert.ok(half && full);
    for (const [k, value] of bent.entries()) {
      near(full[k], value, 1e-12, "rest shape at the end");
      near(half[k], (line.flat()[k] + value) / 2, 1e-12, "rest shape in the middle");
    }
    assert.deepEqual(simulate({ ...props, start: first.end, interval: { start: 0.25, end: 0.5 } }).end, whole.end);
    // What asks later finds it settled in the new shape, turned by the clamp at its first piece.
    const later = last(simulate({ ...props, interval: { start: 1, end: 1.25 } }));
    for (let point: number = 2; point <= count; ++point) {
      const [now, then]: readonly number[] = [later, bent].map((all) => Math.sqrt(all[3 * point] ** 2 + all[3 * point + 1] ** 2 + all[3 * point + 2] ** 2));
      near(now, then, 0.003, `distance of point ${point} from the clamp`);
    }
  });

  test("two rest shapes of one part at the same time keep the first and tell of the other", (): void => {
    const line = row(4, 0.2);
    const part = { body: 0, link: null, loose: 0 };
    const rest: Float64Array = Float64Array.from(line.flat(), (value, k) => (k % 3 === 1 ? value + 0.01 : value));
    const shape = (statement: number, start: number, end: number) =>
      ({ type: "shape" as const, statement, part, rest, during: { start, end } });
    const props = { bodies: [body(line, [0, 1], { bend: 0.01, twist: 0.01, damping: 0.9 })], interval: { start: 0, end: 0.2 }, start: lay(line) };
    // Overlapping times, and the same end.
    for (const [start, end] of [[0.05, 0.15], [0.02, 0.1], [0, 0.1]] as const) {
      const played = told({ ...props, changes: [shape(4, 0, 0.1), shape(5, start, end)] }, { errors: ["range"] });
      assert.deepEqual(played.end, simulate({ ...props, changes: [shape(4, 0, 0.1)] }).end);
    }
    // One after the other are both kept.
    simulate({ ...props, changes: [shape(4, 0, 0.1), shape(5, 0.1, 0.15)] });
  });

  test("a part whose own damping nobody stated is named", (): void => {
    const points = row(4, 0.2);
    assert.deepEqual(simulate({ bodies: [body(points, [0])] }).undamped, []);
    assert.deepEqual(simulate({ bodies: [body(points, [0], { damping: undefined })], start: lay(points) }).undamped, [{ body: 0, link: null, loose: 0 }]);
  });

  test("a request that goes on in a touch gives the bits of one long request", (): void => {
    const points = row(10, 0.4, [0, 0.05, 0]);
    const props = { bodies: [body(points, [], { damping: 0.3 })], led: [plate(material)], contacts: [rubs(0.5)] };
    const whole = simulate({ ...props, start: lay(points), interval: { start: 0, end: 0.5 } });
    const first = simulate({ ...props, start: lay(points), interval: { start: 0, end: 0.25 } });
    const second = simulate({ ...props, start: first.end, interval: { start: 0.25, end: 0.5 } });
    assert.deepEqual(second.end, whole.end);
    assert.deepEqual(simulate({ ...props, start: lay(points), interval: { start: 0, end: 0.5 } }), whole);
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
    // The first round is not begun, and the finding names how many operations it lacks.
    const few = ask({ bodies: [body(low, [])], start: lay(low), most: 10 });
    assert.ok(!few.success);
    const lacks: number = Number(/lacks ([0-9.]+)/.exec(few.errors.find(({ kind }) => kind === "undecided")!.reason)![1]);
    assert.ok(lacks > 0);
    const less = ask({ bodies: [body(low, [])], start: lay(low), most: 9 });
    assert.ok(!less.success);
    assert.ok(less.errors.some(({ reason }) => reason.includes(`lacks ${lacks + 1}.`)));
    const falls = last(told({ bodies: [body(low, [])] }, { errors: ["undecided"] }, "nothing on which it can rest"));
    near(falls[1], 0.01 - (G * 0.25 * 0.25) / 2, 0.001, "it falls from where it was laid");

    // Two points in one place are set apart by less than the tolerance, and the cord falls as any other.
    const flat: readonly (readonly [number, number, number])[] = [[0, 0, 0], [0, 0, 0], [0.1, 0, 0]];
    const dropped = last(told({ bodies: [body(flat, [])], start: lay(flat) }, { errors: ["range"] }, "a piece without a length"));
    for (const point of [0, 1, 2]) near(dropped[3 * point + 1], -(G * 0.25 * 0.25) / 2, 0.001, `height of point ${point}`);
    const light = last(told({ bodies: [body(low, [], { density: 0 })], start: lay(low) }, { errors: ["range"] }, "no density"));
    near(light[1], 0.01 - (G * 0.25 * 0.25) / 2, 0.001, "it falls as if it were of water");
    const stranger = lay(low) as readonly AutoMoviePhysicsLooseSimulation.IState[];
    told({ bodies: [body(low, [])], start: [...stranger, { ...stranger[0], part: { body: 4, link: null, loose: 0 } }] }, { errors: ["reference"] }, "a state of nothing");

    // Mixed faults preserve separate exact ordered errors and warnings alongside usable simulation output.
    const mixed = last(told(
      { bodies: [body(low, [], { damping: 1 })], led: [plate(null)], start: lay(low) },
      { errors: ["range"], warnings: ["missing", "missing"] },
      "invalid damping error alongside unknown friction and restitution warnings",
    ));
    near(mixed[1], 0.004, 1e-3, "cord still settles onto the plate despite mixed findings");
  });

  test("analytical round guides drive taut cords by moving surface friction, reverse symmetrically, and stay silent when still, frictionless, or clear", (): void => {
    /** Smooth C1 piecewise-cubic quaternion rotation about a unit axis at angular velocity `omega` rad/s. */
    function spinAxis(
      axis: readonly [number, number, number],
      omega: number,
      duration: number,
      pieces: number = 18,
    ): IAutoMovieStagedCurve {
      const dt: number = duration / pieces;
      const times: Float64Array = Float64Array.from({ length: pieces + 1 }, (_, k) => k * dt);
      const coefficients: Float64Array = new Float64Array(16 * pieces);
      for (let k: number = 0; k < pieces; ++k) {
        const t0: number = times[k]!;
        const t1: number = times[k + 1]!;
        const a0: number = 0.5 * omega * t0;
        const a1: number = 0.5 * omega * t1;
        const s0: number = Math.sin(a0);
        const c0: number = Math.cos(a0);
        const s1: number = Math.sin(a1);
        const c1: number = Math.cos(a1);
        const q0: readonly [number, number, number, number] = [axis[0] * s0, axis[1] * s0, axis[2] * s0, c0];
        const q1: readonly [number, number, number, number] = [axis[0] * s1, axis[1] * s1, axis[2] * s1, c1];
        const dq0: readonly [number, number, number, number] = [
          0.5 * omega * axis[0] * c0,
          0.5 * omega * axis[1] * c0,
          0.5 * omega * axis[2] * c0,
          -0.5 * omega * s0,
        ];
        const dq1: readonly [number, number, number, number] = [
          0.5 * omega * axis[0] * c1,
          0.5 * omega * axis[1] * c1,
          0.5 * omega * axis[2] * c1,
          -0.5 * omega * s1,
        ];
        for (let c: number = 0; c < 4; ++c) {
          const p0: number = q0[c]!;
          const p1: number = q1[c]!;
          const m0: number = dq0[c]!;
          const m1: number = dq1[c]!;
          const off: number = 4 * (4 * k + c);
          coefficients[off] = p0;
          coefficients[off + 1] = m0;
          coefficients[off + 2] = (3 * (p1 - p0)) / (dt * dt) - (2 * m0 + m1) / dt;
          coefficients[off + 3] = (2 * (p0 - p1)) / (dt * dt * dt) + (m0 + m1) / (dt * dt);
        }
      }
      return { kind: "attitude", width: 4, times, coefficients };
    }

    const segments: number = 16;
    const spanLength: number = 0.4;
    const wheelX: number = 0.1;
    const wheelCenterY: number = -0.075;
    const wheelSurfaceR: number = 0.08;
    const cordRadius: number = 0.0005;
    const guideRadius: number = wheelSurfaceR + cordRadius;
    const apexY: number = wheelCenterY + guideRadius; // +0.0055 m lift above anchor line
    // Wrapped polyline lifted over the round guide at x = wheelX, scaled to 99% for unstrained rest length.
    const wrapped: [number, number, number][] = Array.from({ length: segments + 1 }, (_, k) => {
      const x: number = (spanLength * k) / segments;
      const dx: number = x - wheelX;
      const linearY: number = x <= wheelX
        ? (apexY * x) / wheelX
        : (apexY * (spanLength - x)) / (spanLength - wheelX);
      const circleY: number = Math.abs(dx) < guideRadius
        ? wheelCenterY + Math.sqrt(guideRadius * guideRadius - dx * dx)
        : -Infinity;
      return [x, Math.max(linearY, circleY), 0];
    });
    const unstrained: [number, number, number][] = wrapped.map(([x, y, z]) => [0.99 * x, 0.99 * y, 0.99 * z]);

    function guidedCase(options: {
      readonly omega: number;
      readonly spinDir?: readonly [number, number, number];
      readonly drive?: IAutoMovieRigLooseCord.IGuide["drive"];
      readonly centerY?: number;
      readonly axis?: IAutoMovieRigLooseCord.IGuide["axis"];
      readonly interval?: { readonly start: number; readonly end: number };
      readonly start?: IProps["start"];
    }): IProps {
      const centerY: number = options.centerY ?? wheelCenterY;
      const spinDir: readonly [number, number, number] = options.spinDir ?? [1, 0, 0];
      const guide: IAutoMovieRigLooseCord.IGuide = {
        link: "wheel",
        center: { x: 0, y: 0, z: 0 },
        radius: guideRadius,
        axis: options.axis === undefined ? null : options.axis,
        side: { x: 0, y: 1, z: 0 },
        ...(options.drive === undefined ? {} : { drive: options.drive }),
      };
      const cord: IAutoMovieRigLooseCord = {
        type: "cord",
        id: "string",
        closed: false,
        radius: cordRadius,
        density: 0.002,
        stretch: 4_000,
        bend: 0,
        twist: 0,
        damping: 0.002,
        material: "gut",
        rest: Float64Array.from(unstrained.flat()),
        begin: Float64Array.from(wrapped.flat()),
        fixed: [{
          link: "root",
          points: Uint32Array.of(0, segments),
          at: Float64Array.of(0, 0, 0, spanLength, 0, 0),
        }],
        guides: [guide],
      };
      const rig: IAutoMovieResolvedRig = {
        rig: {
          type: "rig",
          id: "guided",
          links: [
            { id: "root", mass: null, solids: [] },
            { id: "wheel", mass: null, solids: [] },
          ],
          joints: [{
            id: "axle",
            parent: "root",
            child: "wheel",
            frame: { position: { x: wheelX, y: centerY, z: 0 }, rotation: still },
            motion: {
              type: "axes",
              axes: [{
                id: "spin",
                motion: "turn",
                direction: { x: spinDir[0], y: spinDir[1], z: spinDir[2] },
                range: null,
                rest: 0,
                stiffness: 0,
                damping: 0,
                friction: 0,
              }],
            },
          }],
          materials: [{ id: "gut" }],
          loose: [cord],
        },
        digest: "guided",
        links: [
          { id: "root", parent: -1, last: 1, joint: -1, first: -1, count: 0 },
          { id: "wheel", parent: 0, last: 1, joint: 0, first: 0, count: 1 },
        ],
        coordinates: [{
          of: "axle",
          axis: "spin",
          link: 1,
          motion: "turn",
          unit: "deg",
          least: -Infinity,
          most: Infinity,
          rest: 0,
          by: null,
        }],
        sites: [],
        shares: [],
        couplings: [],
        ends: [],
        carriers: [],
        symmetries: [],
        mass: null,
      };
      const wheelMove: AutoMoviePhysicsLooseSimulation.ILed["move"] = {
        place: curve("place", [wheelX, centerY, 0]),
        attitude: options.omega === 0 ? curve("attitude", [0, 0, 0, 1]) : spinAxis(spinDir, options.omega, 0.5, 30),
      };
      return {
        bodies: [{
          body: 0,
          loose: [0],
          shape: [],
          rig,
          pieces: {
            body: 0,
            interval: { start: 0, end: 1 },
            holder: -1,
            ...move([0, 0, 0]),
            coordinates: [curve("scalar", [0])],
            still: new Float64Array(0),
          },
        }],
        led: [{ body: 0, link: 1, solid: null, material: null, move: wheelMove }],
        holds: [],
        contacts: [],
        changes: [],
        laws: [],
        gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: options.interval ?? { start: 0, end: 0.25 },
        start: options.start ?? lay(wrapped),
        most: 1e12,
      };
    }

    function maxAbsZ(sim: ISimulated): number {
      let peak: number = 0;
      for (const block of sim.loose[0]!)
        for (let i: number = 2; i < block.places.length; i += 3)
          peak = Math.max(peak, Math.abs(block.places[i]!));
      return peak;
    }

    // Positive control 1: rotating round wheel (axis: null, spinning about +X) excites transverse string motion & carrier load.
    const pos = simulate(guidedCase({ omega: 4, drive: { friction: 0.6, sliding: 0.2 } }));
    assert.ok(pos.depth <= 1e-3, `contact depth stays well within tolerance: ${pos.depth}`);
    const peakPosZ: number = maxAbsZ(pos);
    assert.ok(peakPosZ > 2e-4, `rotating driven guide must excite transverse cord displacement, got ${peakPosZ}`);
    const midIndex: number = 4; // node at x = wheelX = 0.1 m
    let minVz: number = Infinity;
    let maxVz: number = -Infinity;
    for (const block of pos.loose[0]!) {
      const stride: number = 3 * block.points;
      const samples: number = block.speeds.length / stride;
      for (let s: number = 0; s < samples; ++s) {
        const vz: number = block.speeds[s * stride + 3 * midIndex + 2]!;
        if (vz < minVz) minVz = vz;
        if (vz > maxVz) maxVz = vz;
      }
    }
    assert.ok(maxVz > 0.05 && maxVz - minVz > 0.05, `expected dynamic stick-slip velocity excursion, got [${minVz}, ${maxVz}]`);
    const wheelLoad = pos.loads.find((load) => load.body === 0 && load.link === 1);
    assert.ok(wheelLoad !== undefined, "driven guide must report reaction load on its carrier link");
    const wheelTorqueX: number = wheelLoad!.moment.coefficients[0]!;
    assert.ok(wheelTorqueX < -1e-4, `carrier wheel must experience opposing braking torque about +X, got ${wheelTorqueX}`);

    // Positive control 2: reversing carrier rotation reverses the transverse cord motion symmetrically.
    const rev = simulate(guidedCase({ omega: -4, drive: { friction: 0.6, sliding: 0.2 } }));
    const posEnd = pos.end[0]!.places;
    const revEnd = rev.end[0]!.places;
    for (let k: number = 0; k <= segments; ++k) {
      near(revEnd[3 * k]!, posEnd[3 * k]!, 1e-9, `x parity at node ${k}`);
      near(revEnd[3 * k + 1]!, posEnd[3 * k + 1]!, 1e-9, `y parity at node ${k}`);
      near(revEnd[3 * k + 2]!, -posEnd[3 * k + 2]!, 1e-9, `antisymmetric z drive at node ${k}`);
    }

    // Positive control 3: continuation parity across a mid-interval split is bit-identical.
    const firstHalf = simulate(guidedCase({
      omega: 4,
      drive: { friction: 0.6, sliding: 0.2 },
      interval: { start: 0, end: 0.125 },
    }));
    const secondHalf = simulate(guidedCase({
      omega: 4,
      drive: { friction: 0.6, sliding: 0.2 },
      interval: { start: 0.125, end: 0.25 },
      start: firstHalf.end,
    }));
    assert.deepEqual(secondHalf.end, pos.end, "split continuation must match continuous simulation bit-for-bit");

    // Positive control 4: cylindrical sheave (axis: +Z) rotating about +Z drives the cord longitudinally in -X
    // matching exact Hooke's law displacement -mu_k * N / (EA/L1 + EA/L2) (~ -1.1e-5 m) and braking torque about +Z.
    const cylDriven = simulate(guidedCase({
      omega: 4,
      spinDir: [0, 0, 1],
      axis: { x: 0, y: 0, z: 1 },
      drive: { friction: 0.6, sliding: 0.2 },
      interval: { start: 0, end: 0.1 },
    }));
    const cylSmooth = simulate(guidedCase({
      omega: 4,
      spinDir: [0, 0, 1],
      axis: { x: 0, y: 0, z: 1 },
      interval: { start: 0, end: 0.1 },
    }));
    const shiftX: number = cylDriven.end[0]!.places[3 * midIndex]! - cylSmooth.end[0]!.places[3 * midIndex]!;
    assert.ok(shiftX < -8e-6 && shiftX > -2e-5, `cylindrical sheave longitudinal shift must match Hooke's law (~ -1.1e-5 m), got ${shiftX}`);
    assert.ok(maxAbsZ(cylDriven) < 1e-12, "planar cylindrical sheave drive stays in X-Y plane");
    const cylLoad = cylDriven.loads.find((load) => load.body === 0 && load.link === 1);
    assert.ok(cylLoad !== undefined && cylLoad.moment.coefficients[8]! < -1e-3, "cylindrical sheave receives opposing braking torque about +Z");

    // Positive control 5: start: "settled" settles onto the stationary round guide, then wakes and excites on rotation.
    const settledPos = simulate(guidedCase({
      omega: 4,
      drive: { friction: 0.6, sliding: 0.2 },
      start: "settled",
      interval: { start: 0, end: 0.1 },
    }));
    assert.ok(maxAbsZ(settledPos) > 2e-4, `settled guided cord must wake and excite when carrier rotates, got ${maxAbsZ(settledPos)}`);

    // Negative controls: stationary driven guide, rotating guide without drive, zero friction, and clear passage.
    const stationary = simulate(guidedCase({ omega: 0, drive: { friction: 0.6, sliding: 0.2 } }));
    assert.ok(maxAbsZ(stationary) < 1e-12, `stationary guide must not excite cord, got ${maxAbsZ(stationary)}`);

    const noDrive = simulate(guidedCase({ omega: 4 }));
    assert.ok(maxAbsZ(noDrive) < 1e-12, `rotating guide without drive must not excite cord, got ${maxAbsZ(noDrive)}`);

    const zeroFriction = simulate(guidedCase({ omega: 4, drive: { friction: 0 } }));
    assert.ok(maxAbsZ(zeroFriction) < 1e-12, `rotating guide with friction=0 must not excite cord, got ${maxAbsZ(zeroFriction)}`);

    const clearGuide = simulate(guidedCase({
      omega: 4,
      drive: { friction: 0.6, sliding: 0.2 },
      centerY: -0.15,
      start: "settled",
    }));
    assert.ok(maxAbsZ(clearGuide) < 1e-12, `clear guide must not touch or excite cord, got ${maxAbsZ(clearGuide)}`);
    assert.equal(clearGuide.loads.find((load) => load.body === 0 && load.link === 1), undefined);

    // Validation controls: malformed guide declarations emit structured findings without crashing.
    const badBase = guidedCase({ omega: 0, start: "settled" });
    function withGuide(guide: IAutoMovieRigLooseCord.IGuide): IProps {
      const rig0 = badBase.bodies[0]!.rig;
      const cord0 = rig0.rig.loose![0]! as IAutoMovieRigLooseCord;
      return {
        ...badBase,
        interval: { start: 0, end: 1 / 60 },
        bodies: [{
          ...badBase.bodies[0]!,
          rig: { ...rig0, rig: { ...rig0.rig, loose: [{ ...cord0, guides: [guide] }] } },
        }],
      };
    }
    told(withGuide({ link: "missing", center: zero, radius: guideRadius, axis: { x: 0, y: 0, z: 1 }, side: null }), { errors: ["reference"] }, "unknown guide link");
    told(withGuide({ link: "wheel", center: zero, radius: cordRadius, axis: { x: 0, y: 0, z: 1 }, side: null }), { errors: ["range"] }, "guide radius not exceeding cord contact radius");
    told(withGuide({ link: "wheel", center: zero, radius: guideRadius, axis: zero, side: null }), { errors: ["range"] }, "zero guide axis");
    told(withGuide({ link: "wheel", center: zero, radius: guideRadius, axis: { x: 0, y: 0, z: 1 }, side: null, drive: { friction: -0.1 } }), { errors: ["range"] }, "negative drive friction");
    told(withGuide({ link: "wheel", center: zero, radius: guideRadius, axis: { x: 0, y: 0, z: 1 }, side: null, drive: { friction: 0.3, sliding: 0.5 } }), { errors: ["conflict"] }, "sliding friction exceeding static friction");
  });

  test("a free rigid round-guide carrier experiences equal-and-opposite friction braking torque", (): void => {
    const segments: number = 12;
    const spanLength: number = 0.4;
    const wheelX: number = 0.2;
    const wheelCenterY: number = -0.075;
    const wheelSurfaceR: number = 0.08;
    const cordRadius: number = 0.0005;
    const guideRadius: number = wheelSurfaceR + cordRadius;
    const apexY: number = wheelCenterY + guideRadius;
    const wrapped: [number, number, number][] = Array.from({ length: segments + 1 }, (_, k) => {
      const x: number = (spanLength * k) / segments;
      const dx: number = x - wheelX;
      const linearY: number = x <= wheelX
        ? (apexY * x) / wheelX
        : (apexY * (spanLength - x)) / (spanLength - wheelX);
      const circleY: number = Math.abs(dx) < guideRadius
        ? wheelCenterY + Math.sqrt(guideRadius * guideRadius - dx * dx)
        : -Infinity;
      return [x, Math.max(linearY, circleY), 0];
    });
    const unstrained: [number, number, number][] = wrapped.map(([x, y, z]) => [0.99 * x, 0.99 * y, 0.99 * z]);

    function runFreeWheel(drive?: IAutoMovieRigLooseCord.IGuide["drive"]): ISimulated {
      const cord: IAutoMovieRigLooseCord = {
        type: "cord",
        id: "string",
        closed: false,
        radius: cordRadius,
        density: 0.002,
        stretch: 4_000,
        bend: 0,
        twist: 0,
        damping: 0.002,
        material: "gut",
        rest: Float64Array.from(unstrained.flat()),
        begin: Float64Array.from(wrapped.flat()),
        fixed: [{
          link: "root",
          points: Uint32Array.of(0, segments),
          at: Float64Array.of(0, 0, 0, spanLength, 0, 0),
        }],
        guides: [{
          link: "wheel",
          center: zero,
          radius: guideRadius,
          axis: null,
          side: { x: 0, y: 1, z: 0 },
          ...(drive === undefined ? {} : { drive }),
        }],
      };
      const rig: IAutoMovieResolvedRig = {
        rig: {
          type: "rig",
          id: "free-wheel",
          links: [
            { id: "root", mass: null, solids: [] },
            {
              id: "wheel",
              mass: {
                mass: 0.2,
                centre: zero,
                moments: { x: 6.4e-4, y: 3.2e-4, z: 3.2e-4 },
                products: zero,
              },
              solids: [],
            },
          ],
          joints: [{
            id: "axle",
            parent: "root",
            child: "wheel",
            frame: { position: { x: wheelX, y: wheelCenterY, z: 0 }, rotation: still },
            motion: {
              type: "axes",
              axes: [{
                id: "spin",
                motion: "turn",
                direction: { x: 1, y: 0, z: 0 },
                range: null,
                rest: 0,
                stiffness: 0,
                damping: 0,
                friction: 0,
              }],
            },
          }],
          materials: [{ id: "gut" }],
          loose: [
            cord,
            { type: "joints", id: "axle-loose", joints: ["axle"] },
          ],
        },
        digest: "free-wheel",
        links: [
          { id: "root", parent: -1, last: 1, joint: -1, first: -1, count: 0 },
          { id: "wheel", parent: 0, last: 1, joint: 0, first: 0, count: 1 },
        ],
        coordinates: [{
          of: "axle",
          axis: "spin",
          link: 1,
          motion: "turn",
          unit: "deg",
          least: -Infinity,
          most: Infinity,
          rest: 0,
          by: null,
        }],
        sites: [],
        shares: [],
        couplings: [],
        ends: [],
        carriers: [],
        symmetries: [],
        mass: null,
      };
      return simulate({
        bodies: [{
          body: 0,
          loose: [0, 1],
          shape: [],
          rig,
          pieces: {
            body: 0,
            interval: { start: 0, end: 1 },
            holder: -1,
            ...move([0, 0, 0]),
            coordinates: [null],
            still: Float64Array.of(0),
          },
        }],
        gravity: zero,
        interval: { start: 0, end: 0.1 },
        start: [
          {
            part: { body: 0, link: null, loose: 0 },
            places: Float64Array.from(wrapped.flat()),
            speeds: new Float64Array(3 * wrapped.length),
            rest: null,
            memory: new Float64Array(0),
          },
          {
            part: { body: 0, link: null, loose: 1 },
            places: Float64Array.of(wheelX, wheelCenterY, 0, 0, 0, 0, 1),
            // 360 deg/s spin about +X on the free hinged wheel.
            speeds: Float64Array.of(0, 0, 0, 360, 0, 0),
            rest: null,
            memory: new Float64Array(0),
          },
        ],
      });
    }

    const braked = runFreeWheel({ friction: 0.6, sliding: 0.3 });
    const smooth = runFreeWheel();
    const wxBraked: number = braked.end[1]!.speeds[3]!;
    const wxSmooth: number = smooth.end[1]!.speeds[3]!;
    near(wxSmooth, 360, 1e-3, "frictionless guide conserves free wheel angular speed");
    assert.ok(wxBraked < 350, `driven guide must apply braking torque slowing the free wheel, got ${wxBraked} deg/s`);
  });
});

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
      rig: { type: "rig", id: "one", location: { file: "cord.ts", line: 1, column: 1 }, links: [{ id: "root", mass: null, solids: [] }], materials: [{ id: "hemp" }], loose: [cord] },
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
      led: [], holds: [], contacts: [], changes: [], outside: props.bodies.map(() => null), laws: [], gravity: { x: 0, y: -G, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.25 }, start: "settled", most: 1e12, ...props,
    });
  }
  function simulate(props: Pick<IProps, "bodies"> & Partial<IProps>): ISimulated {
    const read = ask(props);
    assert.ok(read.success, read.success ? "" : read.errors[0].reason);
    return read.value;
  }
  function refuse(props: Pick<IProps, "bodies"> & Partial<IProps>): AutoMovieStagingFindingKind {
    const read = ask(props);
    assert.ok(!read.success);
    return read.errors[0].kind;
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

  test("a cord that gives grows by its weight", (): void => {
    const [length, stretch]: [number, number] = [2, 50];
    const found = last(simulate({ bodies: [body(row(20, length), [0], { stretch })] }));
    near(-found[found.length - 2], length + (0.1 * G * length * length) / 2 / stretch, 0.001, "length");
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
    assert.ok(slip(0.4) < 0.005, "exp(0.4 pi) = 3.5 holds");
    assert.ok(slip(0.1) > 0.05, "exp(0.1 pi) = 1.4 does not");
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

  test("a cord at rest loads what bears it with its weight, and nothing moves on", (): void => {
    const points = row(10, 0.4, [0, 0.05, 0]);
    const found = simulate({ bodies: [body(points, [])], led: [plate(material)], contacts: [rubs(0.5)], start: lay(points), interval: { start: 0, end: 2 } });
    const load = found.loads.find((one) => one.body === 1);
    assert.ok(load);
    near(load.force.coefficients[load.force.coefficients.length - 8], -0.1 * 0.4 * G, 1e-4, "weight");
    const [blocks] = found.loose;
    const { places, speeds, points: count, depth } = blocks[blocks.length - 1];
    assert.deepEqual([...places.slice(-3 * count)], [...places.slice(-6 * count, -3 * count)]);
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
    const [density, viscosity]: [number, number] = [1.2, 1.8e-5];
    const { end } = simulate({
      bodies: [body(points, [], { density: 0.002 })], start: lay(points), interval: { start: 0, end: 3 },
      laws: [{ type: "fluid", statement: 1, during: always, size: null, on: [0], bounded: false, density, viscosity, flow: zero, surface: { type: "moves", move: move([0, 0, 0]) } }],
    });
    // 1.18 + 1.96 / sqrt(Re) - 0.0004 Re / (1 + 3.64e-7 Re^2), after Sucker and Brauer.
    let [low, high]: [number, number] = [0, 100];
    const weight: number = (0.002 - density * Math.PI * 0.004 * 0.004) * G;
    for (let turn: number = 0; turn < 100; ++turn) {
      const speed: number = (low + high) / 2;
      const reynolds: number = (density * speed * 0.008) / viscosity;
      const share: number = 1.18 + 1.96 / Math.sqrt(reynolds) - (0.0004 * reynolds) / (1 + 3.64e-7 * reynolds * reynolds);
      if (0.5 * density * share * 0.008 * speed * speed < weight) low = speed;
      else high = speed;
    }
    near(-end[0].speeds[1], low, 0.01 * low, "speed");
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

  test("what cannot be solved is refused by its cause", (): void => {
    const hung = body(row(10, 1), [0]);
    const hold: AutoMoviePhysicsLooseSimulation.IHold = {
      statement: 3, during: always, turns: false, breaks: null, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
      a: { type: "points", body: 0, part: 0, points: Uint32Array.of(10), weights: Float64Array.of(1) },
      b: { type: "link", body: 1, link: 0, at: { position: { x: 1.1, y: 0, z: 0 }, rotation: still } },
    };
    const far = { ...plate(material), move: move([0, 0, 0]), solid: { ...plate(material).solid, transform: { position: { x: 0, y: -40, z: 0 }, rotation: still } } } as AutoMoviePhysicsLooseSimulation.ILed;
    assert.equal(refuse({ bodies: [hung], led: [far], holds: [hold] }), "conflict");
    assert.equal(refuse({ bodies: [hung], holds: [{ ...hold, b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } } }] }), "missing");
    const low = row(4, 0.2, [0, 0.01, 0]);
    assert.equal(refuse({ bodies: [body(low, [])], led: [plate(null)], start: lay(low) }), "missing");
    const inside = row(4, 0.2, [0, -0.1, 0]);
    assert.equal(refuse({ bodies: [body(inside, [])], led: [plate(material)], contacts: [rubs(0.5)], start: lay(inside) }), "conflict");
    assert.equal(refuse({ bodies: [body(low, [], { damping: 1 })], start: lay(low) }), "range");
    assert.equal(refuse({ bodies: [body(low, [])], start: lay(low), most: 10 }), "undecided");
    assert.equal(refuse({ bodies: [body(low, [])] }), "undecided");
  });
});

import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieResolvedRig,
  IAutoMovieRigAxis,
  IAutoMovieRigBreaking,
  IAutoMovieRigCouplingLoop,
  IAutoMovieRigLink,
  IAutoMovieRigMaterial,
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../internal/findings/createFindingReport";
import type { ILooseKnown } from "../internal/loose-simulation/ILooseKnown";
import { boundLooseResponse } from "../internal/loose-simulation/boundLooseResponse";
import { createState } from "../internal/loose-simulation/createState";
import { followGaps } from "../internal/loose-simulation/followGaps";
import { followMeets } from "../internal/loose-simulation/followMeets";
import { layLengths } from "../internal/loose-simulation/layLengths";
import { layStart } from "../internal/loose-simulation/layStart";
import { listMeets } from "../internal/loose-simulation/listMeets";
import { packMemory } from "../internal/loose-simulation/packMemory";
import { prepareContactFrames } from "../internal/loose-simulation/prepareContactFrames";
import { prepareLoose } from "../internal/loose-simulation/prepareLoose";
import { prepareSpan } from "../internal/loose-simulation/prepareSpan";
import { readMeetGaps } from "../internal/loose-simulation/readMeetGaps";
import { rideFrame } from "../internal/loose-simulation/rideFrame";
import { stepFrame } from "../internal/loose-simulation/stepFrame";
import { storeRigids } from "../internal/loose-simulation/storeRigids";
import { tellContactFit } from "../internal/loose-simulation/tellContactFit";
import { turnMarks } from "../internal/loose-simulation/turnMarks";
import { unpackMemory } from "../internal/loose-simulation/unpackMemory";
import type { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";
import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type IBody = AutoMoviePhysicsLooseSimulation.IBody;
type ISimulated = AutoMoviePhysicsLooseSimulation.ISimulated;
type IState = AutoMoviePhysicsLooseSimulation.IState;

describe("Bodies that fall, lie, tip, strike and hang on loose joints", (): void => {
  const G: number = 9.81;
  const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };
  const always = { start: -1, end: 100 };
  const wood: IAutoMovieRigMaterial = { id: "wood", friction: 0.5, restitution: 0 };
  function curve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[] = []): IAutoMovieStagedCurve {
    return { kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 100), coefficients: Float64Array.from(values.flatMap((value, k) => [value, rates[k] ?? 0, 0, 0])) };
  }
  function about(angle: number): readonly [number, number, number, number] {
    return [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];
  }
  function move(place: readonly number[], angle: number = 0): AutoMoviePhysicsLooseSimulation.ILed["move"] {
    return { place: curve("place", place), attitude: curve("attitude", about(angle)) };
  }
  function box(id: string, half: readonly [number, number, number]): IAutoMovieRigSolid {
    return { kind: "box", id, material: "wood", halfExtents: { x: half[0], y: half[1], z: half[2] }, transform: { position: zero, rotation: still } };
  }
  /** Moments of a box about its middle. */
  function momentsOf(mass: number, [x, y, z]: readonly [number, number, number]): readonly [number, number, number] {
    return [(mass * (y * y + z * z)) / 3, (mass * (x * x + z * z)) / 3, (mass * (x * x + y * y)) / 3];
  }
  function resolve(links: readonly IAutoMovieRigLink[], more: Partial<IAutoMovieResolvedRig> = {}, declared: Partial<IAutoMovieResolvedRig["rig"]> = {}): IAutoMovieResolvedRig {
    return {
      rig: { type: "rig", id: "one", links, materials: [wood], ...declared }, digest: "one",
      links: links.map(({ id }, k) => ({ id, parent: k - 1, last: links.length - 1, joint: k - 1, first: k === 0 ? -1 : k - 1, count: k === 0 ? 0 : 1 })),
      coordinates: [], sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null, ...more,
    };
  }
  /** A body whose root is free. */
  function free(body: number, mass: number, moments: readonly [number, number, number], solids: readonly IAutoMovieRigSolid[]): IBody {
    return {
      body, loose: [], pieces: null, shape: [{ second: 0, centre: zero, inertia: Float64Array.of(...moments, 0, 0, 0), inner: zero }],
      rig: resolve([{ id: "root", solids, mass: { mass, centre: zero, moments: { x: moments[0], y: moments[1], z: moments[2] }, products: zero } }]),
    };
  }
  function crate(body: number, mass: number, half: readonly [number, number, number]): IBody {
    return free(body, mass, momentsOf(mass, half), [box("crate", half)]);
  }
  function at(body: number, place: readonly number[], angle: number = 0, speeds: readonly number[] = [0, 0, 0, 0, 0, 0]): IState {
    return { part: { body, link: null, loose: null }, places: Float64Array.of(...place, ...about(angle)), speeds: Float64Array.from(speeds), rest: null, memory: new Float64Array(0) };
  }
  /** Links in a row on loose hinges about z. Each reaches `length` down from its joint and has its mass in the middle. */
  function chain(count: number, length: number, mass: number, axis: Partial<IAutoMovieRigAxis> = {}): IBody {
    const inertia: number = (mass * length * length) / 12;
    const own: IAutoMovieRigAxis = { id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0, stiffness: 0, damping: 0, friction: 0, ...axis };
    const names: readonly string[] = Array.from({ length: count + 1 }, (_, k) => (k === 0 ? "root" : `link${k}`));
    return {
      body: 0, loose: [0], shape: [],
      pieces: { body: 0, interval: { start: 0, end: 100 }, holder: -1, ...move([0, 0, 0]), coordinates: names.slice(1).map(() => null), still: new Float64Array(count) },
      rig: resolve(
        names.map((id, k): IAutoMovieRigLink => ({ id, solids: [], mass: k === 0 ? null : { mass, centre: { x: 0, y: -length / 2, z: 0 }, moments: { x: inertia, y: 0.001 * inertia, z: inertia }, products: zero } })),
        {
          coordinates: names.slice(1).map((_, k) => ({
            of: `hinge${k}`, axis: "swing", link: k + 1, motion: "turn", unit: "deg", least: own.range?.least ?? -Infinity, most: own.range?.most ?? Infinity, rest: own.rest, by: null,
          })),
        },
        {
          joints: names.slice(1).map((child, k) => ({
            id: `hinge${k}`, parent: names[k], child, frame: { position: { x: 0, y: k === 0 ? 0 : -length, z: 0 }, rotation: still }, motion: { type: "axes", axes: [own] },
          })),
          loose: [{ type: "joints", id: "hangs", joints: names.slice(1).map((_, k) => `hinge${k}`) }],
        },
      ),
    };
  }
  /** The first link of a chain turned by an angle, and the others hanging on straight. */
  function swung(count: number, length: number, angle: number): IState {
    const places: number[] = Array.from({ length: count }, (_, k) => [k * length * Math.sin(angle), -k * length * Math.cos(angle), 0, ...about(angle)]).flat();
    return { part: { body: 0, link: null, loose: 0 }, places: Float64Array.from(places), speeds: new Float64Array(6 * count), rest: null, memory: new Float64Array(0) };
  }
  function plate(tilt: number = 0, material: IAutoMovieRigMaterial | null = { ...wood, id: "stone" }): AutoMoviePhysicsLooseSimulation.ILed {
    return {
      body: 9, link: 0, material, move: move([0, 0, 0], tilt),
      solid: { kind: "box", id: "plate", material: "stone", halfExtents: { x: 5, y: 0.5, z: 2 }, transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: still } },
    };
  }
  function answers(friction: number, restitution: number = 0): AutoMoviePhysicsLooseSimulation.IContact {
    return {
      statement: 7, during: always, resists: null, breaks: null, response: { friction, restitution, stated: true, compliance: null },
      a: [{ body: 0, link: null, loose: null }], b: [{ body: 9, link: null, loose: null }],
    };
  }
  function ask(props: Pick<IProps, "bodies"> & Partial<IProps>, work?: IAutoMovieWorkObserver): ReturnType<typeof AutoMoviePhysicsLooseSimulation.simulate> {
    return AutoMoviePhysicsLooseSimulation.simulate({
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: { x: 0, y: -G, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.5 }, start: "settled", most: 1e12, ...props,
    }, work);
  }
  function simulate(props: Pick<IProps, "bodies"> & Partial<IProps>): ISimulated {
    const read = ask(props);
    assert.ok(read.success, read.success ? "" : read.errors[0].reason);
    return read.value;
  }
  /** What is played although something is wrong with it, which has to be of these kinds alone. */
  function told(props: Pick<IProps, "bodies"> & Partial<IProps>, kinds: readonly AutoMovieStagingFindingKind[], what: string = kinds.join()): ISimulated {
    const read = ask(props);
    const all = [...(read.success ? [] : read.errors), ...(read.warnings ?? [])];
    assert.deepEqual([...new Set(all.map(({ kind }) => kind))].sort(), [...kinds].sort(), `${what}: ${all.map(({ reason }) => reason).join(" ")}`);
    assert.equal(read.success, kinds.every((kind) => kind === "missing"), what);
    return read.value;
  }
  /** Place and attitude at the end, seven numbers for each link of a part. */
  function last({ end }: ISimulated, part: number = 0): readonly number[] {
    return [...end[part].places];
  }
  /** Turn about z of an attitude, radians. */
  function turnOf(places: readonly number[], link: number = 0): number {
    return 2 * Math.atan2(places[7 * link + 5], places[7 * link + 6]);
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }
  /** Arithmetic and geometric mean, which gives the period of a pendulum of any amplitude. */
  function mean(angle: number): number {
    let [a, b]: [number, number] = [1, Math.cos(angle / 2)];
    while (Math.abs(a - b) > 1e-14) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
    return a;
  }

  test("a body in the air follows its parabola and is stored within the tolerance", (): void => {
    const found = simulate({ bodies: [crate(0, 2, [0.1, 0.1, 0.1])], start: [at(0, [0, 5, 0], 0, [1, 2, 0, 0, 0, 0])] });
    near(last(found)[0], 0.5, 1e-3, "way");
    near(last(found)[1], 5 + 2 * 0.5 - (G * 0.25) / 2, 1e-3, "height");
    const { place, attitude } = found.pieces[0];
    assert.ok(place && attitude);
    const final: number = place.coefficients.length - 12;
    const length: number = place.times[place.times.length - 1] - place.times[place.times.length - 2];
    const [k0, k1, k2, k3] = place.coefficients.subarray(final + 4, final + 8);
    near(k0 + length * (k1 + length * (k2 + length * k3)), last(found)[1], 1e-9, "stored height at the end");
    assert.deepEqual([place.times[0], place.times[place.times.length - 1]], [0, 0.5]);
  });

  test("a body turns in space as the equations of Euler tell", (): void => {
    const moments: readonly [number, number, number] = [0.01, 0.02, 0.03];
    const speed: readonly number[] = [0.2, 5, 0.1];
    const degrees: number = 180 / Math.PI;
    const { end } = simulate({ bodies: [free(0, 1, moments, [])], gravity: zero, interval: { start: 0, end: 1 }, start: [at(0, [0, 0, 0], 0, [0, 0, 0, ...speed.map((one) => one * degrees)])] });
    // The body in its own axes, by a method of fourth order with steps that are far shorter.
    function rate([a, b, c, x, y, z, w]: readonly number[]): readonly number[] {
      return [
        ((moments[1] - moments[2]) * b * c) / moments[0], ((moments[2] - moments[0]) * c * a) / moments[1], ((moments[0] - moments[1]) * a * b) / moments[2],
        (w * a + y * c - z * b) / 2, (w * b + z * a - x * c) / 2, (w * c + x * b - y * a) / 2, -(x * a + y * b + z * c) / 2,
      ];
    }
    const state: readonly number[] = follow(rate, [...speed, 0, 0, 0, 1], 1);
    const found: readonly number[] = [...end[0].places.subarray(3, 7)];
    const same: number = Math.abs(found.reduce((sum, value, k) => sum + value * state[3 + k], 0));
    near(2 * Math.acos(Math.min(1, same)) * degrees, 0, 0.3, "degrees between both attitudes");
  });

  test("a box on a slope stands below the angle of friction and slides above it", (): void => {
    for (const degrees of [25, 30]) {
      const tilt: number = (degrees * Math.PI) / 180;
      const start: readonly number[] = [-0.05 * Math.sin(tilt), 0.05 * Math.cos(tilt), 0];
      const found = last(simulate({ bodies: [crate(0, 1, [0.1, 0.05, 0.1])], led: [plate(tilt)], contacts: [answers(0.5)], start: [at(0, start, tilt)] }));
      const slid: number = -(found[0] - start[0]) * Math.cos(tilt) - (found[1] - start[1]) * Math.sin(tilt);
      near(slid, Math.max(0, (G * (Math.sin(tilt) - 0.5 * Math.cos(tilt)) * 0.25) / 2), 0.001, `way at ${degrees} degrees`);
      near(turnOf(found), tilt, 0.003, "it stays flat");
    }
  });

  test("a box that slides has the friction in motion until it stands, and that at rest from then on", (): void => {
    const [friction, sliding] = [0.5, 0.3];
    const stated = answers(friction);
    const contacts = [{ ...stated, response: { friction, sliding, restitution: 0, stated: true, compliance: null } }];
    /** Way down a slope after half a second, from a speed down it. */
    function slide(degrees: number, speed: number, change: Partial<IProps> = {}): number {
      const tilt: number = (degrees * Math.PI) / 180;
      const start: readonly number[] = [-0.05 * Math.sin(tilt), 0.05 * Math.cos(tilt), 0];
      const begin = [at(0, start, tilt, [-speed * Math.cos(tilt), -speed * Math.sin(tilt), 0, 0, 0, 0])];
      const found = last(simulate({ bodies: [crate(0, 1, [0.1, 0.05, 0.1])], led: [plate(tilt)], contacts, start: begin, ...change }));
      return -(found[0] - start[0]) * Math.cos(tilt) - (found[1] - start[1]) * Math.sin(tilt);
    }
    const [sine, cosine]: [number, number] = [Math.sin((25 * Math.PI) / 180), Math.cos((25 * Math.PI) / 180)];
    // Between both numbers a slope holds what stands on it and carries on what slides.
    near(slide(25, 0), 0, 0.001, "what stands");
    near(slide(25, 1), 0.5 + (G * (sine - sliding * cosine) * 0.25) / 2, 0.002, "what slides down");
    // What slides up stands where its speed is gone, and does not come down again.
    near(slide(25, -1), -1 / (2 * G * (sine + sliding * cosine)), 0.002, "what slides up");
    near(slide(0, 1), 1 / (2 * G * sliding), 0.002, "what slides on level ground");
    // The materials tell both numbers as well as a statement does.
    const matter: IAutoMovieRigMaterial = { ...wood, id: "stone", pairs: [{ with: "wood", friction, sliding }] };
    near(slide(0, 1, { contacts: [], led: [plate(0, matter)] }), slide(0, 1), 1e-9, "by the row of the pair");
  });

  test("a sliding body goes on with the same friction in a second request", (): void => {
    const contacts = [{ ...answers(0.5), response: { friction: 0.5, sliding: 0.3, restitution: 0, stated: true, compliance: null } }];
    const props = { bodies: [crate(0, 1, [0.1, 0.05, 0.1])], led: [plate()], contacts, start: [at(0, [0, 0.05, 0], 0, [1, 0, 0, 0, 0, 0])] };
    const whole = simulate({ ...props, interval: { start: 0, end: 0.5 } });
    const first = simulate({ ...props, interval: { start: 0, end: 0.25 } });
    assert.deepEqual(simulate({ ...props, start: first.end, interval: { start: 0.25, end: 0.5 } }).end, whole.end);
  });

  test("a friction in motion above that at rest is told, and that at rest counts", (): void => {
    const props = { bodies: [crate(0, 1, [0.1, 0.05, 0.1])], led: [plate()], start: [at(0, [0, 0.05, 0], 0, [1, 0, 0, 0, 0, 0])] };
    const strange = { ...answers(0.3), response: { friction: 0.3, sliding: 0.5, restitution: 0, stated: true, compliance: null } };
    assert.deepEqual(last(told({ ...props, contacts: [strange] }, ["conflict"])), last(simulate({ ...props, contacts: [answers(0.3)] })));
    const ordinary = last(simulate({ ...props, contacts: [answers(0.3)] }));
    for (const sliding of [0.3, 0.3 + 2 ** -54, 0.3]) {
      const input = { ...props, contacts: [{ ...strange, response: { ...strange.response, sliding } }] };
      const result = ask(input);
      assert.deepEqual([...(result.success ? [] : result.errors), ...(result.warnings ?? [])].map(({ kind }) => kind),
        sliding === 0.3 ? [] : ["conflict"]);
      assert.equal(result.success, sliding === 0.3);
      assert.deepEqual(last(result.value), ordinary);
    }
  });

  test.each([10, 20])("the first reactions on a box at %s degrees account for its momentum", (degrees) => {
    const tilt = degrees * Math.PI / 180;
    const start = [-0.2 * Math.sin(tilt), 0.2 * Math.cos(tilt), 0];
    const { frame } = jointFrame([crate(0, 1, [0.05, 0.2, 0.05])], [at(0, start, tilt)], false, 0, {
      led: [plate(tilt)], contacts: [answers(1)], gravity: { ...zero, y: -G },
    });
    // A stationary start has no incoming momentum. Use the recorded
    // reaction at each stage in the discrete impulse equation for 1 kg.
    let last = [0, 0, 0], prior = last;
    for (const { hits, balance, state, second, left, strikes } of frame.steps) {
      assert.ok(balance);
      assert.equal(strikes.length, 0);
      const load = hits.reduce((sum, { force }) => sum.map((x, k) => x + force[k]), [0, -G, 0]);
      const speed = Array.from(state.rigids.subarray(7, 10));
      const miss = Math.hypot(...speed.map((v, k) =>
        v - last[k] - balance.far * (prior[k] - last[k]) - balance.rate * load[k]));
      // A single unaccounted velocity change must not move the centre
      // by over the requested millimetre over the remaining half second.
      assert.ok(miss * (0.5 - second) <= 0.001,
        `at ${second} s the residual is ${miss} m/s for ${hits.length} contacts, net force ${load} N, speed ${speed} m/s and correction ${left} m`);
      prior = last;
      last = speed;
    }
  });

  test("a high box tips when its weight falls beside its foot", (): void => {
    for (const [degrees, tips] of [[10, false], [20, true]] as const) {
      const tilt: number = (degrees * Math.PI) / 180;
      const start: readonly number[] = [-0.2 * Math.sin(tilt), 0.2 * Math.cos(tilt), 0];
      const turned: number = turnOf(last(simulate({ bodies: [crate(0, 1, [0.05, 0.2, 0.05])], led: [plate(tilt)], contacts: [answers(1)], start: [at(0, start, tilt)] }))) - tilt;
      // Half as wide as high by a quarter: it tips from 14 degrees on.
      if (tips) assert.ok(turned > 0.1, `tips by ${turned}`);
      else near(turned, 0, 0.003, "stands");
    }
  });

  test("three boxes on each other stand and bear each other", (): void => {
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const found = simulate({ bodies: [0, 1, 2].map((body) => crate(body, 1, half)), led: [plate()], start: [0, 1, 2].map((body) => at(body, [0, 0.1 + 0.2 * body, 0])), interval: { start: 0, end: 1 } });
    for (const body of [0, 1, 2]) {
      near(last(found, body)[1], 0.1 + 0.2 * body, 0.001, `height of box ${body}`);
      near(last(found, body)[0], 0, 0.001, `side of box ${body}`);
    }
    const load = found.loads.find(({ body }) => body === 9);
    assert.ok(load);
    near(load.force.coefficients[load.force.coefficients.length - 8], -3 * G, 0.01, "weight of three");
    assert.deepEqual(found.pushed.map(({ body }) => body), [9]);
    assert.ok(found.pushed[0].force >= 3 * G - 0.01, `the plate is pushed by ${found.pushed[0].force}`);
    assert.deepEqual(found.assumed.map(({ friction, sliding, restitution }) => [friction, sliding, restitution]), [[0.5, 0.5, 0], [0.5, 0.5, 0], [0.5, 0.5, 0]]);
  });

  test("a common turn of two spheres keeps the gap only when the centres follow it", () => {
    const ball: IAutoMovieRigSolid = { kind: "sphere", id: "ball", material: "wood", radius: 1, transform: { position: zero, rotation: still } };
    const prepared = prepareLoose(createFindingReport("common turn"), {
      bodies: [0, 1].map((body) => free(body, 1, [0.4, 0.4, 0.4], [ball])),
      led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 }, start: [], most: 1e9,
    });
    const state = createState(prepared, layStart(prepared, 0), 0, prepared.rest);
    const { meets } = prepareSpan(prepared, 0, 1, state);
    assert.equal(meets.length, 1);
    const before = Float64Array.of(-1.125, 0, 0, 0, 0, 0, 1, 1.125, 0, 0, 0, 0, 0, 1);
    const [found] = readMeetGaps(prepared, meets, before);
    assert.equal(found.gap, 0.25);
    const reader = prepared.clearance!;
    let calls = 0;
    const one = { ...prepared, clearance: { ...reader, readBatch(...args: Parameters<typeof reader.readBatch>) {
      calls += args[0].length;
      return reader.readBatch(...args);
    } } };
    for (const centre of [1.125, 0.875]) {
      // At 0.875 both old witnesses stay at their original world positions.
      const y = centre === 1.125 ? 3 : 0;
      const poses = Float64Array.of(centre, y, 0, 0, 0, 1, 0, -centre, y, 0, 0, 0, 1, 0);
      const fresh = readMeetGaps(prepared, meets, poses)[0];
      assert.equal(fresh.gap, 2 * centre - 2);
      const search = () => new Map([[found.meet, { found, poses: before, near: null }]]);
      assert.equal(followGaps(one, search(), meets, poses, 1)[0].gap, fresh.gap);
      assert.equal(followMeets(one, search(), meets, poses, [])[0].gap, fresh.gap);
      assert.equal(calls, centre === 1.125 ? 0 : 2);
    }
  });

  test("a plate can enter a crate and return inside one clock cut", () => {
    const cut = 1 / 4_294_967_296;
    const base = curve("place", [0, 0, 0]);
    const place = {
      ...base, times: Float64Array.of(0, cut, 2 * cut, 1),
      coefficients: Float64Array.of(...base.coefficients, ...curve("place", [0, 1, 0]).coefficients, ...base.coefficients),
    };
    const request = {
      bodies: [crate(0, 1, [0.1, 0.1, 0.1])], contacts: [answers(0.5)],
      start: [at(0, [0, 1, 0])], interval: { start: 0, end: 1 / 60 }, gravity: zero,
    };
    assert.ok(ask({ ...request, led: [plate()] }).success);
    const result = ask({ ...request, led: [{ ...plate(), move: { place, attitude: curve("attitude", about(0)) } }] });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, reason }) => kind === "undecided" && reason.includes("may have crossed")));
  });

  test("a resting crate cannot follow an instantaneous rise at a repeated pass", () => {
    for (const rise of [0, 0.02]) {
      const place = {
        ...curve("place", [0, 0, 0]), times: Float64Array.of(0, 1 / 128),
        repeats: { count: 2, rise: Float64Array.of(0, rise, 0) },
      };
      const one = prepareLoose(createFindingReport("repeated lift"), {
        bodies: [crate(0, 1, [0.1, 0.1, 0.1])], contacts: [answers(0.5)],
        led: [{ ...plate(), move: { place, attitude: curve("attitude", about(0)) } }],
        holds: [], changes: [], laws: [], gravity: { ...zero, y: -G },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 1 / 64 }, start: [], most: 1e9,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      state.rigids.set([0, 0.1, 0, 0, 0, 0, 1]);
      const span = prepareSpan(one, 0, 1 / 64, state);
      const ride = rideFrame(one, span, state, 0, 1 / 64, { left: 1e9 });
      assert.equal(ride === null, rise !== 0);
    }
  });

  test("a ball in a lift that speeds up presses with its weight and with what speeds it up", (): void => {
    const ball: IAutoMovieRigSolid = { kind: "sphere", id: "ball", material: "wood", radius: 0.05, transform: { position: zero, rotation: still } };
    const [mass, inertia]: [number, number] = [0.3, 0.4 * 0.3 * 0.05 * 0.05];
    for (const rise of [2, -3]) {
      // The floor goes by a t² / 2.
      const place: IAutoMovieStagedCurve = { ...curve("place", [0, 0, 0]), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, rise / 2, 0, 0, 0, 0, 0) };
      const found = simulate({
        bodies: [free(0, mass, [inertia, inertia, inertia], [ball])], led: [{ ...plate(), move: { place, attitude: curve("attitude", about(0)) } }],
        contacts: [answers(0.5)], start: [at(0, [0, 0.05, 0])],
      });
      near(last(found)[1], 0.05 + (rise * 0.25) / 2, 0.001, "height of the ball");
      const { force } = found.loads.find(({ body }) => body === 9)!;
      near(force.coefficients[force.coefficients.length - 8], -mass * (G + rise), 0.01 * mass * G, "push on the floor");
    }
  });

  test("a body at rest on the wall of a turning drum presses outward without any weight", (): void => {
    const [radius, spin, half]: [number, number, number] = [10, 1, 0.1];
    // The attitude about z by its series, in pieces that are too short to tell it from the turn.
    const count: number = 40;
    const times: Float64Array = Float64Array.from({ length: count + 1 }, (_, k) => k / count);
    const rate: number = spin / 2;
    const attitude: IAutoMovieStagedCurve = {
      kind: "attitude", width: 4, times,
      coefficients: Float64Array.from([...times.subarray(0, count)].flatMap((second) => {
        const [sine, cosine]: [number, number] = [Math.sin(rate * second), Math.cos(rate * second)];
        return [
          0, 0, 0, 0, 0, 0, 0, 0,
          sine, rate * cosine, -(rate ** 2 * sine) / 2, -(rate * rate * rate * cosine) / 6,
          cosine, -rate * sine, -(rate ** 2 * cosine) / 2, (rate * rate * rate * sine) / 6,
        ];
      })),
    };
    const wall: IAutoMovieRigSolid = {
      kind: "box", id: "wall", material: "stone", halfExtents: { x: 1, y: 0.5, z: 1 }, transform: { position: { x: 0, y: -radius - half - 0.5, z: 0 }, rotation: still },
    };
    const found = simulate({
      bodies: [crate(0, 2, [half, half, half])], led: [{ ...plate(), solid: wall, move: { place: curve("place", [0, 0, 0]), attitude } }], contacts: [answers(0.5)],
      gravity: zero, start: [at(0, [0, -radius, 0], 0, [spin * radius, 0, 0, 0, 0, (spin * 180) / Math.PI])], interval: { start: 0, end: 1 },
    });
    const [x, y] = last(found);
    near(Math.hypot(x, y), radius, 0.001, "distance from the axis");
    const { force } = found.loads.find(({ body }) => body === 9)!;
    const [right, up]: readonly number[] = [12, 8].map((back) => force.coefficients[force.coefficients.length - back]);
    // Two kilograms at 10 m/s².
    near((right * x + up * y) / radius, 2 * spin ** 2 * radius, 0.2, "push outward");
    near((right * y - up * x) / radius, 0, 0.2, "push along the wall");
  });

  test("an ordinary support impact pins only the affected free root at its measured second", (): void => {
    const result = simulate({
      bodies: [crate(0, 1, [0.1, 0.1, 0.1]), crate(1, 1, [0.1, 0.1, 0.1])],
      led: [plate()],
      contacts: [answers(0.5)],
      start: [at(0, [0, 0.1, 0]), at(1, [1, 5, 0])],
      interval: { start: 0, end: 0.1 },
    });
    const hit = result.events.find(({ kind }) => kind === "impact");
    assert.ok(hit && hit.second > 0 && hit.second < 0.1);
    const [resting, falling] = result.pieces;
    assert.ok(resting.place && resting.attitude && falling.place);
    assert.ok(resting.place.times.includes(hit.second));
    assert.ok(resting.attitude.times.includes(hit.second));
    assert.deepEqual(falling.place.times, Float64Array.of(0, 0.1));
  });

  test("a ball rebounds by the share that is stated", (): void => {
    const ball: IAutoMovieRigSolid = { kind: "sphere", id: "ball", material: "wood", radius: 0.05, transform: { position: zero, rotation: still } };
    const inertia: number = 0.4 * 0.3 * 0.05 * 0.05;
    const [height, share]: [number, number] = [0.5, 0.6];
    const [down, speed]: [number, number] = [Math.sqrt((2 * height) / G), Math.sqrt(2 * G * height)];
    const found = simulate({
      bodies: [free(0, 0.3, [inertia, inertia, inertia], [ball])], led: [plate()], contacts: [answers(0.5, share)], start: [at(0, [0, 0.05 + height, 0])],
      interval: { start: 0, end: down + (share * speed) / G },
    });
    near(last(found)[1], 0.05 + share * share * height, 0.003, "top of the rebound");
    const [event] = found.events;
    assert.deepEqual([event.kind, event.statement], ["impact", 7]);
    near(event.second, down, 0.001, "second of the impact");
    near(event.impulse.y, -0.3 * (1 + share) * speed, 0.01, "what the plate receives");
    near(event.normal!.y, -1, 1e-9, "from the ball to the plate");
    near(event.speed!, speed, 0.01, "speed before the impact");
    // All of it stands in the loads too.
    const load = found.loads.find(({ body }) => body === 9)!;
    let sum: number = 0;
    for (let piece: number = 0; piece + 1 < load.force.times.length; ++piece) sum += load.force.coefficients[12 * piece + 4] * (load.force.times[piece + 1] - load.force.times[piece]);
    near(sum, event.impulse.y, 0.01, "momentum over time");
  });

  test("a box comes to rest on a surface of triangles", (): void => {
    const mesh: IAutoMovieRigSolid = {
      kind: "mesh", id: "floor", material: "stone", closed: false, transform: { position: zero, rotation: still },
      positions: Float64Array.of(-3, 0, -3, 3, 0, -3, 3, 0, 3, -3, 0, 3), indices: Uint32Array.of(0, 2, 1, 0, 3, 2),
    };
    const found = last(simulate({ bodies: [crate(0, 1, [0.1, 0.1, 0.1])], led: [{ ...plate(), solid: mesh }], start: [at(0, [0.03, 0.15, 0.07])], interval: { start: 0, end: 1 } }));
    near(found[1], 0.1, 0.001, "height");
    near(Math.abs(found[6]), 1, 1e-5, "it lies flat");
  });

  test("a box and a ball go into a layer as deep as its pressure takes up their weight", (): void => {
    // 100 pascals at one millimetre, evenly.
    const steep: number = 1e5;
    const soft: IAutoMovieRigMaterial = { ...wood, id: "stone", pressed: { area: 0.01, rows: [{ force: 1, depth: 0.001 }], greatest: 0.05 } };
    /** Lowest place of a body that is laid on the layer and let go. */
    function lowest(own: IBody, height: number): number {
      const { place } = simulate({
        bodies: [own], start: [at(0, [0, height, 0])], led: [plate(0, soft)], contacts: [answers(0.5, 1)], tolerance: { distance: 1e-4, angle: 0.1, time: 0.001 },
      }).pieces[0];
      assert.ok(place);
      const { times, coefficients } = place;
      let found: number = Infinity;
      for (let piece: number = 0; piece + 1 < times.length; ++piece)
        for (let k: number = 0; k <= 20; ++k) {
          const way: number = ((times[piece + 1] - times[piece]) * k) / 20;
          const [a, b, c, d] = coefficients.subarray(12 * piece + 4, 12 * piece + 8);
          found = Math.min(found, a + way * (b + way * (c + way * d)));
        }
      return found;
    }
    // Nothing takes the energy, so a box goes twice as deep as it would rest.
    near(0.1 - lowest(crate(0, 2, [0.1, 0.1, 0.1]), 0.1), (2 * 2 * G) / 0.04 / steep, 3e-4, "depth of the box");
    // A ball is stopped where the layer has taken up what its weight has given.
    const radius: number = 0.05;
    const inertia: number = 0.4 * 0.5 * radius * radius;
    let [low, high]: [number, number] = [0, radius];
    for (let turn: number = 0; turn < 60; ++turn) {
      const depth: number = (low + high) / 2;
      if (steep * Math.PI * depth * depth * (radius / 3 - depth / 12) < 0.5 * G) low = depth;
      else high = depth;
    }
    const ball: IBody = free(0, 0.5, [inertia, inertia, inertia], [{ kind: "sphere", id: "ball", material: "wood", radius, transform: { position: zero, rotation: still } }]);
    near(radius - lowest(ball, radius), low, 0.03 * low, "depth of the ball");
  });

  test("a body that sticks is caught at one second and shares its momentum", (): void => {
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const [mass, other, speed, gap]: [number, number, number, number] = [1, 3, 2, 0.05];
    const glue: AutoMoviePhysicsLooseSimulation.IContact = {
      statement: 7, during: always, resists: null, breaks: null, response: "sticks", a: [{ body: 0, link: null, loose: null }], b: [{ body: 1, link: null, loose: null }],
    };
    const { end, events: [event] } = simulate({
      bodies: [crate(0, mass, half), crate(1, other, half)], contacts: [glue], gravity: zero,
      start: [at(0, [0, 0, 0], 0, [speed, 0, 0, 0, 0, 0]), at(1, [0.2 + gap, 0, 0])], interval: { start: 0, end: 0.5 },
    });
    const both: number = (mass * speed) / (mass + other);
    near(event.impulse.x, other * both, 0.001, "what the second body receives");
    near(event.normal!.x, 1, 1e-9, "from the first body to the second");
    near(event.speed!, speed, 1e-6, "speed before it");
    for (const [index, begin] of [gap, 0.2 + gap].entries()) {
      near(end[index].speeds[0], both, 1e-4, `speed of body ${index}`);
      near(end[index].places[0], begin + both * (0.5 - gap / speed), 0.001, `place of body ${index}`);
      near(Math.abs(end[index].places[6]), 1, 1e-8, `attitude of body ${index}`);
    }
    // Beside the middle both turn about their common centre afterwards, and keep the moment of momentum.
    const aside: number = 0.1;
    const turned = simulate({
      bodies: [crate(0, mass, half), crate(1, other, half)], contacts: [glue], gravity: zero,
      start: [at(0, [0, aside, 0], 0, [speed, 0, 0, 0, 0, 0]), at(1, [0.2 + gap, 0, 0])], interval: { start: 0, end: 0.2 },
      // A step of length h tells the speed of a turn w to within (w h)^2 / 3 of it, so this asks for shorter ones.
      tolerance: { distance: 1e-4, angle: 0.1, time: 0.001 },
    }).end;
    const share: number = (mass * other) / (mass + other);
    const spin: number = (-share * speed * aside) / (momentsOf(mass, half)[2] + momentsOf(other, half)[2] + share * (0.2 * 0.2 + aside * aside));
    for (const { speeds } of turned) near(speeds[5], (spin * 180) / Math.PI, 0.05, "turning speed of both");
  });

  test("a box that sinks past its middle through an open surface still rises on the side from which it came", (): void => {
    // The weight of 4 kilograms goes 0.15 metres into the layer, and the box is 0.2 high.
    const [mass, sinks]: [number, number] = [4, 0.15];
    const triangles: IAutoMovieRigSolid = {
      kind: "mesh", id: "floor", material: "stone", closed: false, transform: { position: zero, rotation: still },
      positions: Float64Array.of(-3, 0, -3, 3, 0, -3, 3, 0, 3, -3, 0, 3), indices: Uint32Array.of(0, 2, 1, 0, 3, 2),
    };
    const deep: IAutoMovieRigMaterial = {
      ...wood, id: "stone", damping: 0.15, pressed: { area: 0.04, rows: [{ force: mass * G, depth: sinks }, { force: 2 * mass * G, depth: 2 * sinks }], greatest: 0.4 },
    };
    const props = { bodies: [crate(0, mass, [0.1, 0.1, 0.1])], led: [{ ...plate(0, deep), solid: triangles }], start: [at(0, [0.03, 0.1, 0.07])], tolerance: { distance: 0.001, angle: 0.5, time: 0.001 } };
    const whole = simulate({ ...props, interval: { start: 0, end: 2 } });
    near(last(whole)[1], 0.1 - sinks, 0.002, "height of its middle");
    // What goes on from there still knows the side.
    const half = simulate({ ...props, interval: { start: 0, end: 1 } });
    near(last(simulate({ ...props, start: half.end, interval: { start: 1, end: 2 } }))[1], 0.1 - sinks, 0.002, "height after a request that goes on");
  });

  test("a layer takes up a blow over its depth and gives back what its matter tells", (): void => {
    // A layer of 4000 newtons for each metre under the foot of a box of 2 kilograms.
    const [mass, stiffness, speed, height]: [number, number, number, number] = [2, 4_000, 2, 0.01];
    const layer: IAutoMovieRigMaterial = { ...wood, id: "stone", pressed: { area: 0.01, rows: [{ force: 1, depth: 0.001 }], greatest: 0.2 } };
    const props = { bodies: [crate(0, mass, [0.1, 0.1, 0.1])], gravity: zero, start: [at(0, [0, 0.1 + height, 0], 0, [0, -speed, 0, 0, 0, 0])], interval: { start: 0, end: 0.15 } };
    function leaves(led: AutoMoviePhysicsLooseSimulation.ILed, contacts: IProps["contacts"]): number {
      return simulate({ ...props, led: [led], contacts }).end[0].speeds[1];
    }
    for (const share of [1, 0.6, 0.2]) near(leaves(plate(0, layer), [answers(0.5, share)]), share * speed, 0.01 * speed, `speed after a stated share of ${share}`);
    // With a time of its own the matter is a spring beside a damper that never pulls.
    const late: number = 0.01;
    const omega: number = Math.sqrt(stiffness / mass);
    const ratio: number = (omega * late) / 2;
    const own: number = Math.exp((-2 * ratio * Math.acos(ratio)) / Math.sqrt(1 - ratio * ratio)) * speed;
    near(leaves(plate(0, { ...layer, damping: late, restitution: 0.9 }), []), own, 0.01 * speed, "speed after a layer that is damped");
    // Nobody tells what this one loses, so it moves like one that is known to give nothing back.
    const { restitution: _, ...unknown } = layer;
    assert.equal(told({ ...props, led: [plate(0, unknown)] }, ["missing"]).end[0].speeds[1], leaves(plate(0, layer), []));
  });

  test("a ball that spins on matter that gives way is braked by its patch, and on something firm it spins on", (): void => {
    const [mass, radius, friction, compliance, spin]: [number, number, number, number, number] = [5, 0.1, 0.5, 1e-5, 6];
    const inertia: number = 0.4 * mass * radius * radius;
    const ball: IBody = free(0, mass, [inertia, inertia, inertia], [{ kind: "sphere", id: "ball", material: "wood", radius, transform: { position: zero, rotation: still } }]);
    const start = [at(0, [0, radius, 0], 0, [0, 0, 0, 0, (spin * 180) / Math.PI, 0])];
    function spins(give: number | null, seconds: number): number {
      const contact: AutoMoviePhysicsLooseSimulation.IContact = { ...answers(friction), response: { friction, restitution: 0, stated: true, compliance: give } };
      return (simulate({ bodies: [ball], led: [plate()], contacts: [contact], start, interval: { start: 0, end: seconds } }).end[0].speeds[4] * Math.PI) / 180;
    }
    // The patch is a disk whose radius follows from the depth under the weight.
    const press: number = mass * G;
    const brake: number = ((2 / 3) * friction * press * Math.sqrt(2 * radius * press * compliance)) / inertia;
    near(spins(compliance, 0.5), spin - 0.5 * brake, 0.03 * 0.5 * brake, "speed after half a second");
    near(spins(compliance, 1), 0, 0.001, "speed after it has stopped");
    near(spins(null, 0.5), spin, 0.001, "speed on something firm");
  });

  test("a ball rolls down a slope, and stops on level ground by the length that its matter tells", (): void => {
    const [mass, radius, tilt, ahead]: [number, number, number, number] = [0.5, 0.05, 0.1, 0.01];
    const inertia: number = 0.4 * mass * radius * radius;
    const ball: IBody = free(0, mass, [inertia, inertia, inertia], [{ kind: "sphere", id: "ball", material: "wood", radius, transform: { position: zero, rotation: still } }]);
    const start: readonly number[] = [-radius * Math.sin(tilt), radius * Math.cos(tilt), 0];
    const down = last(simulate({ bodies: [ball], led: [plate(tilt)], contacts: [answers(0.5)], start: [at(0, start)] }));
    const way: number = -(down[0] - start[0]) * Math.cos(tilt) - (down[1] - start[1]) * Math.sin(tilt);
    near(way, ((G * Math.sin(tilt)) / 1.4) * 0.125, 0.002, "way down the slope");

    const rough: IAutoMovieRigMaterial = { ...wood, id: "stone", rolling: ahead };
    const props = { bodies: [ball], led: [plate(0, rough)], contacts: [answers(0.5)] };
    const slowed: number = (G * ahead) / radius / 1.4;
    const found = last(simulate({ ...props, start: [at(0, [0, radius, 0], 0, [1, 0, 0, 0, 0, (-180 / Math.PI) / radius])] }));
    near(found[0], 0.5 - (slowed * 0.25) / 2, 0.003, "way on level ground");
    // It begins to roll where the weight stands beside the length: at a slope of 0.2.
    for (const [slope, rolls] of [[0.15, false], [0.3, true]] as const) {
      const from: readonly number[] = [-radius * Math.sin(slope), radius * Math.cos(slope), 0];
      const end = last(simulate({ ...props, led: [plate(slope, rough)], start: [at(0, from)] }));
      const gone: number = -(end[0] - from[0]) * Math.cos(slope) - (end[1] - from[1]) * Math.sin(slope);
      if (rolls) near(gone, ((G * (Math.sin(slope) - (ahead / radius) * Math.cos(slope))) / 1.4) * 0.125, 0.003, "way down a slope that is steep enough");
      else near(gone, 0, 0.001, "it stands");
    }
  });

  test("a block with its mass aside stands tilted in a layer as its moment tells", (): void => {
    const [steep, mass, high]: [number, number, number] = [2e5, 40, 0.05];
    const [long, wide]: [number, number] = [0.5, 0.3];
    const soft: IAutoMovieRigMaterial = { ...wood, id: "stone", pressed: { area: 1, rows: [{ force: steep * 0.01, depth: 0.01 }], greatest: 0.1 } };
    const triangles: IAutoMovieRigSolid = {
      kind: "mesh", id: "floor", material: "stone", closed: false, transform: { position: zero, rotation: still },
      positions: Float64Array.of(-3, 0, -3, 3, 0, -3, 3, 0, 3, -3, 0, 3), indices: Uint32Array.of(0, 2, 1, 0, 3, 2),
    };
    /** Length of the foot that lies in the layer once the other end has left it. */
    function reach(tilt: number): number {
      return Math.sqrt((2 * mass * G) / (steep * wide * Math.sin(tilt) * Math.cos(tilt)));
    }
    /** Moment of the weight over that of the layer at a tilt, about the middle of the foot. */
    const laws: readonly (readonly [aside: number, lifts: boolean, excess: (tilt: number) => number])[] = [
      [0.05, false, (tilt) => mass * G * (0.05 * Math.cos(tilt) + high * Math.sin(tilt)) - (steep * wide * Math.cos(tilt) ** 2 * Math.sin(tilt) * long ** 3) / 12],
      // The push stands a third of the length in touch from the deep end.
      [0.1, true, (tilt) => 0.1 + high * Math.tan(tilt) - long / 2 + reach(tilt) / 3],
    ];
    for (const [aside, lifts, excess] of laws) {
      let [low, most]: [number, number] = [0.001, 0.2];
      for (let turn: number = 0; turn < 60; ++turn) {
        const tilt: number = (low + most) / 2;
        if (excess(tilt) > 0) low = tilt;
        else most = tilt;
      }
      // Depth in the middle of the foot.
      const deep: number = lifts ? (reach(low) - long / 2) * Math.sin(low) : (mass * G) / (steep * wide * long * Math.cos(low));
      assert.equal(deep < (long / 2) * Math.sin(low), lifts, "whether an end leaves the layer");
      if (!lifts) near((low * 180) / Math.PI, 1.86, 0.01, "tilt");
      const height: number = high * Math.cos(low) - aside * Math.sin(low) - deep;
      const block: IBody = free(0, mass, momentsOf(mass, [long / 2, high, wide / 2]), [
        { kind: "box", id: "block", material: "wood", halfExtents: { x: long / 2, y: high, z: wide / 2 }, transform: { position: { x: -aside, y: 0, z: 0 }, rotation: still } },
      ]);
      for (const floor of [plate(0, soft), { ...plate(0, soft), solid: triangles }]) {
        const found = last(simulate({ bodies: [block], led: [floor], contacts: [answers(0.5)], start: [at(0, [0, height, 0], -low)], tolerance: { distance: 1e-4, angle: 0.1, time: 0.001 }, interval: { start: 0, end: 0.2 } }));
        near(turnOf(found), -low, 5e-4, `tilt with the mass ${aside} metres aside on a ${floor.solid?.kind}`);
        near(found[1], height, 1e-4, "height");
      }
    }
  });

  test("retaining spots reads each pair in order without a scan per meet", (): void => {
    for (const count of [8, 16]) {
      const one = prepareLoose(createFindingReport("spots"), {
        bodies: [crate(0, 1, [0.1, 0.1, 0.1])],
        led: Array.from({ length: count }, (_, k) => ({ ...plate(), body: k + 1 })),
        holds: [], contacts: [], changes: [], laws: [], gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: always, start: [at(0, [0, 0.1, 0])], most: 1e12,
      });
      const state = createState(one, layStart(one, 0), 0, one.rest);
      const span = prepareSpan(one, 0, 1, state);
      let reads = 0;
      const spots = span.meets.map(({ a, b }, id) => ({
        get a() {
          ++reads;
          return a;
        },
        b, id, kind: "touches" as const, slip: [0, 0, 0] as const, foot: [0, 0, 0] as const, sunk: 0, slides: false,
      }));
      assert.equal(spots.length, count);
      const kept = turnMarks(one, span, { ...state, spots }, 0, false);
      assert.deepEqual(kept.spots.map(({ id }) => id), spots.map(({ id }) => id));
      assert.ok(reads <= 2 * count, String(reads));
    }
  });

  test("a hinge chain visits declarations once per link when gathering the moving groups", (): void => {
    for (const count of [8, 16]) {
      const offered = chain(count, 1, 1);
      let visits = 0;
      const links = offered.rig.rig.links.map((link) => ({ ...link, get id() {
        ++visits;
        return link.id;
      } }));
      const rig = { ...offered.rig, rig: { ...offered.rig.rig, links } };
      const one = prepareLoose(createFindingReport("members"), {
        bodies: [{ ...offered, rig }], led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: always, start: "settled", most: 1e12,
      });
      assert.equal(one.rigids.length, count);
      assert.ok(one.rigids.every(({ mass }, k) => mass === 1 && one.joints[k].child === k));
      // One index pass and one spread per moving member.
      assert.ok(visits <= 2 * count + 1, String(visits));
    }
  });

  test("joined links read each joint once and skip unnamed contact materials", (): void => {
    for (const count of [8, 16]) {
      const one = prepareLoose(createFindingReport("chain"), {
        bodies: [chain(count, 1, 1), crate(1, 1, [0.1, 0.1, 0.1])],
        led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, interval: always, start: "settled", most: 1e12,
      });
      let children: number = 0;
      let materials: number = 0;
      const joints = one.joints.map((joint) => ({ ...joint, get child() {
        ++children;
        return joint.child;
      } }));
      const solids = joints.map((_, k) => ({
        ...one.solids[0], part: { body: 0, link: k + 1, loose: null }, rigid: one.joints[k].child,
        get material() {
          ++materials;
          return wood;
        },
      }));
      assert.equal(joints.length, count);
      assert.deepEqual(listMeets({ ...one, solids, joints }, 0), []);
      assert.deepEqual({ children, materials }, { children: count, materials: 0 });
    }
  });

  test("a link on a loose hinge swings with the period of the elliptic integral", (): void => {
    for (const [length, degrees] of [[0.6, 40], [0.3, 110]]) {
      const angle: number = (degrees * Math.PI) / 180;
      // A rod about its end: a third of m l² against m g l / 2.
      const period: number = (2 * Math.PI * Math.sqrt((2 * length) / (3 * G))) / mean(angle);
      const found = simulate({ bodies: [chain(1, length, 0.4)], start: [swung(1, length, angle)], interval: { start: 0, end: period / 2 } });
      near(turnOf(last(found)), -angle, 0.004, "turn after half a period");
      const [coordinate] = found.pieces[0].coordinates;
      assert.ok(coordinate && coordinate.kind === "scalar" && found.pieces[0].place === null);
      near(coordinate.coefficients[0], degrees, 1e-6, "stored turn at the begin, degrees");
    }
  });

  test("a hinge with a spring rests where its moment is that of the weight", (): void => {
    const [length, mass, stiffness]: [number, number, number] = [0.5, 0.4, 1];
    // It would like to stand at 90 degrees. stiffness (rest - turn) = m g l / 2 sin(turn).
    let [low, high]: [number, number] = [0, Math.PI / 2];
    for (let turn: number = 0; turn < 60; ++turn) {
      const angle: number = (low + high) / 2;
      if (stiffness * (Math.PI / 2 - angle) > ((mass * G * length) / 2) * Math.sin(angle)) low = angle;
      else high = angle;
    }
    const found = last(simulate({ bodies: [chain(1, length, mass, { rest: 90, stiffness, damping: 0.05 })] }));
    near(turnOf(found), low, 0.004, "turn");
  });

  test("a vessel on a hinge weighs what it holds at the begin", (): void => {
    const [length, mass]: [number, number] = [0.5, 0.4];
    const spring: Partial<IAutoMovieRigAxis> = { rest: 90, stiffness: 1, damping: 0.05 };
    const { rig: hung, pieces, ...body }: IBody = chain(1, length, mass, spring);
    assert.ok(pieces);
    // Full it holds as much again at the same place, and it is empty at rest.
    const links: readonly IAutoMovieRigLink[] = hung.rig.links.map((link) => (link.mass === null ? link : {
      ...link, contents: [{
        share: 0, channels: [{ id: "filling", factor: 1 }],
        rows: [{ share: 0, mass: { ...link.mass, mass: 0, moments: zero } }, { share: 1, mass: link.mass }],
      }],
    }));
    const rig: IAutoMovieResolvedRig = {
      ...hung, rig: { ...hung.rig, links },
      coordinates: [...hung.coordinates, { of: "filling", axis: null, link: -1, motion: "channel", unit: "share", least: 0, most: 1, rest: 0, by: null }],
    };
    for (const share of [0, 0.5, 1]) {
      const filled: IBody = { ...body, rig, pieces: { ...pieces, coordinates: [null, null], still: Float64Array.of(0, share) } };
      const plain: IBody = chain(1, length, mass * (1 + share), spring);
      near(turnOf(last(simulate({ bodies: [filled] }))), turnOf(last(simulate({ bodies: [plain] }))), 1e-6, `turn while ${share} of it is full`);
    }
  });

  test("a hinge stops at its bound and holds by its friction", (): void => {
    const [length, mass]: [number, number] = [0.5, 0.4];
    const bound = last(simulate({ bodies: [chain(1, length, mass, { rest: 60, range: { least: 30, most: 90 } })] }));
    near(turnOf(bound), Math.PI / 6, 0.004, "turn at the bound");
    const moment: number = ((mass * G * length) / 2) * Math.sin(Math.PI / 3);
    const start = { start: [swung(1, length, Math.PI / 3)] };
    const held = last(simulate({ bodies: [chain(1, length, mass, { friction: 1.1 * moment })], ...start }));
    near(turnOf(held), Math.PI / 3, 0.004, "more friction than moment holds");
    const slides = last(simulate({ bodies: [chain(1, length, mass, { friction: 0.5 * moment })], ...start }));
    assert.ok(turnOf(slides) < Math.PI / 3 - 0.2, "less friction does not");
  });

  /** Follow a law by a method of fourth order with steps that are far shorter than those of the simulation. */
  function follow(rate: (state: readonly number[]) => readonly number[], begin: readonly number[], seconds: number): readonly number[] {
    let state: readonly number[] = begin;
    const step: number = seconds / 4_000;
    for (let turn: number = 0; turn < 4_000; ++turn) {
      function by(way: readonly number[], share: number): readonly number[] {
        return state.map((value, k) => value + share * way[k]);
      }
      const first = rate(state), second = rate(by(first, step / 2)), third = rate(by(second, step / 2)), fourth = rate(by(third, step));
      state = state.map((value, k) => value + (step * (first[k] + 2 * second[k] + 2 * third[k] + fourth[k])) / 6);
    }
    return state;
  }
  /** One ordinary frame, with initial projection excluded from both work counts. */
  function jointFrame(
    bodies: readonly IBody[],
    start: readonly IState[],
    independent: boolean,
    begin: number = 0,
    extra: Partial<IProps> = {},
  ) {
    const interval = { start: begin, end: begin + 1 / 60 };
    const one = prepareLoose(createFindingReport("independent joints"), {
      bodies, start, interval, led: [], holds: [], contacts: [], changes: [], laws: [], gravity: zero,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, most: 1e12, ...extra,
    });
    const { state, begins } = unpackMemory(one, start);
    const span = prepareSpan(one, interval.start, interval.end, state);
    const budget = { left: one.props.most };
    const known: ILooseKnown = { span: null, watch: null };
    let parentReads = 0;
    const measured = {
      ...one,
      joints: one.joints.map((joint) => ({ ...joint, get parent() {
        ++parentReads;
        return joint.parent;
      } })),
    };
    const frame = stepFrame(measured, span, state, interval.start, interval.end, false, budget, known, independent);
    assert.ok(frame);
    const reduced = known.independent?.reduced;
    const admitted = frame.swings?.size ?? 0;
    const pieces = [...(frame.swings?.values() ?? [])].reduce((sum, swing) => sum + swing.arcs.length, 0);
    const stepped = one.rigids.length - admitted;
    const work = one.props.most - budget.left;
    const layout = (reduced ?? span).system.elimination;
    // With no contacts, cords or relations, a round costs one elimination
    // plus 2,000 per active rigid. Each analytic piece costs 2,000.
    const rounds = stepped === 0 ? 0 : (work - 2_000 * pieces) / (layout.work + 2_000 * stepped);
    if (!stepped && !one.meshes && !span.meets.length) assert.equal(work, 2_000 * pieces);
    return {
      one, frame, state, begins, reduced, end: packMemory(one, frame.state, interval.end),
      counts: { admitted, stepped, pieces, work, rounds, parentReads, pairs: span.meets.length,
        steps: stepped ? frame.steps.length : 0, elimination: rounds * layout.work },
    };
  }

  test("one kilogram square metre gives the three damping regimes and the free rotor", (): void => {
    const q = 0.2;
    const h = 1 / 60;
    // For q'' + c q' + 4 q = 0 the last two roots at c=5 are -1 and -4.
    const cases = [
      [0, 0, q, 0],
      [4, 0, q * Math.cos(2 * h), -2 * q * Math.sin(2 * h)],
      [4, 2, q * Math.exp(-h) * (Math.cos(Math.sqrt(3) * h) + Math.sin(Math.sqrt(3) * h) / Math.sqrt(3)),
        -4 * q * Math.exp(-h) * Math.sin(Math.sqrt(3) * h) / Math.sqrt(3)],
      [4, 4, q * (1 + 2 * h) * Math.exp(-2 * h), -4 * q * h * Math.exp(-2 * h)],
      [4, 5, q * (4 * Math.exp(-h) - Math.exp(-4 * h)) / 3, 4 * q * (Math.exp(-4 * h) - Math.exp(-h)) / 3],
    ];
    for (const [stiffness, damping, angle, speed] of cases) {
      const { frame, end, counts } = jointFrame([chain(1, 1, 3, { stiffness, damping })], [swung(1, 1, q)], true);
      assert.equal(counts.admitted, 1);
      assert.equal(counts.rounds, 0);
      assert.equal(frame.state.step, 0);
      const roundoff = 128 * Number.EPSILON;
      near(turnOf([...end[0].places]), angle, roundoff, "terminal angle");
      near(end[0].speeds[5] * Math.PI / 180, speed, roundoff, "terminal angular rate");
      // The support bears the opposite of m times the centre acceleration.
      const alpha = -stiffness * angle - damping * speed;
      near(frame.state.pulls[0], 1.5 * (speed * speed * Math.sin(angle) - alpha * Math.cos(angle)), roundoff, "horizontal reaction");
      near(frame.state.pulls[1], -1.5 * (speed * speed * Math.cos(angle) + alpha * Math.sin(angle)), roundoff, "vertical reaction");
      assert.equal(frame.steps[0].loads.length, 0, "both sides belong to one body");

      // Refine the unmodified solver on the same input. The first frame
      // determines its step count, so no production clock is changed.
      const full = jointFrame([chain(1, 1, 3, { stiffness, damping })], [swung(1, 1, q)], false);
      const steps = 4 * full.frame.count;
      let refined = full.state;
      for (let i = 0; i < steps; ++i) {
        const part = stepFrame(full.one, full.frame.span, refined, h * i / steps, h * (i + 1) / steps, false, { left: full.one.props.most });
        assert.ok(part);
        refined = part.state;
      }
      const coarse = Math.abs(full.frame.state.turns[0] - angle) + h * Math.abs(full.frame.state.rigids[12] - speed);
      const fine = Math.abs(refined.turns[0] - angle) + h * Math.abs(refined.rigids[12] - speed);
      assert.ok(fine <= coarse + roundoff, `stepped error ${coarse} became ${fine}`);
    }
  });

  test("a sliding hinge arrests inside the frame and stays there through a split", (): void => {
    const bodies = [chain(1, 1, 3, { friction: 1 })];
    const start = [swung(1, 1, 0)];
    const stop = 1 / 128;
    start[0].speeds[5] = stop * 180 / Math.PI;
    const { frame, end } = jointFrame(bodies, start, true);
    const swing = frame.swings?.get(0);
    assert.ok(swing);
    assert.equal(swing.arcs.length, 2);
    near(swing.arcs[0].end, stop, 128 * Number.EPSILON, "friction stop");
    near(turnOf([...end[0].places]), stop * stop / 2, 128 * Number.EPSILON, "stopping distance");
    assert.equal(end[0].speeds[5], 0);
    const first = simulate({ bodies, start, gravity: zero, interval: { start: 0, end: stop / 2 } });
    const next = simulate({ bodies, start: first.end, gravity: zero, interval: { start: stop / 2, end: 1 / 60 } });
    near(turnOf(last(next)), stop * stop / 2, 128 * Number.EPSILON, "continued stopping distance");
    assert.equal(next.end[0].speeds[5], 0);
  });

  test("a fitted parent moves the contact frame of an unchanged child", (): void => {
    const pair = chain(2, 1, 3);
    const body: IBody = {
      ...pair, rig: { ...pair.rig, rig: { ...pair.rig.rig,
        links: pair.rig.rig.links.map((link, i) => i === 2
          ? { ...link, solids: [box("tip", [0.01, 0.01, 0.01])] } : link),
      } },
    };
    const { one, frame } = jointFrame([body], [swung(2, 1, 0)], false);
    const solid = one.solids.findIndex(({ rigid }) => rigid === 1);
    assert.ok(solid >= 0);
    const [pieces] = storeRigids(one, [frame]);
    const [parent, child] = pieces.coordinates;
    assert.ok(parent && child);
    const step = frame.steps.at(-1)!;
    function miss(first: IAutoMovieStagedCurve | null): number {
      const compare = prepareContactFrames([{ ...pieces, coordinates: [first, child] }]);
      return compare(one, step.state.rigids, step.second, solid);
    }
    assert.ok(miss(parent) <= one.distance);
    // A quarter turn moves the next hinge from (0,-1) to (1,0).
    // Every point of its 2 cm cube is within 2 cm of the hinge.
    const moved = miss(curve("scalar", [90]));
    assert.ok(moved >= Math.SQRT2 && moved <= Math.SQRT2 + 0.04);
    assert.equal(miss(null), Infinity);
  });

  test("a gravity envelope survives continuation, refusal and a later stepped frame", (): void => {
    const h = 1 / 60;
    const q = Math.PI / 36;
    const gravity = { x: 0, y: -G, z: 0 };
    const bodies = [chain(1, 1, 3, { damping: 0.01 })];
    const start = [swung(1, 1, q)];
    const first = jointFrame(bodies, start, true, 0, { gravity });
    const bound = first.frame.state.swingErrors?.get(0);
    assert.ok(bound && bound.speed > 0);
    const next = jointFrame(bodies, first.end, true, h, { gravity });
    assert.equal(next.begins, false);
    assert.deepEqual(next.state.swingErrors?.get(0), bound);
    const later = next.frame.state.swingErrors?.get(0);
    assert.ok(later && later.speed >= bound.speed);
    const law = ([angle, speed]: readonly number[]): readonly number[] => [speed, -1.5 * G * Math.sin(angle) - 0.01 * speed];
    const [angle, speed] = follow(law, [q, 0], 2 * h);
    near(turnOf([...next.end[0].places]), angle, later.speed / later.frequency, "gravity angle error");
    near(next.end[0].speeds[5] * Math.PI / 180, speed, later.speed, "gravity speed error");
    // A spent allowance cannot be reset by splitting the request. The
    // stored frequency is valid but the angle error already exceeds tolerance.
    const spent = first.end[0].memory.slice();
    spent[spent.length - 1] = bound.frequency * first.one.angle;
    const exhausted = jointFrame(bodies, [{ ...first.end[0], memory: spent }], true, h, { gravity });
    assert.equal(exhausted.begins, false);
    assert.equal(exhausted.counts.admitted, 0);
    assert.equal(exhausted.frame.state.swingErrors?.get(0), null);
    const stepped = jointFrame(bodies, first.end, false, h, { gravity });
    assert.equal(stepped.frame.state.swingErrors?.get(0), null);
    const resumed = jointFrame(bodies, stepped.end, true, 2 * h, { gravity });
    assert.equal(resumed.state.swingErrors?.get(0), null);
    assert.equal(resumed.counts.admitted, 0);
    const corrupt = first.end[0].memory.slice();
    corrupt[corrupt.length - 1] = -1;
    const refused = jointFrame(bodies, [{ ...first.end[0], memory: corrupt }], true, h, { gravity });
    assert.ok(refused.begins);
    assert.equal(refused.counts.admitted, 0);

    const whole = simulate({ bodies, start, gravity, interval: { start: 0, end: 2 * h } });
    for (const split of [h, 0.7 * h]) {
      const before = simulate({ bodies, start, gravity, interval: { start: 0, end: split } });
      const after = simulate({ bodies, start: before.end, gravity, interval: { start: split, end: 2 * h } });
      if (split === h) assert.deepEqual(after.end, whole.end);
      near(turnOf(last(after)), angle, 0.001, "one-metre tip displacement");
      const stored = after.pieces[0].coordinates[0]!;
      for (let i = 0; i + 1 < stored.times.length; ++i) {
        const t = (stored.times[i] + stored.times[i + 1]) / 2;
        const played = AutoMovieGeometryCubicPieceOperations.cubicValue(stored.coefficients, 4 * i, t - stored.times[i]) * Math.PI / 180;
        const [want] = follow(law, [q, 0], t);
        near(played, want, 0.001, "stored midpoint");
      }
    }
  });

  test("a second strike reads the bounded incoming speed and resumes on the stepped path", (): void => {
    const h = 1 / 60;
    const gravity = { x: 0, y: -G, z: 0 };
    const bodies = [chain(1, 1, 3, { damping: 0.01 })];
    const tip = { x: 0, y: -1, z: 0 };
    const struck = jointFrame(bodies, [swung(1, 1, 0)], true, 0, { gravity, laws: [push(1, tip, 0.1, 0)] });
    assert.equal(struck.counts.admitted, 0);
    assert.ok(struck.end[0].speeds[5] > 0);
    const before = jointFrame(bodies, struck.end, true, h, { gravity });
    const error = before.frame.state.swingErrors?.get(0);
    assert.ok(error);
    const [, speed] = follow(([angle, v]) => [v, -1.5 * G * Math.sin(angle) - 0.01 * v],
      [struck.frame.state.turns[0], struck.end[0].speeds[5] * Math.PI / 180], h);
    near(before.end[0].speeds[5] * Math.PI / 180, speed, error.speed, "speed before second strike");
    const second = { gravity, laws: [push(1, tip, 0.1, 2 * h)] };
    const after = jointFrame(bodies, before.end, true, 2 * h, second);
    const control = jointFrame(bodies, before.end, false, 2 * h, second);
    assert.equal(after.counts.admitted, 0);
    assert.deepEqual(after.end, control.end);
    assert.deepEqual(after.one.report.findings, control.one.report.findings);
    assert.equal(after.frame.state.swingErrors?.get(0), null);
    assert.ok(after.frame.steps.every(({ hits, touches }) => !hits.length && !touches.length));
    const report = createFindingReport("second-strike");
    tellContactFit({ ...after.one, report }, [after.frame], [], [], before.frame.state.swingErrors);
    assert.equal(report.findings.length, 1);
    assert.equal(report.findings[0].kind, "undecided");
    assert.deepEqual(report.findings[0].value, [2 * h, 0, error.speed]);
  });

  test("a limit, unsupported gravity and a mobile support retain the full solve", (): void => {
    const gravity = { x: 0, y: -G, z: 0 };
    const start = [swung(1, 1, 0.1)];
    const tilt = chain(1, 1, 3, { direction: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 } });
    assert.equal(jointFrame([tilt], [swung(1, 1, 0)], true, 0, { gravity }).counts.admitted, 0);
    const undamped = jointFrame([chain(1, 1, 3)], start, true, 0, { gravity });
    assert.equal(undamped.counts.admitted, 0);
    const inverted = jointFrame([chain(1, 1, 3, { damping: 1 })], [swung(1, 1, Math.PI)], true, 0, { gravity });
    assert.equal(inverted.counts.admitted, 0);
    const bound = chain(1, 1, 3, { range: { least: -10, most: 10 } });
    const nearStop = swung(1, 1, 9.9 * Math.PI / 180);
    nearStop.speeds[5] = 12;
    const atLimit = jointFrame([bound], [nearStop], true);
    assert.equal(atLimit.counts.admitted, 0);
    const pair = jointFrame([chain(2, 1, 3, { damping: 1 })], [swung(2, 1, 0.1)], true, 0, { gravity });
    assert.equal(pair.counts.admitted, 0);
    assert.ok(pair.counts.rounds > 0);
  });

  test("unsupported hinges preserve stepped state and findings", (): void => {
    const leaf = chain(1, 1, 3);
    const spinning: IBody = {
      ...leaf, pieces: { ...leaf.pieces!, attitude: curve("attitude", about(0), [0, 0, 0.1, 0]) },
    };
    const touched: IBody = {
      ...leaf, rig: { ...leaf.rig, rig: { ...leaf.rig.rig,
        links: leaf.rig.rig.links.map((link, i) => i === 0 ? link : { ...link, solids: [box("leaf", [0.1, 0.1, 0.1])] }),
      } },
    };
    const base = { ...plate(), move: move([0, -0.1, 0]) };
    const held: AutoMoviePhysicsLooseSimulation.IDrive = {
      body: 0, coordinate: 0, during: always, wanted: curve("scalar", [0]), raising: 1, lowering: 1, yields: null,
    };
    const cases: readonly [IBody, Partial<IProps>][] = [
      [spinning, {}],
      [weak(leaf, 0, { force: 10 }), {}],
      [leaf, { drives: [held] }],
      [leaf, { laws: [push(1, { x: 0, y: -1, z: 0 }, 0.1, 0)] }],
      [touched, { led: [base], contacts: [answers(0.5)] }],
    ];
    for (const [body, extra] of cases) {
      const start = [swung(1, 1, 0)];
      const full = jointFrame([body], start, false, 0, extra);
      const fast = jointFrame([body], start, true, 0, extra);
      assert.equal(fast.counts.admitted, 0);
      if (body === touched) assert.ok(fast.counts.pairs > 0);
      assert.deepEqual(fast.end, full.end);
      assert.deepEqual(fast.one.report.findings, full.one.report.findings);
      assert.deepEqual(fast.frame.steps.map(({ strikes }) => strikes), full.frame.steps.map(({ strikes }) => strikes));
    }
  });

  test("gravity admits a bounded arc and steps beyond its offset allowance", async ({ annotate }): Promise<void> => {
    const gravity = { x: 0, y: -G, z: 0 };
    const h = 1 / 60;
    for (const q of [0, Math.PI / 2, Math.PI]) {
      const stiffness = 3 * G;
      const damping = 1;
      const bodies = [chain(1, 1, 3, { stiffness, damping, rest: q * 180 / Math.PI })];
      function launch(offset: number) {
        const start = swung(1, 1, q);
        start.speeds[5] = offset / h * 180 / Math.PI;
        return jointFrame(bodies, [start], true, 0, { gravity });
      }
      // Bracket the admission boundary using a quarter turn over one frame.
      // Resolve it to the caller's angular tolerance. Each trial starts fresh.
      let low = 0;
      let high = Math.PI / 2;
      let accepted = launch(low);
      let refused = launch(high);
      assert.equal(accepted.counts.admitted, 1);
      assert.equal(refused.counts.admitted, 0);
      while (high - low > accepted.one.angle) {
        const mid = (low + high) / 2;
        const trial = launch(mid);
        if (trial.counts.admitted) {
          accepted = trial;
          low = mid;
        } else {
          refused = trial;
          high = mid;
        }
      }
      const error = accepted.frame.state.swingErrors?.get(0);
      assert.ok(error);
      const [angle, rate] = follow(([x, v]) => [
        v, -1.5 * G * Math.sin(x) - stiffness * (x - q) - damping * v,
      ], [q, low / h], h);
      near(accepted.frame.state.turns[0], angle, error.speed / error.frequency, "last admitted angle");
      near(accepted.end[0].speeds[5] * Math.PI / 180, rate, error.speed, "last admitted speed");
      assert.ok(refused.counts.steps > 0);
      await annotate(JSON.stringify({ q, low, high, error, admitted: accepted.counts, refused: refused.counts }));
    }
  });

  test("an unrelated sheet cannot add joint arcs or joint work as its mesh grows", (): void => {
    const hinge = chain(1, 1, 3, { stiffness: 4, damping: 2 });
    const initial = swung(1, 1, 0.2);
    const reference = jointFrame([hinge], [initial], true);
    let reads: number | undefined;
    for (const count of [2, 4]) {
      const rest = Float64Array.from(Array.from({ length: count + 1 }, (_, i) =>
        [2 + i / count, 0, 0, 2 + i / count, 0, 1]).flat());
      const triangles = Uint32Array.from(Array.from({ length: count }, (_, i) =>
        [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3]).flat());
      const sheet: IBody = {
        body: 1, loose: [0], shape: [],
        pieces: { body: 1, interval: always, holder: -1, ...move([0, 0, 0]), coordinates: [], still: new Float64Array(0) },
        rig: resolve([{ id: "root", mass: null, solids: [] }], {}, { loose: [{
          type: "sheet", id: "strip", rest, triangles, fixed: [], thickness: 0.001, material: "wood",
          density: 1, damping: 0, stretch: 18, shear: 9, bend: 0,
        }] }),
      };
      const cloth: IState = { part: { body: 1, link: null, loose: 0 }, places: rest, speeds: new Float64Array(rest.length), rest: null, memory: new Float64Array(0) };
      for (const bodies of [[hinge, sheet], [sheet, hinge]]) {
        const mixed = jointFrame(bodies, [initial, cloth], true);
        assert.equal(mixed.counts.admitted, 1);
        assert.equal(mixed.counts.pieces, reference.counts.pieces);
        reads ??= mixed.counts.parentReads;
        assert.equal(mixed.counts.parentReads, reads);
        const end = mixed.end.find(({ part }) => part.body === 0)!;
        assert.deepEqual(end.places, reference.end[0].places);
        assert.deepEqual(end.speeds, reference.end[0].speeds);
      }
    }
  });

  test("independent and locked leaves preserve body order while reducing step work", async ({ annotate }): Promise<void> => {
    for (const count of [2, 4, 8]) {
      const leaf = chain(1, 1, 3, { stiffness: 4, damping: 2 });
      const all = Array.from({ length: count }, (_, body) => ({ ...leaf, body, pieces: { ...leaf.pieces!, body } }));
      for (const bodies of [all, [...all].reverse()]) {
        const start = bodies.map(({ body }) => {
          const initial = swung(1, 1, body === 0 ? 0 : 0.2 / body);
          return { ...initial, part: { ...initial.part, body } };
        });
        for (const locked of [false, true]) {
          const locks = locked ? [{ statement: 1, body: 0, coordinate: 0, during: always }] : [];
          const full = jointFrame(bodies, start, false, 0, { locks });
          const fast = jointFrame(bodies, start, true, 0, { locks });
          const active = Number(locked);
          // Measure the shared projection separately on the unmodified start.
          const budget = { left: full.one.props.most };
          const projected = layLengths(full.one, full.state, 0, budget);
          const projection = full.one.props.most - budget.left;
          assert.ok(projection > 0);
          assert.deepEqual(projected.turns, full.state.turns);
          assert.equal(fast.counts.admitted, count - active);
          assert.equal(fast.counts.pairs, 0);
          assert.ok(Number.isInteger(full.counts.rounds) && full.counts.rounds > 0);
          assert.ok(Number.isInteger(fast.counts.rounds) && (locked ? fast.counts.rounds > 0 : fast.counts.rounds === 0));
          assert.ok(fast.counts.parentReads > 0);
          assert.ok(fast.counts.work + fast.counts.parentReads < full.counts.work);
          assert.ok(fast.counts.work < full.counts.work);
          assert.ok(fast.counts.elimination < full.counts.elimination);
          if (locked) {
            assert.equal(fast.reduced?.system.activeRigids, 1);
            assert.deepEqual(fast.reduced?.system.rigids.map((node) => node >= 0), bodies.map(({ body }) => body === 0));
          }
          for (const [i, { part, places }] of fast.end.entries()) {
            assert.equal(part.body, full.end[i].part.body);
            near(turnOf([...places]), turnOf([...full.end[i].places]), 0.001, "one-metre tip");
          }
          await annotate(JSON.stringify({ count, locked, first: bodies[0].body, projection, full: full.counts, fast: fast.counts }));
        }
      }
    }
  });

  /** Two links on each other whose coordinates owe each other something. */
  function pair(length: number, change: Partial<IAutoMovieResolvedRig>): IBody {
    const plain: IBody = chain(2, length, 1);
    return { ...plain, rig: { ...plain.rig, ...change } };
  }
  /** Both links at rest, the first turned by an angle and the second by another one against it. */
  function bent(length: number, angle: number, more: number): IState {
    return { ...swung(2, length, angle), places: Float64Array.of(0, 0, 0, ...about(angle), length * Math.sin(angle), -length * Math.cos(angle), 0, ...about(angle + more)) };
  }
  /** Turn of the second link against the first one. */
  function bend(places: readonly number[]): number {
    return turnOf(places, 1) - turnOf(places);
  }

  test("a link that a coupling keeps upright swings along on a circle", (): void => {
    const [length, angle]: [number, number] = [0.3, 0.7];
    // The second link does not turn, so its whole mass is at the end of the first one: 4/3 m l² against 3/2 m g l.
    const period: number = (2 * Math.PI * Math.sqrt((8 * length) / (9 * G))) / mean(angle);
    const couplings: readonly IAutoMovieResolvedRig.ICoupling[] = [
      { type: "sum", coordinates: Int32Array.of(0, 1), factors: Float64Array.of(1, 1), least: 0, most: 0 },
      { type: "table", leader: 0, follower: 1, rows: Float64Array.of(-180, 180, 180, -180) },
    ];
    for (const coupling of couplings) {
      const places = last(simulate({ bodies: [pair(length, { couplings: [coupling] })], start: [bent(length, angle, -angle)], interval: { start: 0, end: period / 2 } }));
      near(turnOf(places), -angle, 0.004, `turn after half a period by a ${coupling.type}`);
      near(turnOf(places, 1), 0, 0.002, "the second link stays upright");
    }
  });

  test("a coupling that bears its follower turns it from the link that carries it, and not from the ground", (): void => {
    const [length, angle, seconds]: [number, number, number] = [0.3, 0.8, 0.3];
    // The moment between both links is inside of them, so the weight alone changes their moment of momentum about the hinge.
    const [turn] = follow(([at, momentum]) => [momentum / (length * length * (4 / 3 + Math.cos(at) / 2)), -1.5 * G * length * Math.sin(at)], [angle, 0], seconds);
    const body: IBody = pair(length, { couplings: [{ type: "sum", coordinates: Int32Array.of(0, 1), factors: Float64Array.of(1, 1), least: 0, most: 0, holds: 1 }] });
    const places = last(simulate({ bodies: [body], start: [bent(length, angle, -angle)], interval: { start: 0, end: seconds } }));
    near(turnOf(places), turn, 0.004, "turn of the first link");
    near(turnOf(places, 1), 0, 0.002, "the second link stays upright");
  });

  /** The second link alone is loose, and the first one stands turned by some degrees. */
  function half(length: number, degrees: number, change: Partial<IAutoMovieResolvedRig>): Pick<IProps, "bodies" | "led"> {
    const plain: IBody = pair(length, change);
    return {
      bodies: [{
        ...plain, pieces: { ...plain.pieces!, coordinates: [curve("scalar", [degrees]), null] },
        rig: { ...plain.rig, rig: { ...plain.rig.rig, loose: [{ type: "joints", id: "hangs", joints: ["hinge1"] }] } },
      }],
      led: [{ body: 0, link: 1, solid: null, material: null, move: move([0, 0, 0], (degrees * Math.PI) / 180) }],
    };
  }

  test("a loose coordinate follows one that something leads, and so does its range", (): void => {
    const coupling: IAutoMovieResolvedRig.ICoupling = { type: "sum", coordinates: Int32Array.of(0, 1), factors: Float64Array.of(0.5, -1), least: 0, most: 0 };
    near(turnOf(last(simulate(half(0.4, 30, { couplings: [coupling] })))), Math.PI / 4, 0.004, "half of 30 degrees more than 30");
    const { rig } = chain(2, 0.4, 1);
    const coordinates = rig.coordinates.map((one, k) => (k === 1 ? { ...one, by: { coordinate: 0, rows: Float64Array.of(0, 10, 90, 60, 70, 90) } } : one));
    near(turnOf(last(simulate(half(0.4, 30, { coordinates })))), (70 * Math.PI) / 180, 0.004, "its weight draws it to the bound of 40 degrees");
  });

  test("joints that divide a turn keep their shares", (): void => {
    const [length, angle]: [number, number] = [0.3, 0.3];
    const body: IBody = pair(length, { shares: [{ coordinates: Int32Array.of(0, 1), shares: Float64Array.of(0.25, 0.75) }] });
    const places = last(simulate({ bodies: [body], start: [bent(length, angle, 3 * angle)], interval: { start: 0, end: 0.3 } }));
    near(bend(places), 3 * turnOf(places), 0.004, "three times the turn of the first");
    assert.ok(turnOf(places) < angle - 0.1, "both swing");
  });

  test("a joint that is latched or locked is stiff, and moves from the second on at which it is freed", (): void => {
    const [length, angle, stiff]: [number, number, number] = [0.3, 0.9, 0.1];
    // Both links are one rod of twice the length: 8/3 m l² against 2 m g l.
    const [turn] = follow(([at, speed]) => [speed, ((-3 * G) / (4 * length)) * Math.sin(at)], [angle, 0], stiff);
    assert.ok(turn > (40 * Math.PI) / 180, "the latch opens later");
    const lock = { statement: 3, body: 0, coordinate: 1 };
    const cases: readonly (readonly [string, Pick<IProps, "bodies" | "locks">])[] = [
      ["latched", { bodies: [pair(length, { couplings: [{ type: "latch", locked: 1, by: 0, least: -40, most: 40 }] })] }],
      ["locked", { bodies: [pair(length, {})], locks: [{ ...lock, during: { start: 0, end: 0.12 } }] }],
    ];
    for (const [what, props] of cases) {
      const start = [bent(length, angle, 0)];
      const held = last(simulate({ ...props, start, interval: { start: 0, end: stiff } }));
      near(turnOf(held), turn, 0.004, `turn while it is ${what}`);
      near(bend(held), 0, 0.002, `bend while it is ${what}`);
      assert.ok(Math.abs(bend(last(simulate({ ...props, start })))) > 0.02, `it bends once it is no longer ${what}`);
    }
    // A lock keeps the value that it finds.
    const later = { bodies: [pair(length, {})], locks: [{ ...lock, during: { start: 0.1, end: 0.3 } }], start: [bent(length, angle, 0)] };
    const found: number = bend(last(simulate({ ...later, interval: { start: 0, end: 0.1 } })));
    assert.ok(Math.abs(found) > 0.02, "it bends before");
    near(bend(last(simulate({ ...later, interval: { start: 0, end: 0.3 } }))), found, 0.002, "bend at the end of the lock");
    told({ bodies: [pair(length, {})], locks: [{ ...lock, coordinate: 5, during: always }], start: [bent(length, angle, 0)] }, ["reference"], "a coordinate that is not loose");
  });

  test("a request that goes on keeps what a coupling pulls", (): void => {
    const [length, angle]: [number, number] = [0.3, 0.7];
    const props = { bodies: [pair(length, { couplings: [{ type: "sum", coordinates: Int32Array.of(0, 1), factors: Float64Array.of(1, 1), least: 0, most: 0 }] })] };
    const start = [bent(length, angle, -angle)];
    const first = simulate({ ...props, start, interval: { start: 0, end: 0.25 } });
    assert.deepEqual(simulate({ ...props, start: first.end, interval: { start: 0.25, end: 0.5 } }).end, simulate({ ...props, start }).end);
  });

  test("links that swing on each other keep their energy and hang together", (): void => {
    const [count, length, mass, angle]: [number, number, number, number] = [3, 0.3, 0.2, 1];
    const { end: [{ places, speeds }], loads } = simulate({ bodies: [chain(count, length, mass)], start: [swung(count, length, angle)] });
    let energy: number = 0;
    for (let link: number = 0; link < count; ++link) {
      const turn: number = turnOf([...places], link);
      const [x, y]: [number, number] = [places[7 * link], places[7 * link + 1]];
      const spin: number = (speeds[6 * link + 5] * Math.PI) / 180;
      const [u, v]: [number, number] = [speeds[6 * link] + (spin * length * Math.cos(turn)) / 2, speeds[6 * link + 1] + (spin * length * Math.sin(turn)) / 2];
      energy += mass * G * (y - (length / 2) * Math.cos(turn)) + (mass * (u * u + v * v)) / 2 + (mass * length * length * spin * spin) / 24;
      if (link + 1 < count) {
        near(places[7 * link + 7], x + length * Math.sin(turn), 0.001, "side of the next joint");
        near(places[7 * link + 8], y - length * Math.cos(turn), 0.001, "height of the next joint");
      }
    }
    const begun: number = -mass * G * length * Math.cos(angle) * [0.5, 1.5, 2.5].reduce((sum, one) => sum + one, 0);
    near(energy, begun, 0.01 * Math.abs(begun), "energy");
    assert.deepEqual(loads, [], "nothing outside of the body touches it");
  });

  test("two bodies that are held to each other turn about their common middle", (): void => {
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const [radius, spin, length]: [number, number, number] = [0.15, 2, 0.5];
    const degrees: number = (spin * 180) / Math.PI;
    const found = simulate({
      bodies: [crate(0, 1, half), crate(1, 1, half)], gravity: zero,
      start: [at(0, [-radius, 0, 0], 0, [0, -radius * spin, 0, 0, 0, degrees]), at(1, [radius, 0, 0], 0, [0, radius * spin, 0, 0, 0, degrees])],
      holds: [{
        statement: 3, during: always, turns: true, breaks: null, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
        a: { type: "link", body: 0, link: 0, at: { position: { x: radius, y: 0, z: 0 }, rotation: still } }, b: { type: "link", body: 1, link: 0, at: { position: { x: -radius, y: 0, z: 0 }, rotation: still } },
      }],
    });
    for (const [body, side] of [[0, -1], [1, 1]] as const) {
      near(last(found, body)[0], side * radius * Math.cos(spin * length), 0.0015, "place along x");
      near(last(found, body)[1], side * radius * Math.sin(spin * length), 0.0015, "place along y");
      near(turnOf(last(found, body)), spin * length, 0.004, "turn");
    }
  });

  test("a cord bears a body that hangs on it, and lets it fall where it breaks", (): void => {
    const length: number = 0.6;
    const points: readonly number[] = Array.from({ length: 7 }, (_, k) => [0, (-length * k) / 6, 0]).flat();
    const rope: IBody = {
      body: 5, loose: [0], shape: [],
      pieces: { body: 5, interval: { start: 0, end: 100 }, holder: -1, ...move([0, 0, 0]), coordinates: [], still: new Float64Array(0) },
      rig: resolve([{ id: "root", mass: null, solids: [] }], {}, {
        loose: [{
          type: "cord", id: "rope", closed: false, radius: 0.004, density: 0.05, stretch: null, bend: 0, twist: 0, damping: 0, material: "wood",
          rest: Float64Array.from(points), fixed: [{ link: "root", points: Uint32Array.of(0) }],
        }],
      }),
    };
    function hang(breaks: number | null): ISimulated {
      return simulate({
        bodies: [rope, crate(0, 2, [0.1, 0.1, 0.1])],
        start: [
          { part: { body: 5, link: null, loose: 0 }, places: Float64Array.from(points), speeds: new Float64Array(21), rest: null, memory: new Float64Array(0) }, at(0, [0, -length - 0.1, 0]),
        ],
        contacts: [{ statement: 1, during: always, resists: null, breaks: null, response: "passes", a: [{ body: 5, link: null, loose: 0 }], b: [{ body: 0, link: null, loose: null }] }],
        holds: [{
          statement: 3, during: always, turns: false, breaks, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
          a: { type: "points", body: 5, part: 0, points: Uint32Array.of(6), weights: Float64Array.of(1) }, b: { type: "link", body: 0, link: 0, at: { position: { x: 0, y: 0.1, z: 0 }, rotation: still } },
        }],
      });
    }
    const hangs = hang(null);
    near(last(hangs, 1)[1], -length - 0.1, 0.001, "height");
    const load = hangs.loads.find(({ body }) => body === 5);
    assert.ok(load);
    near(load.force.coefficients[load.force.coefficients.length - 8], -(2 + 0.05 * length) * G, 0.05, "what the ceiling bears");
    const falls = hang(G);
    near(last(falls, 1)[1], -length - 0.1 - (G * 0.25) / 2, 0.01, "height after the break");
    assert.deepEqual(falls.events.map(({ kind, statement }) => [kind, statement]), [["parted", 3]]);
  });

  test("a tie of a free body that is pulled too hard lets go, and stays so in a request that goes on", (): void => {
    // Two metres long, it pulls 250 newtons for each metre more, and lets go at 40: 0.16 metres deeper.
    const body: IBody = crate(0, 5, [0.1, 0.1, 0.1]);
    const tie: AutoMoviePhysicsInfluencePreparing.ILaw = {
      statement: 9, during: always, size: null, type: "tie", a: { type: "moves", move: move([0, 3, 0]) }, over: [],
      b: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } }, length: curve("scalar", [2]), stretch: 500, damping: 0, breaks: 40,
    };
    const props = { bodies: [body], laws: [tie] };
    const found = simulate({ ...props, start: [at(0, [0, 1, 0])] });
    assert.deepEqual(found.events.map(({ kind, statement, b }) => [kind, statement, b]), [["parted", 9, null]]);
    const [{ second, point }] = found.events;
    near(point.y, 1 - 0.16, 0.002, "height at which it lets go");
    // What the weight did less what the tie took is its speed there, and from there on it falls.
    const speed: number = Math.sqrt(2 * G * 0.16 - (250 * 0.16 * 0.16) / 5);
    const later: number = 0.5 - second;
    near(last(found)[1], point.y - speed * later - (G * later * later) / 2, 0.005, "height at the end");
    const first = simulate({ ...props, start: [at(0, [0, 1, 0])], interval: { start: 0, end: 0.4 } });
    const rest = simulate({ ...props, start: first.end, interval: { start: 0.4, end: 0.5 } });
    assert.deepEqual(rest.events, []);
    near(last(rest)[1], last(found)[1], 1e-6, "height of the request that goes on");
  });

  test("a body that turns fast in the air keeps its momentum and turns as long as it should", (): void => {
    const [spin, second]: [number, number] = [20, 1];
    // About a principal axis it turns evenly: after whole turns it is as it was.
    const even = simulate({ bodies: [crate(0, 2, [0.1, 0.2, 0.3])], start: [at(0, [0, 100, 0], 0, [3, 0, 0, 0, 0, 360 * spin])], interval: { start: 0, end: second } });
    const [x, y] = last(even);
    near(x, 3 * second, 1e-3, "way");
    near(y, 100 - (G * second * second) / 2, 1e-3, "fall");
    // Both signs of a quaternion are one attitude.
    near((2 * Math.asin(Math.abs(last(even)[5])) * 180) / Math.PI, 0, 0.1, "degrees beside whole turns");
    // About no principal axis it tumbles, and momentum and energy stay.
    const half: readonly [number, number, number] = [0.05, 0.1, 0.3];
    const moments: readonly number[] = momentsOf(1, half);
    const tumbling = simulate({ bodies: [crate(0, 1, half)], gravity: zero, start: [at(0, [0, 0, 0], 0, [0, 0, 0, 500, 2000, 300])], interval: { start: 0, end: second } });
    const { places: [, , , a, b, c, d], speeds } = tumbling.end[0];
    const [p, q, r]: readonly number[] = [3, 4, 5].map((k) => (speeds[k] * Math.PI) / 180);
    /** A vector in the axes of the body, and back. */
    const turn = ([u, v, w]: readonly number[], side: 1 | -1): number[] => {
      const [i, j, k]: readonly number[] = [side * a, side * b, side * c];
      const [e, f, g]: readonly number[] = [2 * (j * w - k * v), 2 * (k * u - i * w), 2 * (i * v - j * u)];
      return [u + d * e + j * g - k * f, v + d * f + k * e - i * g, w + d * g + i * f - j * e];
    };
    const inside: readonly number[] = turn([p, q, r], -1);
    const momentum: readonly number[] = turn(inside.map((value, k) => value * moments[k]), 1);
    const first: readonly number[] = [500, 2000, 300].map((value, k) => ((value * Math.PI) / 180) * moments[k]);
    const size: number = Math.hypot(...first);
    for (const [k, value] of momentum.entries()) near(value, first[k], 0.005 * size, `momentum about axis ${k}`);
    const energyOf = (own: readonly number[]): number => own.reduce((sum, value, k) => sum + (value * value) / moments[k], 0);
    near(energyOf(inside.map((value, k) => value * moments[k])), energyOf(first), 0.005 * energyOf(first), "energy");
  });

  test("a body falls on a plate by its flight and by steps from where the plate is near", (): void => {
    const half: number = 0.1;
    const [high, second]: [number, number] = [3, 1.2];
    const props = { bodies: [crate(0, 2, [half, half, half])], led: [plate()], start: [at(0, [0, high + half, 0])] };
    const whole = simulate({ ...props, interval: { start: 0, end: second } });
    const [impact] = whole.events;
    assert.equal(impact.kind, "impact");
    near(impact.second, Math.sqrt((2 * high) / G), 0.002, "second of the touch");
    near(last(whole)[1], half, 0.001, "it lies on the plate");
    // A request that is cut in the air, off the frames, goes on to the same place.
    const first = simulate({ ...props, interval: { start: 0, end: 0.31 } });
    near(first.end[0].places[1], high + half - (G * 0.31 * 0.31) / 2, 1e-4, "place at the cut");
    const rest = simulate({ ...props, start: first.end, interval: { start: 0.31, end: second } });
    near(rest.events[0].second, impact.second, 0.002, "the same touch");
    near(last(rest)[1], last(whole)[1], 0.001, "the same place");
  });

  /** A tie between the origins of two bodies. */
  function between(more: Partial<AutoMoviePhysicsInfluencePreparing.ILaw.ITie> = {}): AutoMoviePhysicsInfluencePreparing.ILaw {
    return {
      statement: 9, during: always, size: null, type: "tie", over: [], length: curve("scalar", [1]), stretch: 200, damping: 0, breaks: null,
      a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } }, b: { type: "link", body: 1, link: 0, at: { position: zero, rotation: still } }, ...more,
    };
  }

  test("two bodies that are both free swing on a tie between them about their common centre", (): void => {
    // The spring of 200 newtons for each metre moves the reduced mass, and the centre goes on as it did.
    const [light, heavy, far, speed]: [number, number, number, number] = [1, 3, 0.1, 0.4];
    const props = {
      bodies: [crate(0, light, [0.05, 0.05, 0.05]), crate(1, heavy, [0.05, 0.05, 0.05])], gravity: zero, laws: [between()],
      start: [at(0, [0, 0, 0], 0, [speed, 0, 0, 0, 0, 0]), at(1, [1 + far, 0, 0], 0, [speed, 0, 0, 0, 0, 0])],
    };
    const turning: number = Math.sqrt(200 / ((light * heavy) / (light + heavy)));
    // It pulls as long as it is longer than one metre, which is a quarter of a swing.
    const quarter: number = Math.PI / 2 / turning;
    const found = simulate({ ...props, interval: { start: 0, end: quarter } });
    const [one, other]: readonly number[] = [last(found, 0)[0], last(found, 1)[0]];
    near((light * one + heavy * other) / (light + heavy), (heavy * (1 + far)) / (light + heavy) + speed * quarter, 1e-4, "common centre");
    near(other - one, 1, 0.002, "both are as far apart as the tie is long");
    const later: number = 0.1;
    const parts = simulate({ ...props, interval: { start: 0, end: quarter + later } });
    near(last(parts, 1)[0] - last(parts, 0)[0], 1 - far * turning * later, 0.004, "from there on nothing pulls");
  });

  test("a body hangs on one that hangs itself, and each tie bears what is below it", (): void => {
    const [upper, lower]: [number, number] = [2, 3];
    const found = simulate({
      bodies: [crate(0, upper, [0.05, 0.05, 0.05]), crate(1, lower, [0.05, 0.05, 0.05])], start: "settled",
      laws: [
        between({ statement: 8, a: { type: "moves", move: move([0, 5, 0]) }, b: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } }, damping: 40 }),
        between({ damping: 40 }),
      ],
    });
    const first: number = 5 - 1 - ((upper + lower) * G) / 200;
    near(last(found, 0)[1], first, 0.002, "height of the upper one");
    near(last(found, 1)[1], first - 1 - (lower * G) / 200, 0.003, "height of the lower one");
  });

  test("a tie between two free bodies lets go for both", (): void => {
    const found = simulate({
      bodies: [crate(0, 1, [0.05, 0.05, 0.05]), crate(1, 1, [0.05, 0.05, 0.05])], gravity: zero, laws: [between({ breaks: 10 })],
      start: [at(0, [0, 0, 0], 0, [-1, 0, 0, 0, 0, 0]), at(1, [1, 0, 0], 0, [1, 0, 0, 0, 0, 0])],
    });
    assert.deepEqual(found.events.map(({ kind, statement }) => [kind, statement]), [["parted", 9]]);
    const [a, b] = [last(found, 0)[0], last(found, 1)[0]];
    near(a + b, 1, 1e-4, "both lose the same");
    // 200 newtons for each metre between them: the ten are reached at 0.05 metres.
    const turning: number = Math.sqrt(400);
    const second: number = Math.asin((0.05 * turning) / 2) / turning;
    near(b - a, 1.05 + Math.sqrt(4 - (0.05 * turning) ** 2) * (0.5 - second), 0.02, "distance at the end");
  });

  /** A push along x at a place of a link, at one second. */
  function push(link: number, position: AutoMoviePhysicsInfluencePreparing.IFrameOnLink["at"]["position"], size: number, second: number): AutoMoviePhysicsInfluencePreparing.ILaw {
    return {
      statement: 4, type: "impulse", during: { start: second, end: second }, size: null, moment: null, impulse: { x: size, y: 0, z: 0 },
      at: { type: "link", body: 0, link, at: { position, rotation: still } }, in: { type: "moves", move: move([0, 0, 0]) },
    };
  }

  test("observing free arcs and pair visits preserves the answer and releases scratch on interruption", (): void => {
    const body = crate(0, 1, [0.1, 0.1, 0.1]);
    const start = [at(0, [0, 1, 0], 0, [1, 0, 0, 0, 0, 0])];
    const props = { bodies: [body], start, interval: { start: 0, end: 1 / 60 } };
    const stopped = new Error("stop during an observed step");
    let live: number = 0;
    let peak: number = 0;
    let operations: number = 0;
    let integrated = 0, integrationPeak = 0;
    let beforeFit = 0, solvePeak = 0;
    let interrupt: number = Infinity;
    const work: IAutoMovieWorkObserver = {
      debit(resource, count = 1) {
        if (resource === "operations") operations += count;
        if (live >= interrupt) throw stopped;
      },
      reserve(bytes) {
        if (bytes === 37 * 8) {
          beforeFit = operations;
          solvePeak = peak;
        }
        live += bytes;
        peak = Math.max(peak, live);
        return () => {
          if (bytes === 13 * 8) {
            integrated = operations;
            integrationPeak = peak;
          }
          live -= bytes;
          assert.ok(live >= 0);
        };
      },
    };
    for (const frames of [1, 2]) {
      const request = { ...props, interval: { start: 0, end: frames / 60 } };
      operations = peak = 0;
      assert.deepEqual(ask(request, work), ask(request));
      assert.equal(integrated, frames);
      assert.equal(integrationPeak, 13 * 8);
      // One root row per knot, one cubic, its interior probes and two output curves.
      assert.equal(operations, frames + (frames + 1) + 1 + (frames - 1) + 2);
      assert.equal(peak, 8 * (37 + 14 * (frames + 1) + 21 + 28));
      assert.equal(live, 0);
    }
    const far = { ...props, led: [plate()] };
    operations = peak = 0;
    assert.deepEqual(ask(far, work), ask(far));
    assert.ok(beforeFit > 1, "even a rejected pair takes a visit");
    assert.ok(solvePeak >= 2 * 6 * 8 * 2, "two boxes and their expanded copies");
    assert.equal(live, 0);
    const touching = { ...far, start: [at(0, [0, 0.1, 0], 0, [0, -1, 0, 0, 0, 0])] };
    peak = 0;
    assert.deepEqual(ask(touching, work), ask(touching));
    const boxes: number = 2 * 6 * 8 * 2;
    // Six update numbers, six impulse numbers, two roots, shape and rotation.
    const coupled: number = boxes + (6 + 6 + 2 * 13 + 15 + 9) * 8;
    assert.ok(solvePeak >= coupled, "box tests run inside a live coupled step");
    assert.equal(live, 0);
    for (const request of [props, far, touching]) {
      interrupt = request === props ? 13 * 8 : request === far ? boxes : coupled;
      assert.throws(() => ask(request, work), (error) => error === stopped);
      assert.equal(live, 0);
    }
    interrupt = Infinity;
    operations = 0;
    const hinge = { bodies: [chain(1, 0.5, 1)], start: [swung(1, 0.5, 0)], gravity: zero, interval: props.interval };
    assert.deepEqual(ask(hinge, work), ask(hinge));
    assert.ok(operations > 0);
    assert.equal(live, 0);
  });

  test("a force peak between readings leaves an error in speed that carries into free flight", (): void => {
    const h: number = 1 / 60;
    const speed: number = 1;
    function fly(peak: number, end: number): ReturnType<typeof ask> {
      return ask({
        bodies: [crate(0, 1, [0.1, 0.1, 0.1])],
        start: [at(0, [0, 0, 0], 0, [speed, 0, 0, 0, 0, 0])],
        interval: { start: 0, end },
        gravity: zero,
        laws: [{
          type: "force", statement: 17, during: always,
          at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          in: { type: "moves", move: move([0, 0, 0]) },
          size: {
            kind: "scalar", width: 1, times: Float64Array.of(0, h, 1),
            coefficients: Float64Array.of(0, 4 / h, -4 / (h * h), 0, 0, 0, 0, 0),
          },
          force: { x: peak, y: 0, z: 0 }, moment: null,
        }],
      });
    }
    // The impulse of 4p(t/h)(1-t/h) is 2ph/3 and its centroid is at h/2.
    for (const [peak, end] of [[100, h], [0.5, 0.5]]) {
      const exact: number = speed * end + (2 * peak * h / 3) * (end - h / 2);
      const result = fly(peak, end);
      assert.ok(result.success);
      const miss: number = Math.abs(last(result.value)[0]! - exact);
      assert.ok(miss <= 0.001 || result.warnings?.some(({ kind, reason }) =>
        kind === "undecided" && reason.includes("free flight"),
      ), `unreported error of ${miss} m at ${end} s`);
    }
    for (const [peak, end] of [[0.5, h], [0, 0.5]]) {
      const result = fly(peak, end);
      assert.ok(result.success);
      assert.deepEqual(result.warnings ?? [], []);
      near(last(result.value)[0]!, speed * end + peak * h * h / 3, 0.001, "within one millimetre");
    }
  });

  test("passive contact can transfer an incoming error to a different mass", () => {
    const end = 1 / 1024;
    const interval = { start: 0, end };
    const centres = [[0, 0, 0], [2, 0, 0]];
    const start = centres.map((point, i) => at(i, point));
    const one = prepareLoose(createFindingReport("response"), {
      bodies: [crate(0, 4, [1, 1, 1]), crate(1, 1, [1, 1, 1])],
      led: [], holds: [], changes: [], laws: [], gravity: zero, interval,
      contacts: [{ ...answers(0), b: [{ body: 1, link: null, loose: null }] }],
      start,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, most: 1e9,
    });
    const { state: from } = unpackMemory(one, start);
    const span = prepareSpan(one, 0, end, from);
    assert.equal(span.meets.length, 1);
    const pieces = centres.map((point, body) => ({
      body, interval, holder: -1, ...move(point), coordinates: [], still: new Float64Array(0),
    }));
    for (const speed of [0.01, 4]) {
      const gap = { speed, turning: 0, place: 0, turn: 0, energy: 2 * speed };
      const input = { second: 0, states: from.rigids, span, drift: new Map([[0, { gap }]]) };
      const bound = boundLooseResponse(one, input, pieces);
      // The 4 kg body can move away, or strike the 1 kg body. The
      // latter then leaves with the shared speed 4v/5 for a plastic hit.
      assert.ok(bound >= (4 / 5) * speed * end / one.distance && bound < Infinity, String(bound));
      assert.equal(bound <= 1, speed === 0.01);
      const friction = span.meets.map((meet) => ({
        ...meet, rule: { ...meet.rule, friction: 1, sliding: 0.5 },
      }));
      assert.equal(boundLooseResponse(one, { ...input, span: { ...span, meets: friction } }, pieces), bound);
      const soft = span.meets.map((meet) => ({ ...meet, rule: { ...meet.rule, give: 0.01 } }));
      assert.equal(boundLooseResponse(one, { ...input, span: { ...span, meets: soft } }, pieces), Infinity);
      const driven = { body: 9, link: 0, move: { ...move([0, 0, 0]), place: curve("place", [0, 0, 0], [0, 1, 0]) } };
      // An unreferenced mover is ignored by responseFrame; a rotating carrier in span.meets cannot be bounded.
      assert.equal(boundLooseResponse({ ...one, movers: [driven] }, input, pieces), bound);
      const turningPlate = {
        ...plate(),
        move: { ...move([0, 0, 0]), attitude: curve("attitude", [0, 0, 0, 1], [0, 1, 0, 0]) },
      };
      const onTurning = prepareLoose(createFindingReport("turning-response"), {
        bodies: [crate(0, 4, [1, 1, 1])],
        led: [turningPlate], holds: [], changes: [], laws: [], gravity: zero, interval,
        contacts: [answers(0)],
        start: [at(0, [0, 1, 0])],
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, most: 1e9,
      });
      const turningStart = unpackMemory(onTurning, [at(0, [0, 1, 0])]).state;
      const turningSpan = prepareSpan(onTurning, 0, end, turningStart);
      assert.equal(
        boundLooseResponse(
          onTurning,
          { second: 0, states: turningStart.rigids, span: turningSpan, drift: new Map([[0, { gap }]]) },
          [pieces[0]!],
        ),
        Infinity,
      );
      // The endpoints agree. A cubic between them wanders by 2 mm.
      const bowed = curve("place", [2, 0, 0]);
      bowed.times[1] = end;
      bowed.coefficients[1] = 0.008 / end;
      bowed.coefficients[2] = -0.008 / (end * end);
      assert.ok(boundLooseResponse(one, input, [pieces[0], { ...pieces[1], place: bowed }]) >= 2);
    }
  });

  test("the response includes angular impulse, gravity and a force that vanishes at both ends", () => {
    const end = 1 / 128;
    const interval = { start: 0, end };
    const start = [at(0, [0, 0, 0])];
    const pieces = [{
      body: 0, interval, holder: -1, ...move([0, 0, 0]), coordinates: [], still: new Float64Array(0),
    }];
    function fraction(laws: IProps["laws"], gravity = zero, turning = 0): number {
      const one = prepareLoose(createFindingReport("energy"), {
        bodies: [crate(0, 1, [1, 1, 1])], led: [], holds: [], changes: [], contacts: [],
        laws, gravity, interval, start, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, most: 1e9,
      });
      const { state } = unpackMemory(one, start);
      const span = prepareSpan(one, 0, end, state);
      const gap = { speed: 0, turning, place: 0, turn: 0, energy: Math.sqrt(2 / 3) * turning };
      const result = boundLooseResponse(one, {
        second: 0, states: state.rigids, span, drift: new Map([[0, { gap }]]),
      }, pieces);
      assert.ok(Number.isFinite(result));
      return result;
    }
    const fall = { ...zero, y: -G };
    const axes = { type: "moves", move: move([0, 0, 0]) } as const;
    const field = fraction([{
      type: "field", on: [0], statement: 1, during: interval, even: fall, central: 0, in: axes, size: null,
    }]);
    assert.ok(field >= fraction([], fall));
    assert.ok(fraction([], fall) >= G * end ** 2 / (2 * 0.001));
    // A unit push on a 10 m arm gives 15 rad/s for a cube with I = 2/3.
    const arm = fraction([push(0, { ...zero, y: 10 }, 1, 0)]);
    assert.ok(arm >= fraction([], zero, 15));
    assert.ok(fraction([], zero, 15) >= 15 * end / (Math.PI / 1800));
    const pulse = fraction([{
      type: "force", statement: 2, during: interval, force: { ...zero, x: 1 }, moment: null, in: axes,
      at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
      size: { kind: "scalar", width: 1, times: Float64Array.of(0, end),
        coefficients: Float64Array.of(0, 4 / end, -4 / (end * end), 0) },
    }]);
    // Integral of (T - t) 4(t/T)(1 - t/T) from 0 to T.
    assert.ok(pulse >= end ** 2 / (3 * 0.001));
  });

  test("a separate endpoint bounds each reaction until a third pair closes the loop", () => {
    const interval = { start: 0, end: 1 / 128 };
    const centres = [[-2, 0, 0], [0, 0, 0], [2, 0, 0], [0, 2, 0]];
    const start = centres.map((p, i) => at(i, p, 0, [i === 3 ? 0 : 1 - i, 0, 0, 0, 0, 0]));
    const pieces = centres.map((p, body) => ({
      body, interval, holder: -1, ...move(p), coordinates: [], still: new Float64Array(0),
    }));
    const parts = centres.map((_, body) => [{ body, link: null, loose: null }]);
    for (const loop of [false, true]) {
      const one = prepareLoose(createFindingReport("chain"), {
        bodies: centres.map((_, i) => crate(i, 1, [1, 1, 1])), start, interval,
        led: [], changes: [], laws: [], holds: [], gravity: zero,
        contacts: [
          { ...answers(0), a: parts[0], b: parts[1] },
          { ...answers(0), a: parts[1], b: parts[2] },
          { ...answers(0), a: parts[0], b: parts[2], response: loop ? answers(0).response : "passes" },
          { ...answers(0), a: parts[1], b: parts[3] },
          { ...answers(0), a: [...parts[0], ...parts[2]], b: parts[3], response: "passes" },
        ],
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, most: 1e9,
      });
      const { state } = unpackMemory(one, start);
      const span = prepareSpan(one, 0, interval.end, state);
      assert.equal(span.meets.length, loop ? 4 : 3);
      const limits: number[] = [];
      const bound = boundLooseResponse(one, {
        second: 0, states: state.rigids, drift: new Map(), span,
      }, pieces, (limit) => {
        for (const { a, b } of span.meets)
          limits.push(limit(one.solids[a].part, one.solids[b].part));
      });
      assert.ok(Number.isFinite(bound));
      // Equal opposite incoming momenta leave the middle body at rest.
      // Each end needs a unit impulse even though the middle receives zero.
      assert.equal(limits.length, span.meets.length);
      for (const [index, limit] of limits.entries()) {
        const { a, b } = span.meets[index];
        const leaf = one.solids[a].part.body === 3 || one.solids[b].part.body === 3;
        if (loop && !leaf) assert.equal(limit, Infinity);
        else assert.ok(limit >= 1 && limit <= 2 * Math.SQRT2 + 1e-12);
      }
    }
  });

  test("a translating plate preserves the relative energy and the reflection impulse", () => {
    const end = 1 / 128;
    const interval = { start: 0, end };
    const ball = free(0, 1, [0.004, 0.004, 0.004], [{
      kind: "sphere", id: "ball", material: "wood", radius: 0.1, transform: { position: zero, rotation: still },
    }]);
    for (const speed of [0, 32, -32]) for (const compliance of [null, 0.001]) {
      const origin = [0, 0.101, 0];
      const start = [at(0, origin, 0, [0, speed - 1, 0, 0, 0, 0])];
      const place = curve("place", [0, 0, 0], [0, speed, 0]);
      const one = prepareLoose(createFindingReport("plate"), {
        bodies: [ball], holds: [], changes: [], laws: [], gravity: zero, interval, start,
        led: [{ ...plate(), move: { ...move([0, 0, 0]), place } }],
        contacts: [{ ...answers(0), response: { friction: 0, restitution: 1, stated: true, compliance } }],
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, most: 1e9,
      });
      const { state } = unpackMemory(one, start);
      const span = prepareSpan(one, 0, end, state);
      const input = { second: 0, span, states: state.rigids, drift: new Map(), unloaded: true };
      const track = curve("place", origin, [0, speed, 0]);
      track.times[1] = end;
      const pieces = [{
        body: 0, interval, holder: -1, ...move(origin), place: track, coordinates: [], still: new Float64Array(0),
      }];
      let limit = 0;
      const bound = boundLooseResponse(one, input, pieces, (read) => {
        const [{ a, b }] = span.meets;
        limit = read(one.solids[a].part, one.solids[b].part);
      });
      // A 1 kg ball approaches at 1 m/s in each frame. Reflection,
      // including unloading an ideal spring, changes momentum by 2 N s.
      assert.ok(limit >= 2 && limit <= 2 + 1e-12, String(limit));
      assert.ok(bound >= end / one.distance && bound < Infinity, String(bound));
      if (compliance !== null)
        assert.equal(boundLooseResponse(one, { ...input, unloaded: false }, pieces), Infinity);
      // A downward acceleration of 4 m/s² supplies at most 4T more
      // relative speed. Omitting the moving frame would miss this work.
      place.coefficients[6] = -2;
      const accelerating = boundLooseResponse(one, input, pieces);
      assert.ok(accelerating > bound && accelerating < Infinity);
    }
  });

  test("the incoming error of a force pulse survives the transition to a plate", (): void => {
    const h = 1 / 60;
    for (const peak of [0, 0.125]) {
      const result = ask({
        bodies: [crate(0, 1, [0.1, 0.1, 0.1])],
        led: [plate()], contacts: [answers(0)],
        start: [at(0, [0, 0.175, 0], 0, [0, -1, 0, 0, 0, 0])],
        interval: { start: 0, end: 6 * h }, gravity: zero,
        laws: [{
          type: "force", statement: 17, during: always,
          at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          in: { type: "moves", move: move([0, 0, 0]) },
          size: {
            kind: "scalar", width: 1, times: Float64Array.of(0, h, 1),
            coefficients: Float64Array.of(0, 4 / h, -4 / (h * h), 0, 0, 0, 0, 0),
          },
          force: { x: peak, y: 0, z: 0 }, moment: null,
        }],
      });
      assert.ok(result.success);
      const changes = result.warnings?.filter(({ reason }) => reason.includes("change of motion")) ?? [];
      assert.equal(changes.length, peak > 0 ? 1 : 0);
      if (!peak) continue;
      const [finding] = changes;
      assert.equal(finding.kind, "undecided");
      assert.ok(Array.isArray(finding.value));
      const [, , second, place, , speed, , through, fraction, impact, worst] = finding.value;
      assert.ok(impact >= second && impact <= through);
      assert.ok(worst >= 2 && worst < Infinity);
      assert.equal(through, 6 * h);
      assert.ok(fraction > 1 && fraction < Infinity);
      // The pulse ends at h, with impulse 2ph/3 and centre of action h/2.
      // The plate is reached after 75 ms. The free path samples zero at both ends.
      assert.ok(second >= h && second <= 0.075);
      assert.ok(speed >= 2 * peak * h / 3);
      assert.ok(place >= (second - h / 2) * (2 * peak * h / 3));
    }
  });

  test("the two feet of a free body give one plate their total momentum", (): void => {
    const h = 1 / 60;
    const feet = [-0.2, 0.2].map((x): IAutoMovieRigSolid => ({
      kind: "sphere", id: x < 0 ? "left" : "right", radius: 0.1, material: "wood",
      transform: { position: { ...zero, x }, rotation: still },
    }));
    const floor = plate();
    for (const opposing of [false, true]) {
      const result = ask({
        bodies: [free(0, 1, [0.004, 0.044, 0.044], feet)],
        led: opposing ? [floor, { ...floor, link: 1, move: move([0, 2, 0], Math.PI) }] : [floor],
        contacts: [answers(0)], gravity: zero, interval: { start: 0, end: 6 * h },
        start: [at(0, [0, 0.175, 0], 0, [0, -1, 0, 0, 0, 0])],
        laws: [{
          type: "force", statement: 17, during: always, moment: null, force: { ...zero, x: 0.125 },
          at: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } },
          in: { type: "moves", move: move([0, 0, 0]) },
          size: { kind: "scalar", width: 1, times: Float64Array.of(0, h, 1),
            coefficients: Float64Array.of(0, 4 / h, -4 / (h * h), 0, 0, 0, 0, 0) },
        }],
      });
      assert.ok(result.success, result.success ? "" : result.errors.map((e) => e.reason).join(" "));
      const { events, end } = result.value;
      assert.equal(events.length, 1);
      const [event] = events;
      assert.equal(event.kind, "impact");
      assert.equal(event.b?.link, 0);
      near(event.impulse.y, -1, 1e-6, "1 kg falling at 1 m/s");
      near(event.impulse.y + end[0].speeds[1], -1, 1e-6, "vertical momentum");
      near(event.point.x, 0, 0.001, "centre between both feet");
      const changes = result.warnings?.filter(({ reason }) => reason.includes("change of motion")) ?? [];
      assert.equal(changes.length, 1);
      const [finding] = changes;
      assert.equal(finding.kind, "undecided");
      assert.match(finding.reason, /Impact timing remains undecided/);
      assert.ok(Array.isArray(finding.value));
      if (opposing) {
        assert.match(finding.reason, /Opposing reactions/);
        assert.equal(finding.value.length, 9);
      } else {
        assert.equal(finding.value[9], event.second);
        assert.ok(finding.value[10] >= 3 && finding.value[10] < Infinity);
      }
    }
  });

  test("a push of one second gives a free body its momentum there and at no other second", (): void => {
    const half: readonly [number, number, number] = [0.1, 0.1, 0.1];
    const [mass, size, second, lever]: [number, number, number, number] = [2, 3, 0.2, 0.05];
    const props = { bodies: [crate(0, mass, half)], gravity: zero, laws: [push(0, { x: 0, y: -lever, z: 0 }, size, second)], start: [at(0, [0, 0, 0])] };
    const { end } = simulate(props);
    near(end[0].speeds[0], size / mass, 1e-6, "speed");
    near(end[0].places[0], (size / mass) * (0.5 - second), 1e-3, "place");
    near((end[0].speeds[5] * Math.PI) / 180, (size * lever) / momentsOf(mass, half)[2], 1e-4, "turning");
    // It belongs to the request that begins with it, and to that one alone.
    const first = simulate({ ...props, interval: { start: 0, end: second } });
    near(first.end[0].speeds[0], 0, 0, "speed before it");
    near(simulate({ ...props, start: first.end, interval: { start: second, end: 0.5 } }).end[0].speeds[0], size / mass, 1e-6, "speed of the request that goes on");
  });

  test("a free impulse changes both stored rates at the event and needs only flight work", (): void => {
    for (const frames of [8, 16]) {
      const second: number = (frames / 2 + 0.25) / 60;
      const interval = { start: 0, end: frames / 60 };
      const props = {
        interval, gravity: zero, start: [at(0, [0, 0, 0])],
        bodies: [crate(0, 2, [0.1, 0.1, 0.1])],
        laws: [push(0, zero, 3, second), push(0, zero, 1, second)],
      };
      const flight = simulate(props);
      const place = flight.pieces[0]!.place!;
      const after: number = place.times.indexOf(second);
      assert.ok(after > 0);
      const before: number = after - 1;
      const width: number = second - place.times[before]!;
      near(AutoMovieGeometryCubicPieceOperations.cubicRate(place.coefficients, 12 * before, width), 0, 1e-12, "before");
      near(AutoMovieGeometryCubicPieceOperations.cubicValue(place.coefficients, 12 * before, width), 0, 1e-12, "at impulse");
      near(place.coefficients[12 * after]!, 0, 1e-12, "position on departure");
      near(place.coefficients[12 * after + 1]!, 2, 1e-12, "after");
      near(flight.end[0]!.places[0]!, 2 * (interval.end - second), 1e-12, "distance");
      // One free body per frame, with one extra interval split at the impulse.
      const limited = ask({ ...props, most: 2_000 * (frames + 1) });
      assert.ok(limited.success);
      assert.deepEqual(limited.value, flight);
      // A timestamp rounded by one binary64 ulp belongs to the same event.
      const adjacent = simulate({
        ...props,
        laws: [props.laws[0]!, push(0, zero, 1, second + Number.EPSILON * second)],
      });
      near(adjacent.end[0]!.speeds[0]!, 2, 1e-12, "each impulse contributes once");
      // A chain of close times can reach beyond the first group's width.
      const gap: number = 3 / 4_294_967_296;
      const chain = simulate({
        ...props,
        laws: [0, 1, 2].map((i) => push(0, zero, 2, second + i * gap)),
      });
      near(chain.end[0]!.speeds[0]!, 3, 1e-12, "no lost or repeated group members");
    }
  });

  test("a push on a link behind loose joints spreads over all that hangs on it", (): void => {
    const [length, mass, size]: [number, number, number] = [0.5, 1, 0.01];
    // Alone it turns about its hinge.
    const alone = simulate({ bodies: [chain(1, length, mass)], gravity: zero, laws: [push(1, { x: 0, y: -length, z: 0 }, size, 0)], start: [swung(1, length, 0)] });
    near(turnOf(last(alone)), ((3 * size) / (mass * length)) * 0.5, 1e-4, "turn of one link");
    // At the hinge between two links: the upper one bears a third of its mass there, the lower one a quarter of its own.
    const both = simulate({ bodies: [chain(2, length, mass)], gravity: zero, laws: [push(1, { x: 0, y: -length, z: 0 }, size, 0)], start: [swung(2, length, 0)], interval: { start: 0, end: 0.1 } });
    near(turnOf(last(both)) / 0.1, size / (length * mass * (1 / 3 + 1 / 4)), 1e-3, "turning speed of the upper link");
  });

  test("a field that names one link pulls that link alone", (): void => {
    const [length, pull]: [number, number] = [0.5, 0.2];
    const field: AutoMoviePhysicsInfluencePreparing.ILaw = {
      statement: 4, type: "field", during: always, size: null, on: [0], in: { type: "moves", move: move([0, 0, 0]) }, even: { x: pull, y: 0, z: 0 }, central: 0,
    };
    const props = { bodies: [chain(1, length, 1)], gravity: zero, start: [swung(1, length, 0)], interval: { start: 0, end: 0.2 } };
    near(turnOf(last(simulate({ ...props, laws: [{ ...field, only: [{ body: 0, link: 1, solids: null }] }] }))), ((1.5 * pull) / length) * 0.02, 1e-4, "the link that it names");
    near(turnOf(last(simulate({ ...props, laws: [{ ...field, only: [{ body: 0, link: 0, solids: null }] }] }))), 0, 0, "another link");
  });

  /** A curve in straight pieces, which stands before its first and behind its last second. */
  function pieces(kind: IAutoMovieStagedCurve["kind"], times: readonly number[], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve {
    return {
      kind, width: rows[0].length as 1 | 3 | 4, times: Float64Array.from(times),
      coefficients: Float64Array.from(rows.slice(1).flatMap((row, k) => row.flatMap((value, axis) => [rows[k][axis], (value - rows[k][axis]) / (times[k + 1] - times[k]), 0, 0]))),
    };
  }
  /** Seconds at which the movements below set in and stop, both at once. */
  const [SETS, STOPS]: readonly [number, number] = [0.1, 0.4];
  /** A turn about z whose half has a tangent that grows evenly from 0 to 0.5. */
  function turning(second: number): number {
    return 2 * Math.atan((0.5 * Math.min(Math.max(second - SETS, 0), STOPS - SETS)) / (STOPS - SETS));
  }
  const turns: AutoMoviePhysicsLooseSimulation.ILed["move"] = {
    place: curve("place", [0, 0, 0]), attitude: pieces("attitude", [0, SETS, STOPS, 100], [[0, 0, 0, 1], [0, 0, 0, 1], [0, 0, 0.5, 1], [0, 0, 0.5, 1]]),
  };
  /**
   * A chain whose root is free and has a mass. Something leads its first joint, and the others are loose.
   *
   * @param first Changes the link behind that joint.
   */
  function carrying(count: number, length: number, masses: readonly [number, number], first: IBody["moves"], change: Partial<IAutoMovieRigLink> = {}, degrees: number = 0): IBody {
    const { rig } = chain(count, length, masses[1]);
    const [x, y, z]: readonly [number, number, number] = momentsOf(masses[0], [0.1, 0.1, 0.1]);
    const root: Partial<IAutoMovieRigLink> = { mass: { mass: masses[0], centre: zero, moments: { x, y, z }, products: zero } };
    const links: readonly IAutoMovieRigLink[] = rig.rig.links.map((link, k) => (k === 0 ? { ...link, ...root } : k === 1 ? { ...link, ...change } : link));
    const joints: readonly string[] = rig.rig.joints!.slice(1).map(({ id }) => id);
    return {
      body: 0, loose: count > 1 ? [0] : [], shape: [], moves: first,
      pieces: {
        body: 0, interval: { start: 0, end: 100 }, holder: -1, place: null, attitude: null,
        coordinates: Array.from({ length: count }, (_, k) => (k === 0 ? curve("scalar", [degrees]) : null)), still: new Float64Array(count),
      },
      rig: { ...rig, rig: { ...rig.rig, links, loose: count > 1 ? [{ type: "joints", id: "hangs", joints }] : [] } },
    };
  }

  test("a free body turns against a link that something moves on it, and its common centre falls as before", (): void => {
    const [length, heavy, light]: [number, number, number] = [0.4, 2, 1];
    const props = { bodies: [carrying(1, length, [heavy, light], [null, turns])], start: [at(0, [0, 0, 0])] };
    // About the common centre the root has its own inertia, and the link its own with the distance between both centres.
    const own: number = (light * length * length) / 12 + ((heavy * light) / (heavy + light)) * (length / 2) ** 2;
    const share: number = own / (momentsOf(heavy, [0.1, 0.1, 0.1])[2] + own);
    function check(places: readonly number[], second: number, what: string): void {
      const root: number = -share * turning(second);
      const way: number = (light / (heavy + light)) * (length / 2);
      const lies: number = root + turning(second);
      near(turnOf(places), root, 0.002, `turn ${what}`);
      near(places[0], -way * Math.sin(lies), 0.002, `side ${what}`);
      near(places[1], -way * (1 - Math.cos(lies)) - (G * second * second) / 2, 0.002, `height ${what}`);
    }
    const whole = simulate(props);
    check(last(whole), 0.5, "after the movement");
    near(whole.end[0].speeds[5], 0, 0.1, "it turns no longer once the link stands");
    // The movement goes on where one request ends and the next begins.
    const first = simulate({ ...props, interval: { start: 0, end: 0.25 } });
    check(last(first), 0.25, "in the middle of the movement");
    check(last(simulate({ ...props, start: first.end, interval: { start: 0.25, end: 0.5 } })), 0.5, "of the request that goes on");
  });

  test("a link that something moves and that is held in the world turns its body instead", (): void => {
    const found = last(simulate({
      bodies: [carrying(1, 0.4, [2, 1], [null, turns])], start: [at(0, [0, 0, 0])], led: [{ body: 9, link: 0, solid: null, material: null, move: move([0, 0, 0]) }],
      holds: [{
        statement: 3, during: always, turns: true, breaks: null, directions: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
        a: { type: "link", body: 0, link: 1, at: { position: zero, rotation: still } }, b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } },
      }],
    }));
    near(turnOf(found), -turning(0.5), 0.002, "turn");
    for (const axis of [0, 1]) near(found[axis], 0, 0.0015, "the hinge stays where it is held");
  });

  test("a link that something moves strikes with its own speed and with the mass of its whole body", (): void => {
    const [heavy, light, other, speed, share, radius]: readonly number[] = [2, 1, 1.5, 1.5, 0.5, 0.05];
    const sphere: IAutoMovieRigSolid = { kind: "sphere", id: "tip", material: "wood", radius, transform: { position: zero, rotation: still } };
    const slides: AutoMoviePhysicsLooseSimulation.ILed["move"] = {
      place: pieces("place", [0, SETS, 100], [[0, 0, 0], [0, 0, 0], [speed * (100 - SETS), 0, 0]]), attitude: curve("attitude", about(0)),
    };
    const inertia: number = 0.4 * light * radius * radius;
    const body: IBody = carrying(1, 0.4, [heavy, light], [null, slides], { solids: [sphere], mass: { mass: light, centre: zero, moments: { x: inertia, y: inertia, z: inertia }, products: zero } });
    const contact: AutoMoviePhysicsLooseSimulation.IContact = { ...answers(0, share), b: [{ body: 1, link: null, loose: null }] };
    // In the world the link has what its slide gives it less what it gives its root.
    const [whole, comes, gap]: [number, number, number] = [heavy + light, (speed * heavy) / (heavy + light), 0.1];
    const found = simulate({
      bodies: [body, free(1, other, [inertia, inertia, inertia], [sphere])], contacts: [contact], gravity: zero, start: [at(0, [0, 0, 0]), at(1, [2 * radius + gap, 0, 0])],
    });
    const impulse: number = ((1 + share) * comes) / (1 / whole + 1 / other);
    const strikes: number = SETS + gap / comes;
    const [event] = found.events;
    assert.deepEqual([event.kind, event.a.body, event.a.link], ["impact", 0, 1]);
    near(event.second, strikes, 0.001, "second of the impact");
    near(event.impulse.x, impulse, 0.01, "what the other body receives");
    near(event.normal!.x, 1, 1e-9, "from the link to the other body");
    near(event.speed!, comes, 0.005, "speed before the impact");
    near(found.end[1].speeds[0], impulse / other, 0.005, "speed of the other body");
    near(last(found, 1)[0], 2 * radius + gap + (impulse / other) * (0.5 - strikes), 0.002, "place of the other body");
    near(last(found)[0], (-light / whole) * speed * (0.5 - SETS) - (impulse / whole) * (0.5 - strikes), 0.002, "place of the root");
  });

  test("a loose link behind one that something moves hangs together with it, and nothing is won or lost", (): void => {
    const [length, heavy, light]: [number, number, number] = [0.4, 2, 1];
    const hanging: IState = { part: { body: 0, link: null, loose: 0 }, places: Float64Array.of(0, -length, 0, ...about(0)), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) };
    const { end } = simulate({ bodies: [carrying(2, length, [heavy, light], [null, turns, null])], gravity: zero, start: [at(0, [0, 0, 0]), hanging] });
    const [root, tail] = [end.find(({ part }) => part.loose === null)!, end.find(({ part }) => part.loose === 0)!];
    const inertia: number = (light * length * length) / 12;
    /** Place, speed, turn and turning speed of a frame. The led link stands on its root at the end. */
    function read({ places, speeds }: IState, turn: number): readonly number[] {
      return [places[0], places[1], speeds[0], speeds[1], turnOf([...places]) + turn, (speeds[5] * Math.PI) / 180];
    }
    const [own, led, loose] = [read(root, 0), read(root, turning(0.5)), read(tail, 0)];
    near(loose[0], led[0] + length * Math.sin(led[4]), 0.0015, "side of the loose joint");
    near(loose[1], led[1] - length * Math.cos(led[4]), 0.0015, "height of the loose joint");
    assert.ok(Math.abs(loose[4]) > 0.02, "the loose link is moved along");
    let [side, height, turned]: [number, number, number] = [0, 0, 0];
    for (const [[x, y, u, v, turn, spin], mass, down, about] of [[own, heavy, 0, momentsOf(heavy, [0.1, 0.1, 0.1])[2]], [led, light, length / 2, inertia], [loose, light, length / 2, inertia]] as const) {
      const [a, b]: [number, number] = [down * Math.sin(turn), -down * Math.cos(turn)];
      side += mass * (x + a);
      height += mass * (y + b);
      turned += about * spin + mass * ((x + a) * (v + spin * a) - (y + b) * (u - spin * b));
    }
    near(side / (heavy + 2 * light), 0, 0.001, "side of the common centre");
    near(height / (heavy + 2 * light), (-2 * light * length) / (heavy + 2 * light), 0.001, "height of the common centre");
    near(turned, 0, 0.001, "moment of momentum");
  });

  test("a link whose movement is not given stands as at the begin, which is told", (): void => {
    const [degrees, start] = [30, [at(0, [0, 0, 0], 0, [0, 0, 0, 0, 0, 90])]];
    const stands = simulate({ bodies: [carrying(1, 0.4, [2, 1], [null, move([0, 0, 0], (degrees * Math.PI) / 180)], {}, degrees)], start });
    const found = told({ bodies: [carrying(1, 0.4, [2, 1], undefined, {}, degrees)], start }, ["reference"]);
    last(found).forEach((value, at) => near(value, last(stands)[at], 1e-9, `number ${at}`));
  });

  /** What holds the first body in the world or on another one, by some of the six numbers between them. */
  function hold(rows: NonNullable<AutoMoviePhysicsLooseSimulation.IHold["rows"]>, change: Partial<AutoMoviePhysicsLooseSimulation.IHold> = {}): AutoMoviePhysicsLooseSimulation.IHold {
    return {
      statement: 3, during: always, turns: false, breaks: null, directions: new Float64Array(0), rows,
      a: { type: "link", body: 0, link: 0, at: { position: zero, rotation: still } }, b: { type: "link", body: 9, link: 0, at: { position: zero, rotation: still } }, ...change,
    };
  }
  type IRow = AutoMoviePhysicsLooseSimulation.IRow;
  function fix(axis: IRow["axis"], value: number = 0, rate: number = 0): IRow {
    return { axis, least: curve("scalar", [value], [rate]), most: curve("scalar", [value], [rate]) };
  }
  /** Something that stands in the world, turned about z, and touches nothing. */
  function stand(angle: number = 0): AutoMoviePhysicsLooseSimulation.ILed {
    return { body: 9, link: 0, solid: null, material: null, move: move([0, 0, 0], angle) };
  }

  test("a body that is held at a place and about two axes swings about the third one", (): void => {
    const [half, arm, angle]: [readonly [number, number, number], number, number] = [[0.1, 0.05, 0.1], 0.4, 0.8];
    const mass: number = 2;
    const found = last(simulate({
      bodies: [crate(0, mass, half)], led: [stand()], start: [at(0, [arm * Math.sin(angle), -arm * Math.cos(angle), 0], angle)],
      holds: [hold([fix(0), fix(1), fix(2), fix(3), fix(4)], { a: { type: "link", body: 0, link: 0, at: { position: { x: 0, y: arm, z: 0 }, rotation: still } } })],
    }));
    const inertia: number = momentsOf(mass, half)[2] + mass * arm * arm;
    const [turn] = follow(([own, speed]) => [speed, (-mass * G * arm * Math.sin(own)) / inertia], [angle, 0], 0.5);
    near(turnOf(found), turn, 0.004, "turn");
    near(found[0], arm * Math.sin(turn), 0.002, "side");
    near(found[1], -arm * Math.cos(turn), 0.002, "height");
  });

  test("a body that may only go along one axis of what holds it slides down there", (): void => {
    const tilt: number = 0.6;
    const found = last(simulate({ bodies: [crate(0, 2, [0.1, 0.1, 0.1])], led: [stand(tilt)], start: [at(0, [0, 0, 0], tilt)], holds: [hold([1, 2, 3, 4, 5].map((axis) => fix(axis as IRow["axis"])))] }));
    const way: number = (G * Math.sin(tilt) * 0.25) / 2;
    near(found[0], -way * Math.cos(tilt), 0.001, "side");
    near(found[1], -way * Math.sin(tilt), 0.001, "height");
    near(turnOf(found), tilt, 0.001, "it does not turn");
  });

  test("two bodies on a common slide keep their moment of momentum while they part", (): void => {
    const [mass, half, radius, spin, parts]: [number, readonly [number, number, number], number, number, number] = [1, [0.05, 0.05, 0.05], 0.1, 3, 0.4];
    const inertia: number = momentsOf(mass, half)[2];
    const degrees: number = (spin * 180) / Math.PI;
    const { end } = simulate({
      bodies: [crate(0, mass, half), crate(1, mass, half)], gravity: zero,
      start: [at(0, [radius, 0, 0], 0, [parts, radius * spin, 0, 0, 0, degrees]), at(1, [-radius, 0, 0], 0, [-parts, -radius * spin, 0, 0, 0, degrees])],
      holds: [hold([1, 2, 3, 4, 5].map((axis) => fix(axis as IRow["axis"])), { b: { type: "link", body: 1, link: 0, at: { position: zero, rotation: still } } })],
    });
    const turned: number = end.reduce((sum, { places, speeds }) => sum + mass * (places[0] * speeds[1] - places[1] * speeds[0]) + (inertia * speeds[5] * Math.PI) / 180, 0);
    const begun: number = 2 * (inertia + mass * radius * radius) * spin;
    near(turned, begun, 0.01 * begun, "moment of momentum");
    // The common turn slows down as the two go apart: r'' = r w², with w from the moment that stays.
    const [apart] = follow(([own, speed]) => [speed, own * (begun / 2 / (inertia + mass * own * own)) ** 2], [radius, parts], 0.5);
    for (const { places } of end) near(Math.hypot(places[0], places[1]), apart, 0.003, "way from the middle");
  });

  test("a number that changes over time leads what is held, and passes its speed on in an impact", (): void => {
    const [rate, spin]: [number, number] = [0.6, 40];
    const rows: readonly IRow[] = [fix(0, 0, rate), fix(1), fix(2), fix(3), fix(4)];
    const start = [at(0, [0, 0, 0], 0, [rate, 0, 0, 0, 0, spin])];
    const led = simulate({ bodies: [crate(0, 1, [0.1, 0.1, 0.1])], led: [stand()], start, holds: [hold([...rows, fix(5, 0, spin)])] });
    near(last(led)[0], rate * 0.5, 0.001, "way");
    near(last(led)[1], 0, 0.001, "height");
    near(turnOf(last(led)), (spin * 0.5 * Math.PI) / 180, 0.002, "turn");
    // What leads the first one goes on as before, so the other takes twice its speed.
    const [radius, gap, share]: [number, number, number] = [0.05, 0.1, 1];
    const sphere: IAutoMovieRigSolid = { kind: "sphere", id: "ball", material: "wood", radius, transform: { position: zero, rotation: still } };
    const struck = simulate({
      bodies: [free(0, 1, [0.001, 0.001, 0.001], [sphere]), free(1, 3, [0.003, 0.003, 0.003], [sphere])], led: [stand()], gravity: zero,
      start: [at(0, [0, 0, 0], 0, [rate, 0, 0, 0, 0, 0]), at(1, [2 * radius + gap, 0, 0])], holds: [hold([...rows, fix(5)])],
      contacts: [{ ...answers(0, share), b: [{ body: 1, link: null, loose: null }] }],
    });
    near(struck.end[1].speeds[0], (1 + share) * rate, 0.005, "speed of what is struck");
    near(struck.end[0].speeds[0], rate, 0.005, "speed of what strikes");
  });

  test("a bound stops what comes to it from either side and lets it go within", (): void => {
    const [least, most]: [number, number] = [-0.2, 0.1];
    const between: IRow = { axis: 1, least: curve("scalar", [least]), most: curve("scalar", [most]) };
    const others: readonly IRow[] = [fix(0), fix(2), fix(3), fix(4), fix(5)];
    function run(rows: readonly IRow[], down: number, seconds: number): number {
      return last(simulate({
        bodies: [crate(0, 1, [0.1, 0.1, 0.1])], led: [stand()], gravity: { x: 0, y: -down, z: 0 }, start: [at(0, [0, 0, 0])], holds: [hold(rows)], interval: { start: 0, end: seconds },
      }))[1];
    }
    near(run([between, ...others], G, 0.1), (-G * 0.01) / 2, 0.001, "free between both");
    near(run([between, ...others], G, 1), least, 0.002, "at the least value");
    near(run([between, ...others], -G, 1), most, 0.002, "at the greatest value");
    near(run([{ ...between, least: null }, ...others], G, 0.3), (-G * 0.09) / 2, 0.001, "without a least value");
  });

  test("an attitude that is held alone leaves the place free", (): void => {
    const found = last(simulate({ bodies: [crate(0, 1, [0.1, 0.1, 0.1])], led: [stand()], start: [at(0, [0, 0, 0], 0.5, [0.3, 0, 0, 0, 0, 0])], holds: [hold([fix(3), fix(4), fix(5, (0.5 * 180) / Math.PI)])] }));
    near(found[0], 0.15, 0.001, "side");
    near(found[1], (-G * 0.25) / 2, 0.001, "height");
    near(turnOf(found), 0.5, 0.001, "turn");
  });

  test("three links whose last one ends on the root swing as the parallelogram that they form", (): void => {
    const [length, angle]: [number, number] = [0.4, 0.6];
    const plain: IBody = chain(3, length, 1);
    const couplings: readonly IAutoMovieResolvedRig.ICoupling[] = [{
      type: "loop", hold: { turnZ: { type: "open" } },
      a: { link: 0, transform: { position: { x: length, y: 0, z: 0 }, rotation: still } }, b: { link: 3, transform: { position: { x: 0, y: -length, z: 0 }, rotation: still } },
    }];
    const [x, y]: [number, number] = [length * Math.sin(angle), -length * Math.cos(angle)];
    const start: IState = {
      ...swung(3, length, angle), places: Float64Array.of(0, 0, 0, ...about(angle), x, y, 0, ...about(Math.PI / 2), x + length, y, 0, ...about(Math.PI + angle)),
    };
    const { end, loads } = simulate({ bodies: [{ ...plain, rig: { ...plain.rig, couplings } }], start: [start] });
    // Two links turn about their ends with m l² / 3 each, and the one between them goes along with its whole mass.
    const [turn] = follow(([own, speed]) => [speed, (-6 / 5) * (G / length) * Math.sin(own)], [angle, 0], 0.5);
    const [first, middle] = [turnOf([...end[0].places]), turnOf([...end[0].places], 1)];
    near(first, turn, 0.004, "turn of the first link");
    near(middle, Math.PI / 2, 0.003, "the middle one stays level");
    // What the hold of the loop gives to the root it takes from the last link, so the body as a whole gets nothing.
    const sums: Float64Array = new Float64Array(3);
    for (const { force: { coefficients } } of loads) for (const axis of [0, 1, 2]) sums[axis] += coefficients[coefficients.length - 12 + 4 * axis];
    assert.ok(loads.length > 0);
    for (const sum of sums) near(sum, 0, 1e-9, "force on the whole body");
  });

  /** The same body whose joint bears no more than stated. */
  function weak(body: IBody, joint: number, breaks: IAutoMovieRigBreaking): IBody {
    return { ...body, rig: { ...body.rig, rig: { ...body.rig.rig, joints: body.rig.rig.joints!.map((one, k) => (k === joint ? { ...one, breaks } : one)) } } };
  }

  test("a link whose joint bears too little comes off with its place and its speeds, and stays off", (): void => {
    // A rod that turns about its end pulls with m w² l / 2.
    const [length, turning]: [number, number] = [0.4, 10];
    const spun: IState = { ...swung(1, length, 0), speeds: Float64Array.of(0, 0, 0, 0, 0, (turning * 180) / Math.PI) };
    const pull: number = (turning * turning * length) / 2;
    const props = { gravity: zero, start: [spun] };
    assert.deepEqual(simulate({ ...props, bodies: [weak(chain(1, length, 1), 0, { force: 1.1 * pull })] }).events, [], "it bears that pull");
    const bodies = [weak(chain(1, length, 1), 0, { force: 0.9 * pull })];
    const found = simulate({ ...props, bodies });
    assert.deepEqual(found.events.map(({ kind, a, b }) => [kind, a.link, b?.link]), [["parted", 1, 0]]);
    const [{ second }] = found.events;
    const [from, to]: [number, number] = [turning * second, turning * 0.5];
    const [way, half]: [number, number] = [(turning * length * (0.5 - second)) / 2, length / 2];
    // Its middle goes straight on while it turns as before.
    near(last(found)[0], half * Math.sin(from) + way * Math.cos(from) - half * Math.sin(to), 0.005, "side");
    near(last(found)[1], -half * Math.cos(from) + way * Math.sin(from) + half * Math.cos(to), 0.005, "height");
    near(found.end[0].speeds[5], spun.speeds[5], 1, "turning speed");
    assert.deepEqual(found.pieces[0].parted?.map(({ link }) => link), [1]);
    assert.deepEqual(found.end[0].parted?.map(({ link }) => link), [1]);
    const first = simulate({ ...props, bodies, interval: { start: 0, end: 0.25 } });
    const rest = simulate({ ...props, bodies, start: first.end, interval: { start: 0.25, end: 0.5 } });
    assert.deepEqual(rest.events, []);
    for (const k of [0, 1]) near(last(rest)[k], last(found)[k], 0.001, "a request that goes on");
  });

  test("what hangs on a link that comes off goes along with it, and what carried it stays", (): void => {
    // The third joint bears one rod, the second one two and the first one three.
    const bodies = [weak(chain(3, 0.3, 1), 1, { force: 1.5 * G })];
    const found = simulate({ bodies, start: [swung(3, 0.3, 0)] });
    assert.deepEqual(found.events.map(({ kind, a, b }) => [kind, a.link, b?.link]), [["parted", 2, 1]]);
    const fallen: number = (G * (0.5 - found.events[0].second) ** 2) / 2;
    const places = last(found);
    for (const [link, height] of [0, -0.3 - fallen, -0.6 - fallen].entries()) near(places[7 * link + 1], height, 0.002, `height of link ${link + 1}`);
  });

  test("a joint is held to its played motion as far as its strength reaches", (): void => {
    // A level rod asks for m g l / 2 about its end.
    const [length, mass]: [number, number] = [0.4, 1];
    const weight: number = (mass * G * length) / 2;
    const start = [swung(1, length, Math.PI / 2)];
    function driven(strength: number): AutoMoviePhysicsLooseSimulation.IDrive {
      return { body: 0, coordinate: 0, during: always, wanted: curve("scalar", [90]), raising: strength, lowering: strength, yields: null };
    }
    const bodies = [chain(1, length, mass)];
    near(turnOf(last(simulate({ bodies, start, drives: [driven(2 * weight)] }))), Math.PI / 2, 0.003, "strong enough");
    near(turnOf(last(told({ bodies, start, drives: [driven(Infinity)] }, ["missing"]))), Math.PI / 2, 0.003, "without a stated strength");
    const seconds: number = 0.3;
    const weak = told({ bodies, start, drives: [driven(weight / 2)], interval: { start: 0, end: seconds } }, ["missed"]);
    const inertia: number = (mass * length * length) / 3;
    const [turn] = follow(([own, speed]) => [speed, (weight / 2 - weight * Math.sin(own)) / inertia], [Math.PI / 2, 0], seconds);
    near(turnOf(last(weak)), turn, 0.02, "it sinks against what is left of its strength");
    const [stiffness, damping]: [number, number] = [20, 5];
    const sprung = simulate({ bodies, start, drives: [{ ...driven(1000), yields: { stiffness, damping } }], interval: { start: 0, end: 3 } });
    let own: number = Math.PI / 2;
    for (let round: number = 0; round < 50; ++round) own = Math.PI / 2 - (weight * Math.sin(own)) / stiffness;
    near(turnOf(last(sprung)), own, 0.005, "it hangs lower by its spring");
  });

  test("a loop that bears too little opens for good and leaves the links to their joints", (): void => {
    const length: number = 0.4;
    const plain: IBody = chain(1, length, 1);
    const level: IState = swung(1, length, Math.PI / 2);
    // A level rod that hangs on both ends pulls with half of its weight at each.
    function hung(force: number): IBody {
      const couplings: readonly IAutoMovieResolvedRig.ICoupling[] = [{
        type: "loop", hold: { turnZ: { type: "open" } },
        a: { link: 0, transform: { position: { x: length, y: 0, z: 0 }, rotation: still } }, b: { link: 1, transform: { position: { x: 0, y: -length, z: 0 }, rotation: still } },
      }];
      const declared: IAutoMovieRigCouplingLoop = { type: "loop", id: "pin", a: "root", b: "link1", hold: { turnZ: { type: "open" } }, breaks: { force } };
      return { ...plain, rig: { ...plain.rig, couplings, rig: { ...plain.rig.rig, couplings: [declared] } } };
    }
    near(turnOf(last(simulate({ bodies: [hung(0.75 * G)], start: [level] }))), Math.PI / 2, 0.003, "it bears half of the weight");
    const bodies = [hung(0.25 * G)];
    const first = simulate({ bodies, start: [level], interval: { start: 0, end: 0.1 } });
    assert.deepEqual(first.end[0].opened, [0]);
    const rest = simulate({ bodies, start: first.end, interval: { start: 0.1, end: 0.3 } });
    const [turn] = follow(([own, speed]) => [speed, ((-3 / 2) * G * Math.sin(own)) / length], [Math.PI / 2, 0], 0.3);
    near(turnOf(last(rest)), turn, 0.05, "it swings down");
  });

  test("a request that goes on gives the bits of one long request", (): void => {
    const props = { bodies: [crate(0, 1, [0.1, 0.05, 0.1])], led: [plate()], contacts: [answers(0.5)] };
    const start = [at(0, [0, 0.12, 0], 0.2, [0.5, 0, 0, 0, 0, 0])];
    const whole = simulate({ ...props, start });
    const first = simulate({ ...props, start, interval: { start: 0, end: 0.25 } });
    const second = simulate({ ...props, start: first.end, interval: { start: 0.25, end: 0.5 } });
    assert.deepEqual(second.end, whole.end);
    assert.deepEqual(simulate({ ...props, start }), whole);
  });

  test("what is wrong is told beside what is played", (): void => {
    const body = crate(0, 1, [0.1, 0.1, 0.1]);
    const start = [at(0, [0, 0.3, 0])];
    const falls: number = (G * 0.25) / 2;
    near(last(told({ bodies: [body] }, ["missing", "undecided"], "nothing tells where a free body begins"))[1], -falls, 0.001, "it falls from the origin");
    near(last(simulate({ bodies: [{ ...body, shape: [] }], start }))[1], 0.3 - falls, 0.001, "its links tell how its mass lies");
    near(last(told({ bodies: [{ ...body, rig: resolve([{ id: "root", mass: null, solids: [] }]) }], start }, ["missing"], "a link of unknown mass"))[1], 0.3 - falls, 0.001, "it falls without a mass that is known");
    near(last(told({ bodies: [body], led: [plate(0, null)], start }, ["missing"], "an unknown material"))[1], 0.1, 0.002, "it lies on what nobody knows");
    near(last(told({ bodies: [body], led: [plate()], start: [at(0, [0, 0.05, 0])] }, ["conflict"], "an overlap at the begin"))[1], 0.05, 0.002, "it stays where it was laid");
    told({ bodies: [body], led: [plate()], start: [{ ...start[0], speeds: new Float64Array(3) }] }, ["conflict", "range"], "too few speeds, and in the plate at the origin");
    near(last(told({ bodies: [body], led: [plate()], start, most: 10 }, ["undecided"], "too few operations"))[1], 0.3, 1e-9, "it stands");
    const swinging = { start: [swung(1, 0.5, 0.5)] };
    assert.deepEqual(last(told({ ...swinging, bodies: [chain(1, 0.5, 1, { friction: undefined })] }, ["missing"], "an unknown friction")), last(simulate({ ...swinging, bodies: [chain(1, 0.5, 1)] })), "it swings without friction");
  });

  test("keeps a tangentially released rotating sphere within caller distance tolerance after separating from a swinging arm (#8853)", (): void => {
    const radius: number = 0.05;
    const reach: number = 1.05;
    const mass: number = 0.5;
    const inertia: number = 0.4 * mass * radius * radius;
    const s2: number = Math.SQRT1_2;
    const vy0: number = reach * Math.SQRT2 * Math.PI;
    const vz0: number = -reach * Math.SQRT2 * Math.PI;
    const y0: number = 1 + reach * s2;
    const z0: number = reach * s2;
    const sphere: IAutoMovieRigSolid = { kind: "sphere", id: "ball", material: "wood", radius, transform: { position: zero, rotation: still } };
    const start: readonly IState[] = [{
      part: { body: 0, link: null, loose: null },
      places: Float64Array.of(0, y0, z0, -0.2705980500730985, -0.2705980500730985, -0.6532814824381883, 0.6532814824381883),
      speeds: Float64Array.of(0, vy0, vz0, -360, 0, 0),
      rest: null,
      memory: new Float64Array(0),
    }];
    // Led arm solid starts touching the sphere at t = 0.125 s and recedes radially,
    // exercising initial near-pair stepping followed by analytical free flight.
    const armCurve = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[] = []): IAutoMovieStagedCurve => ({
      kind,
      width: values.length as 1 | 3 | 4,
      times: Float64Array.of(0.125, 100),
      coefficients: Float64Array.from(values.flatMap((value, k) => [value, rates[k] ?? 0, 0, 0])),
    });
    const arm: AutoMoviePhysicsLooseSimulation.ILed = {
      body: 9,
      link: 0,
      material: wood,
      solid: { kind: "box", id: "beam", material: "wood", halfExtents: { x: 0.02, y: 0.02, z: 0.5 }, transform: { position: zero, rotation: still } },
      move: {
        place: armCurve("place", [0, 1 + 0.5 * s2, 0.5 * s2], [0, -s2, -s2]),
        attitude: armCurve("attitude", [Math.sin(-Math.PI / 8), 0, 0, Math.cos(-Math.PI / 8)]),
      },
    };
    const tolerance = { distance: 1e-5, angle: 1e-3, time: 1e-4 };
    const found = simulate({
      bodies: [free(0, mass, [inertia, inertia, inertia], [sphere])],
      led: [arm],
      contacts: [answers(0.5, 0)],
      gravity: { x: 0, y: -G, z: 0 },
      tolerance,
      interval: { start: 0.125, end: 0.25 },
      start,
    });
    assert.equal(found.events.length, 0);
    const tangent: number = 1 + reach * s2 * (1 + Math.PI / 4);
    const expectedY: number = tangent - G / 128;
    const expectedZ: number = reach * s2 * (1 - Math.PI / 4);
    near(last(found)[1], expectedY, tolerance.distance, "ballistic height at 0.25 s");
    near(last(found)[2], expectedZ, tolerance.distance, "ballistic horizontal reach at 0.25 s");
    const speed = found.end[0]!.speeds;
    near(speed[1]!, vy0 - G / 8, tolerance.distance / 0.125, "vertical impulse from gravity");
    near(speed[2]!, vz0, tolerance.distance / 0.125, "no horizontal impulse");
    near(speed[3]!, -360, tolerance.angle / 0.125, "no torque after release");
  });
});

import type {
  AutoMovieStagingFindingKind,
  IAutoMovieResolvedRig,
  IAutoMovieRigAxis,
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
import { createState } from "../internal/loose-simulation/createState";
import { followGaps } from "../internal/loose-simulation/followGaps";
import { followMeets } from "../internal/loose-simulation/followMeets";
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
import { turnMarks } from "../internal/loose-simulation/turnMarks";
import { unpackMemory } from "../internal/loose-simulation/unpackMemory";
import { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

type IProps = AutoMoviePhysicsLooseSimulation.IProps;
type IBody = AutoMoviePhysicsLooseSimulation.IBody;
type ISimulated = AutoMoviePhysicsLooseSimulation.ISimulated;
type IState = AutoMoviePhysicsLooseSimulation.IState;

describe("Rigid loose-simulation contracts, work guards and continuation", (): void => {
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
  function told(props: Pick<IProps, "bodies"> & Partial<IProps>, kinds: readonly AutoMovieStagingFindingKind[], what: string = kinds.join()): ISimulated {
    const read = ask(props);
    const all = [...(read.success ? [] : read.errors), ...(read.warnings ?? [])];
    assert.deepEqual([...new Set(all.map(({ kind }) => kind))].sort(), [...kinds].sort(), `${what}: ${all.map(({ reason }) => reason).join(" ")}`);
    assert.equal(read.success, kinds.every((kind) => kind === "missing"), what);
    return read.value;
  }
  function last({ end }: ISimulated, part: number = 0): readonly number[] {
    return [...end[part].places];
  }
  function turnOf(places: readonly number[], link: number = 0): number {
    return 2 * Math.atan2(places[7 * link + 5], places[7 * link + 6]);
  }
  function near(found: number, wanted: number, most: number, what: string): void {
    assert.ok(Math.abs(found - wanted) <= most, `${what}: ${found} instead of ${wanted}`);
  }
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
    const rounds = stepped === 0 ? 0 : (work - 2_000 * pieces) / (layout.work + 2_000 * stepped);
    if (!stepped && !one.meshes && !span.meets.length) assert.equal(work, 2_000 * pieces);
    return {
      one, frame, state, begins, reduced, end: packMemory(one, frame.state, interval.end),
      counts: { admitted, stepped, pieces, work, rounds, parentReads, pairs: span.meets.length,
        steps: stepped ? frame.steps.length : 0, elimination: rounds * layout.work },
    };
  }

  test("a body in the air follows its parabola and is stored within the tolerance", (): void => {
    const found = simulate({ bodies: [crate(0, 2, [0.1, 0.1, 0.1])], start: [at(0, [0, 5, 0], 0, [1, 2, 0, 0, 0, 0])] });
    near(last(found)[0], 0.5, 1e-3, "way");
    near(last(found)[1], 5 + 2 * 0.5 - (G * 0.25) / 2, 1e-3, "height");
    const { place, attitude } = found.pieces[0];
    assert.ok(place && attitude);
    assert.equal(place.times.length, 2);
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
    const moved = miss(curve("scalar", [90]));
    assert.ok(moved >= Math.SQRT2 && moved <= Math.SQRT2 + 0.04);
    assert.equal(miss(null), Infinity);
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

  test("a request that goes on gives the bits of one long request", (): void => {
    const props = { bodies: [crate(0, 1, [0.1, 0.05, 0.1])], led: [plate()], contacts: [answers(0.5)] };
    const start = [at(0, [0, 0.12, 0], 0.2, [0.5, 0, 0, 0, 0, 0])];
    const whole = simulate({ ...props, start, interval: { start: 0, end: 0.25 } });
    const first = simulate({ ...props, start, interval: { start: 0, end: 0.125 } });
    const second = simulate({ ...props, start: first.end, interval: { start: 0.125, end: 0.25 } });
    assert.deepEqual(second.end, whole.end);
    assert.deepEqual(simulate({ ...props, start, interval: { start: 0, end: 0.25 } }), whole);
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

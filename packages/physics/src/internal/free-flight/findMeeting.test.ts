import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { prepareClearanceReader } from "../clearance/prepareClearanceReader";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { cutWay } from "./cutWay";
import { findMeeting } from "./findMeeting";
import { holdRoot } from "./holdRoot";
import { prepareArc } from "./prepareArc";
import { prepareFlightBody } from "./prepareFlightBody";
import { prepareFlightCase } from "./prepareFlightCase";
import { prepareFlightSweep } from "./prepareFlightSweep";
import { pushBody } from "./pushBody";
import { readGap } from "./readGap";
import { readPull } from "./readPull";
import { rideSolid } from "./rideSolid";
import { rollOnLevel } from "./rollOnLevel";
import { slowFlight } from "./slowFlight";
import { solveDense } from "./solveDense";
import { walkFlight } from "./walkFlight";
import { writeFlightPieces } from "./writeFlightPieces";
import { writeRoot } from "./writeRoot";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { x: 0, y: 0, z: 0, w: 1 };

function makeLine(
  kind: "place" | "attitude",
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 10),
    coefficients: Float64Array.from(
      values.flatMap((value) => [value, 0, 0, 0]),
    ),
  };
}

function makeBall(radius: number, mass: number): AutoMoviePhysicsFlight.IBody {
  const inertia: number = 0.4 * mass * radius * radius;
  return {
    body: 0,
    mass,
    solids: [
      {
        kind: "sphere",
        id: "ball",
        material: "rubber",
        radius,
        transform: { position: ZERO, rotation: STILL },
      },
    ],
    shape: [
      {
        second: 0,
        centre: ZERO,
        inertia: Float64Array.of(inertia, inertia, inertia, 0, 0, 0),
        inner: ZERO,
      },
    ],
  };
}

function makePlate(
  position: IAutoMovieVector3,
  halfExtents: IAutoMovieVector3,
  place: IAutoMovieStagedCurve = makeLine("place", [0, 0, 0]),
): AutoMoviePhysicsFlight.ISolid {
  const solid: IAutoMovieRigSolid = {
    kind: "box",
    id: "plate",
    material: "stone",
    halfExtents,
    transform: { position, rotation: STILL },
  };
  return {
    body: 1,
    link: 0,
    keeps: true,
    rolling: 0,
    resists: null,
    response: { friction: 0, restitution: 0.5, stated: true, compliance: null },
    solid,
    place,
    attitude: makeLine("attitude", [0, 0, 0, 1]),
  };
}

describe("free-flight optimization guards (R11, W29, W48)", (): void => {
  test("a ride spends the jerk allowance only on eligible position cuts", () => {
    const body = prepareFlightBody(makeBall(0.1, 1));
    // One second makes Jh³ exactly J. Conservative acceleration alone
    // requires several pieces even at the largest distance below.
    const way: IFlightWay = {
      start: 0, end: 1, knots: [], step: Infinity,
      read: (_second, out) => { out[6] = 1; },
      pace: () => ({ speed: 2, acceleration: 4, turning: 0, twist: 0 }),
      offsetJerk: () => 1,
    };
    const distance = 1 / 8;
    const below = AutoMovieGeometryMath.adjacentFloat64(distance, false);
    const above = AutoMovieGeometryMath.adjacentFloat64(distance, true);
    assert.ok(cutWay(body, way, below, 1).length > 2);
    for (const d of [distance, above]) assert.deepEqual(cutWay(body, way, d, 1), [0, 1]);
    for (const jerk of [Infinity, NaN])
      assert.ok(cutWay(body, { ...way, offsetJerk: () => jerk }, distance, 1).length > 2);
    const guarded = { ...way, offsetJerk: (): never => assert.fail("ineligible ride") };
    const changing = { ...body, firm: false, stands: () => false, boundCentre: () => ({ speed: 1, acceleration: 1 }) };
    assert.ok(cutWay(changing, guarded, distance, 1).length > 2);
    const offset = { ...body, read: (_second: number, out: Float64Array) => { out[0] = 1; } };
    assert.ok(cutWay(offset, guarded, distance, 1).length > 2);
    const rate = { ...guarded, pace: () => ({ ...way.pace!(0, 1), rateError: 1 }) };
    assert.ok(cutWay(body, rate, distance, 1).length > 2);
    const turning = { ...way, pace: () => ({ ...way.pace!(0, 1), twist: 1 }) };
    assert.ok(cutWay(body, turning, distance, 0.01).length > 2);
    assert.equal(cutWay(body, { ...way, step: PICTURE }, distance, 1).length, 61);
    assert.deepEqual(cutWay(body, { ...way, knots: [0.5] }, distance, 1), [0, 0.5, 1]);
  });

  test("a ride checks the fourth derivative on both sides of the angular allowance", () => {
    const body = prepareFlightBody(makeBall(0.1, 1));
    const angle = 1 / 64;
    const way: IFlightWay = {
      start: 0, end: 1, knots: [], step: Infinity,
      read: (_second, out) => { out[6] = 1; },
      pace: () => ({ speed: 0, acceleration: 0, turning: 1, twist: 1 }),
      attitudeFourth: () => 1,
    };
    // h=1 and M=1 make the conservative acceptance boundary 1/64 rad.
    assert.ok(cutWay(body, way, 1, AutoMovieGeometryMath.adjacentFloat64(angle, false)).length > 2);
    for (const limit of [angle, AutoMovieGeometryMath.adjacentFloat64(angle, true)])
      assert.deepEqual(cutWay(body, way, 1, limit), [0, 1]);
    for (const bad of [Infinity, NaN])
      assert.ok(cutWay(body, { ...way, attitudeFourth: () => bad }, 1, angle).length > 2);
    for (const [turning, rateError] of [[1, 0.01], [2.01, 0]] as const)
      assert.ok(cutWay(body, {
        ...way, pace: () => ({ ...way.pace!(0, 1), turning, rateError }),
        attitudeFourth: (): never => assert.fail("unproved endpoint derivatives or hemisphere"),
      }, 1, angle).length > 2);
  });

  test("a normalized ride bounds the interior jerk and rejects a vanishing quaternion", () => {
    const place = makeLine("place", [0, 0, 0]);
    const attitude = makeLine("attitude", [0, 0, 0, 1]);
    const state = Float64Array.of(1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    // q=(0,t,0,1) carries x to z=-2t/(1+t²), whose third derivative
    // at zero is 12. On the short interval its norm stays above zero.
    attitude.coefficients[5] = 1;
    const ride = rideSolid({ place, attitude }, state, 0, 1);
    const bound = ride.offsetJerk!(0, 1 / 128);
    assert.ok(bound >= 12 && bound < Infinity);
    // The scalar component (1+t²)^(-1/2) has fourth derivative 9 at zero.
    const fourth = ride.attitudeFourth!(0, 1 / 128);
    assert.ok(fourth >= 9 && fourth < Infinity);
    const end = 1 / 128;
    const move = writeFlightPieces(prepareFlightBody(makeBall(0.1, 1)), [{ ...ride, end }], 1e-4, 1e-6);
    assert.equal(move.attitude.times.length, 2);
    const q = new Float64Array(4);
    for (const t of [end / 4, end / 2, 3 * end / 4]) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(move.attitude, t, "right", q);
      // The determinant and dot of (w,y) and (1,t) give the half-angle error.
      assert.ok(2 * Math.abs(Math.atan2(q[1]! - t * q[3]!, q[3]! + t * q[1]!)) <= 1e-6);
    }
    const singular = makeLine("attitude", [0, 0, 0, 1]);
    singular.coefficients[13] = -2;
    assert.equal(rideSolid({ place, attitude: singular }, state, 0, 1).offsetJerk!(0, 1), Infinity);
    assert.equal(rideSolid({ place, attitude: singular }, state, 0, 1).attitudeFourth!(0, 1), Infinity);
  });

  test.each([-1, 1])("retains the first hit of a rotated offset at either distant origin (%i)", (sign) => {
    for (const origin of [0, sign * 2 ** 54, 0]) {
      const x = origin - 2 * sign;
      for (const offset of [2 * sign, 0, 2 * sign]) {
        // The half turn takes +2 to -2. Adding +2 to 2^54 first rounds
        // away the offset and puts the stationary bound two metres off.
        const obstacle: AutoMoviePhysicsFlight.ISolid = {
          ...makePlate(ZERO, { x: 1, y: 1, z: 1 }, makeLine("place", [origin, 0, 0])),
          keeps: false,
          attitude: makeLine("attitude", [0, 0, 1, 0]),
          solid: {
            kind: "sphere", id: "stop", material: "stone", radius: 0.125,
            transform: { position: { x: offset, y: 0, z: 0 }, rotation: STILL },
          },
        };
        const props: AutoMoviePhysicsFlight.IProps = {
          body: makeBall(0.125, 1), gravity: ZERO, outside: null, wishes: [], solids: [obstacle],
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          interval: { start: 0, end: 1 },
          start: {
            place: { x, y: 0.75, z: 0 }, velocity: { x: 0, y: -1, z: 0 },
            attitude: STILL, turning: ZERO,
          },
        };
        const given = prepareFlightCase(createFindingReport("rotated-stop"), props, 0, 1);
        const way = prepareArc({
          state: Float64Array.of(x, 0.75, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0),
          start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0],
        });
        const direct = findMeeting(given, way, 0, 0, 1, null, false);
        const flight = AutoMoviePhysicsFlight.fly(props);
        assert.ok(flight.success);
        const { stopped } = flight.value;
        if (offset === 0) {
          assert.equal(direct, null);
          assert.equal(stopped, null);
        } else {
          assert.ok(direct && stopped);
          assert.equal(stopped.solid, 0);
          assert.equal(stopped.second, direct.second);
          assert.ok(Math.abs(stopped.second - 0.5) < 1e-9);
          assert.equal(stopped.point.x, x);
          assert.equal(stopped.normal.y, 1);
        }
      }
    }
  });

  test.each([8, 16])("flight output shares a firm shape and visits %i knots in order", (count): void => {
    const given = prepareFlightBody(makeBall(0.1, 1));
    let reads = 0;
    const body = {
      ...given,
      read: (at: number, out: Float64Array): void => {
        ++reads;
        given.read(at, out);
      },
    };
    let visits = 0;
    const knots = new Proxy(Array.from({ length: count }, (_, i) => i + 1), {
      get: (target, key, receiver) => {
        if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
        return Reflect.get(target, key, receiver);
      },
    });
    const way = prepareArc({
      state: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0),
      start: 0, end: count + 1, pull: [0, 0, 0], twist: [0, 0, 0],
    });
    const move = writeFlightPieces(body, [{ ...way, knots }], 0.0001, 0.001);
    assert.equal(move.place.times.length, count + 2);
    for (let piece = 0; piece <= count; ++piece) {
      const base = 12 * piece;
      assert.ok(Math.abs(move.place.coefficients[base] - piece) < 1e-12);
      assert.ok(Math.abs(move.place.coefficients[base + 1] - 1) < 1e-12);
    }
    assert.ok(reads === 1 && visits <= 2 * count, JSON.stringify({ reads, visits }));
  });

  test.each([8, 16])("a rigid ride reproduces the entire %i second translating cubic in one piece", (end): void => {
    const base = makeLine("place", [0, 0, 0]);
    const place = { ...base, times: Float64Array.of(0, end) };
    place.coefficients.set([1, 2, -0.25, 0.015625]);
    const solid = { place, attitude: makeLine("attitude", [0, 0, 0, 1]) };
    const state = Float64Array.of(2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const ride = rideSolid(solid, state, 0, end);
    let reads = 0;
    const move = writeFlightPieces(prepareFlightBody(makeBall(0.1, 1)), [{
      ...ride,
      read: (at, out): void => {
        ++reads;
        ride.read(at, out);
      },
    }], 0.0001, 0.001);
    assert.deepEqual([reads, move.place.times.length], [4, 2]);
    // Equal coefficients on the same domain prove equality everywhere.
    assert.deepEqual(Array.from(move.place.coefficients.slice(0, 4)), [2, 2, -0.25, 0.015625]);
    const turn = makeLine("attitude", [0, 0, 0, 1]);
    turn.coefficients[1] = 0.001;
    assert.ok(Number.isFinite(rideSolid({ place, attitude: turn }, state, 0, end).step));
  });

  test.each([8, 16])("Bound moving shape centers and changing reach throughout a flight sweep with %i solids", (count) => {
    const ball = makeBall(0.1, 1);
    const shape = [0, 0.2, 0].map((x, i) => ({ ...ball.shape[0]!, second: i / 2, centre: { ...ZERO, x } }));
    const given = prepareFlightCase(createFindingReport("moving-centre"), {
      body: { ...ball, shape }, gravity: ZERO,
      tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
      outside: null,
      solids: Array.from({ length: count }, () =>
        makePlate({ ...ZERO, x: -0.235 }, { x: 0.01, y: 0.01, z: 0.01 })),
    }, 0, 1);
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const way = prepareArc({ state, start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0] });
    const sweep = prepareFlightSweep(given, way, 0, 1);
    // The first Hermite piece is 0.2 (u + u² - u³), u = 2t. At u = 1/2
    // the root has travelled 0.125 m towards the plate.
    let reads = 0;
    const reader = given.gapReader!;
    const run = {
      ...given,
      gapReader: {
        ...reader,
        readPair: (...args: Parameters<typeof reader.readPair>) => {
          ++reads;
          return reader.readPair(...args);
        },
      },
    };
    const hits = given.meets.map((solid) => findMeeting(run, way, solid, 0, 1, null, false, sweep));
    assert.equal(hits.length, count);
    assert.ok(hits.every((hit) => hit && Math.abs(hit.second - 0.25) < 1e-7), JSON.stringify(hits));
    assert.ok(reads > count && reads <= 160 * count);
    assert.ok(sweep.reach >= 0.3);
    const flown = walkFlight(given, state, 0, 1);
    assert.ok(flown.stopped && Math.abs(flown.stopped.second - 0.25) < 1e-7);
  });

  test.each([8, 16])("finds a hidden meeting between a changing centre and %i moving plates", (count) => {
    const ball = makeBall(0.1, 1);
    const shape = [0, 0.2, 0].map((x, i) => ({
      ...ball.shape[0]!, second: i / 2, centre: { ...ZERO, x },
    }));
    const place = makeLine("place", [-0.26, 0, 0]);
    place.coefficients[1] = 0.1;
    const given = prepareFlightCase(createFindingReport("moving-plates"), {
      body: { ...ball, shape }, gravity: ZERO, outside: null,
      tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
      solids: Array.from({ length: count }, () =>
        makePlate(ZERO, { x: 0.01, y: 0.01, z: 0.01 }, place)),
    }, 0, 1);
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const way = prepareArc({ state, start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0] });
    const sweep = prepareFlightSweep(given, way, 0, 1);
    const reader = given.gapReader!;
    let reads = 0;
    const run = { ...given, gapReader: {
      ...reader,
      readPair: (...args: Parameters<typeof reader.readPair>) => {
        ++reads;
        return reader.readPair(...args);
      },
    } };
    // The endpoints are clear. At a quarter second the body has moved
    // 0.125 m and the plate 0.025 m, closing their initial 0.15 m gap.
    const hits = given.meets.map((solid) => findMeeting(run, way, solid, 0, 1, null, false, sweep));
    assert.equal(hits.length, count);
    assert.ok(hits.every((hit) => hit && Math.abs(hit.second - 0.25) < 1e-7), JSON.stringify(hits[0]));
    assert.ok(reads > count && reads <= 160 * count, String(reads));
  });

  test("Bound turning terrain locally and certify separation from held walls", () => {
    const costs: number[] = [];
    const times: number[] = [];
    for (const width of [8, 16, Infinity]) {
      const attitude = makeLine("attitude", [0, 0, 0, 1]);
      attitude.coefficients[5] = 0.009;
      const floor = makePlate({ ...ZERO, y: -0.5 }, { x: Math.min(width, 16), y: 0.5, z: Math.min(width, 16) });
      const given = prepareFlightCase(createFindingReport("turning"), {
        body: makeBall(0.1, 1), gravity: ZERO, outside: null, solids: [{ ...floor, attitude }],
        tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
      }, 0, 1);
      // A tree-free terrain uses the same unbounded enclosing sphere.
      if (width === Infinity) given.links!.balls[7] = Infinity;
      const state = Float64Array.of(0, 0.6, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0);
      const way = prepareArc({ state, start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0] });
      let reads = 0;
      const hit = findMeeting(given, { ...way, read: (t, out) => { ++reads; way.read(t, out); } }, 0, 0, 1, null, false);
      costs.push(reads);
      times.push(hit?.second ?? -1);
    }
    assert.ok(times.every((second) => Math.abs(second - 0.5) < 1e-7), JSON.stringify({ costs, times }));
    assert.equal(new Set(costs).size, 1);
  });

  test.each([8, 16])("Bound turning terrain locally over a %i metre field", (width) => {
    const attitude = makeLine("attitude", [0, 0, 0, 1]);
    attitude.coefficients[5] = 0.009;
    const plate = makePlate(ZERO, { x: width, y: 0.5, z: width });
    const terrain: IAutoMovieRigSolid = {
      kind: "terrain", id: "ground", material: "earth",
      ground: {
        kind: "ground", spaceId: "field", surfaceId: "field", key: "field", holes: [],
        boundary: [{ x: -width, z: -width }, { x: width, z: -width }, { x: width, z: width }, { x: -width, z: width }],
        rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
      },
    };
    const given = prepareFlightCase(createFindingReport("turning-ground"), {
      body: makeBall(0.1, 1), gravity: ZERO, outside: null, solids: [{ ...plate, solid: terrain, attitude }],
      tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
    }, 0, 1);
    const state = Float64Array.of(0, 0.6, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0);
    const way = prepareArc({ state, start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0] });
    const hit = findMeeting(given, way, 0, 0, 1, null, false);
    assert.ok(hit && Math.abs(hit.second - 0.5) < 1e-7, JSON.stringify({ hit, findings: given.report.findings }));
    assert.deepEqual(given.report.findings, []);
  });

  test.each([1, 2])("A sphere travelling parallel to a static box needs one gap over %i seconds", (end) => {
    const floor = makePlate({ ...ZERO, y: -0.5 }, { x: 8, y: 0.5, z: 8 });
    const given = prepareFlightCase(createFindingReport("parallel"), {
      body: makeBall(0.1, 1), gravity: ZERO, outside: null, solids: [floor],
      tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
    }, 0, end);
    const state = Float64Array.of(0, 0.101, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0);
    let reads = 0;
    const reader = given.gapReader!;
    const run = { ...given, gapReader: {
      ...reader,
      readPair: (...args: Parameters<typeof reader.readPair>) => {
        ++reads;
        return reader.readPair(...args);
      },
    } };
    const way = prepareArc({ state, start: 0, end, pull: [0, 0, 0], twist: [0, 0, 0] });
    assert.equal(findMeeting(run, way, 0, 0, end, null, false), null);
    const parallel = reads;
    const fall = prepareArc({ state, start: 0, end, pull: [0, -0.008, 0], twist: [0, 0, 0] });
    const hit = findMeeting(run, fall, 0, 0, end, null, false);
    assert.ok(hit && Math.abs(hit.second - 0.5) < 1e-7);
    assert.equal(parallel, 1);
  });

  test.each(["accelerates", "crosses twice"])("an obstacle that %s inside one step meets at the first root", (kind): void => {
    const end = 0.01;
    const place = makeLine("place", [0, 0, 0]);
    // In units of u = t / end, either x = -0.3 + 1.2 u² or
    // the gap is 0.04 (0.15-u)(0.3-u)(0.9-u) on the near face.
    const coefficients = kind === "accelerates"
      ? [-0.3, 0, 1.2, 0]
      : [-0.101 - 0.04 * 0.0405, 0.04 * 0.45, -0.04 * 1.35, 0.04];
    place.coefficients.set(coefficients.map((value, i) => value / AutoMovieGeometryMath.pow(end, i)));
    const given = prepareFlightCase(createFindingReport("moving"), {
      body: makeBall(0.1, 1), gravity: ZERO,
      tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
      outside: null, solids: [makePlate(ZERO, { x: 0.001, y: 1, z: 1 }, place)],
    }, 0, end);
    const way = prepareArc({
      state: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0),
      start: 0, end, pull: [0, 0, 0], twist: [0, 0, 0],
    });
    let reads = 0;
    const hit = findMeeting(given, {
      ...way,
      read: (at, out): void => {
        ++reads;
        way.read(at, out);
      },
    }, 0, 0, end, null, false);
    const expected = end * (kind === "accelerates" ? Math.sqrt(0.199 / 1.2) : 0.15);
    assert.ok(hit && Math.abs(hit.second - expected) < 1e-7, JSON.stringify({ hit, reads }));
    assert.ok(reads <= 160, String(reads));
  });

  test.each([8, 16])("a flight shares the starting shape across %i overlapping bounds", (count): void => {
    const given = prepareFlightCase(createFindingReport("shared"), {
      body: makeBall(0.1, 1), gravity: ZERO,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      outside: null,
      solids: Array.from({ length: count }, () =>
        makePlate({ x: 0, y: -1, z: 0 }, { x: 10, y: 0.5, z: 10 })),
    }, 0, 1);
    let reads = 0;
    const body = {
      ...given.body,
      read: (at: number, out: Float64Array): void => {
        if (at === 0) ++reads;
        given.body.read(at, out);
      },
    };
    const flown = walkFlight({ ...given, body }, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0), 0, 1);
    assert.equal(flown.end, 1);
    assert.deepEqual(flown.touches, []);
    assert.ok(reads <= 3, String(reads));
  });

  test.each([8, 16])("pull and push share shape and orientation for %i readings", (count): void => {
    const given = prepareFlightBody(makeBall(0.1, 1));
    let reads = 0;
    const body = {
      ...given,
      read: (at: number, out: Float64Array): void => {
        ++reads;
        given.read(at, out);
      },
    };
    const apply = (_state: Float64Array, force: Float64Array): void => {
      force.set([1, 0, 0, 0, 0, 0]);
    };
    const outside: NonNullable<IFlightCase["outside"]> = {
      jumps: [], limits: [], even: false, release: () => outside,
      read: (_at, state, force): void => apply(state, force),
      pushes: [{ second: 0, statement: 0, read: apply }],
    };
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const props = { body, mass: 1, gravity: ZERO, outside };
    for (let i = 0; i < count; ++i) {
      assert.equal(pushBody(props, state, 0)[7], 1);
      assert.equal(readPull(props, state, 0, 0.01).pull[0], 1);
    }
    assert.equal(reads, 3 * count);
  });

  test.each([8, 16])("a ride reads one coherent side for %i samples ending on a step", (count): void => {
    const base = makeLine("place", [0, 0, 0]);
    const coefficients = new Float64Array(24);
    coefficients.set([0, 1, 0, 0]);
    coefficients.set([5, 2, 0, 0], 12);
    const place = { ...base, times: Float64Array.of(0, 1, 2), coefficients };
    let reads = 0;
    const solid = {
      get place() {
        ++reads;
        return place;
      },
      attitude: makeLine("attitude", [0, 0, 0, 1]),
    };
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const way = rideSolid(solid, state, 0, 1);
    reads = 0;
    for (let i = 1; i <= count; ++i) {
      way.read(i / count, state);
      assert.equal(state[7], 1);
    }
    assert.deepEqual([state[0], reads], [1, count]);
  });

  test("a moving plate touches on the jump itself without interpolating between sides", (): void => {
    const curve = makeLine("place", [-0.2, 0, 0]);
    const coefficients = new Float64Array(24);
    coefficients.set(curve.coefficients);
    const place = { ...curve, times: Float64Array.of(0, 0.005, 1), coefficients };
    const given = prepareFlightCase(createFindingReport("jump"), {
      body: makeBall(0.1, 1), gravity: ZERO,
      tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
      outside: null, solids: [makePlate(ZERO, { x: 0.001, y: 1, z: 1 }, place)],
    }, 0, 1);
    const way = prepareArc({
      state: Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0),
      start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0],
    });
    for (const end of [0.005, 1])
      assert.equal(findMeeting(given, way, 0, 0, end, null, false)?.second, 0.005);
  });

  test.each([8, 16])("a moving plate jumps from %i metres at the right endpoint of the flight", (offset) => {
    const place = { ...makeLine("place", [-offset, 0, 0]), times: Float64Array.of(0, 1), terminal: Float64Array.of(0, 0, 0) };
    const given = prepareFlightCase(createFindingReport("endpoint"), {
      body: makeBall(0.1, 1), gravity: ZERO, outside: null,
      tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
      solids: [{ ...makePlate(ZERO, { x: 0.001, y: 1, z: 1 }, place), keeps: false }],
    }, 0, 1);
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    assert.equal(walkFlight(given, state, 0, 1).stopped?.second, 1);
  });

  test("a cubic support can graze between clear endpoints or cross twice", (): void => {
    const place = makeLine("place", [0, 0, 0]);
    place.coefficients[7] = -1;
    const given = prepareFlightCase(createFindingReport("cubic"), {
      body: makeBall(0.125, 1), gravity: ZERO,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      outside: null, solids: [makePlate({ x: 0, y: -1, z: 0 }, { x: 5, y: 1, z: 5 }, place)],
    }, 0, 1);
    // Gap (t - 1/2)² (t + 1) + offset. At t = 3/8 the product is 11/512.
    for (const offset of [1e-6, -11 / 512, -1e-11]) {
      const way = prepareArc({
        state: Float64Array.of(0, 0.375 + offset, 0, 0, 0, 0, 1, 0.5, -0.75, 0, 0, 0, 0),
        start: 0, end: 1, pull: [0, 0, 0], twist: [0, 0, 0],
      });
      const gaps: number[] = [];
      const hit = findMeeting(given, way, 0, 0, 1, null, false, undefined, (gap) => gaps.push(gap));
      if (offset > 0) {
        assert.equal(hit, null);
        assert.equal(gaps.length, 1);
        assert.ok(gaps[0]! > 0 && gaps[0]! <= offset);
      } else if (offset === -1e-11) {
        assert.ok(hit && hit.second < 0.5);
        assert.ok(Math.abs((hit.second - 0.5) ** 2 * (hit.second + 1) + offset) <= 1e-13);
      } else assert.ok(hit && Math.abs(hit.second - 3 / 8) < 1e-7);
    }
  });

  test("a grazing parabola retains its interior minimum above a rising box", (): void => {
    for (const rise of [0, 1]) {
      const place = makeLine("place", [0, 0, 0]);
      place.coefficients[6] = rise / 2;
      const given = prepareFlightCase(createFindingReport("grazing"), {
        body: makeBall(0.125, 1), gravity: ZERO,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        outside: null, solids: [makePlate({ x: 0, y: -1, z: 0 }, { x: 5, y: 1, z: 5 }, place)],
      }, 0, 1);
      // The exact gap is (t - 0.5)² + offset, in either frame.
      for (const offset of [1e-6, 0, -0.001]) {
        const way = prepareArc({
          state: Float64Array.of(0, 0.375 + offset, 0, 0, 0, 0, 1, 0.5, -1, 0, 0, 0, 0),
          start: 0, end: 1, pull: [0, 2 + rise, 0], twist: [0, 0, 0],
        });
        const gaps: number[] = [];
        const hit = findMeeting(given, way, 0, 0, 1, null, false, undefined, (gap) => gaps.push(gap));
        if (offset > 0) {
          assert.equal(hit, null);
          assert.equal(gaps.length, 1);
          assert.ok(gaps[0]! > 0 && gaps[0]! <= offset);
        } else if (offset < 0)
          assert.ok(hit && Math.abs(hit.second - (0.5 - Math.sqrt(-offset))) < 1e-7);
        else if (hit) assert.ok(Math.abs(hit.second - 0.5) <= 1e-6);
        else assert.ok(Math.min(...gaps) <= 0);
      }
    }
  });

  test("a grazing ball meets a thin edge at the first root for each sampling phase", (): void => {
    for (const radius of [0.1, 0.2])
      for (const phase of [0.4, 0.5, 0.6]) {
        const edge = radius / 1000;
        const start = { x: -phase * radius - edge, y: 0.95 * radius + edge, z: 0 };
        const end = 2 * radius;
        const given = prepareFlightCase(createFindingReport("edge"), {
          body: makeBall(radius, 1), gravity: ZERO,
          tolerance: { distance: radius / 10000, angle: 0.1, time: 0.001 },
          outside: null, solids: [makePlate(ZERO, { x: edge, y: edge, z: 1 })],
        }, 0, end);
        const way = prepareArc({
          state: Float64Array.of(start.x, start.y, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0),
          start: 0, end, pull: [0, 0, 0], twist: [0, 0, 0],
        });
        let reads = 0;
        const hit = findMeeting(given, {
          ...way,
          read: (at, out): void => {
            ++reads;
            way.read(at, out);
          },
        }, 0, 0, end, null, false);
        assert.ok(reads <= 96, String(reads));
        const expected = radius * (phase - Math.sqrt(1 - 0.95 * 0.95));
        assert.ok(hit && Math.abs(hit.second - expected) < 1e-6, JSON.stringify({ radius, phase, hit }));
      }
  });

  test("findMeeting uses Illinois secant to hit the analytic touch in far fewer reads than bisection (R11)", (): void => {
    const props: AutoMoviePhysicsFlight.IProps = {
      body: makeBall(0.1, 1),
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: {
        place: { x: 0, y: 1.1, z: 0 },
        attitude: STILL,
        velocity: ZERO,
        turning: ZERO,
      },
      wishes: [],
      outside: null,
      solids: [makePlate({ x: 0, y: -0.5, z: 0 }, { x: 10, y: 0.5, z: 10 })],
    };
    const report = createFindingReport("test.findMeeting");
    const flightCase: IFlightCase = prepareFlightCase(report, props, 0, 1);
    const begin: Float64Array = Float64Array.of(
      0, 1.1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0,
    );
    const arc: IFlightWay = prepareArc({
      state: begin,
      start: 0,
      end: 1,
      pull: [0, -9.81, 0],
      twist: [0, 0, 0],
    });
    let wayReads: number = 0;
    const countedWay: IFlightWay = {
      ...arc,
      read: (second, out): void => {
        ++wayReads;
        arc.read(second, out);
      },
    };
    // Narrow initial bracket `[0.42, 0.48]` straddles the exact touch `sqrt(2 / 9.81) ≈ 0.451524`.
    const met = findMeeting(flightCase, countedWay, 0, 0.42, 0.48, null, false);
    assert.ok(met !== null);
    const exact: number = Math.sqrt(2 / 9.81);
    assert.ok(Math.abs(met.second - exact) < 1e-6, `got ${met.second} vs ${exact}`);
    // Blind halving over a 0.06 s bracket takes 15+ halvings + closes checks; Illinois secant finishes in <= 12 reads.
    assert.ok(wayReads <= 14, `expected <= 14 way.read calls, got ${wayReads}`);
  });

  test("walkFlight skips distant stationary solids via parabolic AABB broadphase (W48)", (): void => {
    const farCount: number = 20;
    const runFlight = (end: number): { readonly farReads: number; readonly nearReads: number; readonly touches: number } => {
      let farReads: number = 0;
      let nearReads: number = 0;
      const countedPlace = (onRead: () => void): IAutoMovieStagedCurve => {
        const raw = makeLine("place", [0, 0, 0]);
        const coefficients = new Proxy(raw.coefficients, {
          get: (target, prop) => {
            if (typeof prop === "string" && /^\d+$/.test(prop)) onRead();
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        });
        return { ...raw, coefficients };
      };
      const farSolids: AutoMoviePhysicsFlight.ISolid[] = Array.from(
        { length: farCount },
        (_, i) =>
          makePlate(
            { x: 50 + 5 * i, y: 0, z: 0 },
            { x: 0.5, y: 0.5, z: 0.5 },
            countedPlace(() => {
              ++farReads;
            }),
          ),
      );
      const nearFloor: AutoMoviePhysicsFlight.ISolid = makePlate(
        { x: 0, y: -0.5, z: 0 },
        { x: 5, y: 0.5, z: 5 },
        countedPlace(() => {
          ++nearReads;
        }),
      );
      const res = AutoMoviePhysicsFlight.fly({
        body: makeBall(0.1, 1),
        gravity: { x: 0, y: -9.81, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end },
        start: {
          place: { x: 0, y: 1.1, z: 0 },
          attitude: STILL,
          velocity: ZERO,
          turning: ZERO,
        },
        wishes: [],
        outside: null,
        solids: [...farSolids, nearFloor],
      });
      assert.ok(res.success);
      assert.ok(
        Math.abs(res.value.touches[0]!.second - Math.sqrt(2 / 9.81)) < 1e-3,
      );
      return { farReads, nearReads, touches: res.value.touches.length };
    };

    const shortRun = runFlight(0.7);
    const longRun = runFlight(2.0);
    assert.ok(longRun.touches > shortRun.touches);
    // Positive control: the near floor enters findMeeting on every bounce so reads grow with flight duration.
    assert.ok(
      longRun.nearReads > shortRun.nearReads * 2,
      `expected longRun.nearReads (${longRun.nearReads}) > 2 * shortRun.nearReads (${shortRun.nearReads})`,
    );
    // Broadphase pruned: far stationary solids are never entered in findMeeting across any bounce, so reads stay constant.
    assert.equal(longRun.farReads, shortRun.farReads);
  });

  test("readPull aims step size directly from stiffness residual instead of blind halving (W29)", (): void => {
    const bodyProp = makeBall(0.1, 1);
    const report = createFindingReport("test.readPull");
    const flightCase = prepareFlightCase(
      report,
      {
        body: bodyProp,
        gravity: ZERO,
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        outside: null,
        solids: [],
      },
      0,
      1,
    );
    let forceReads: number = 0;
    const stiffOutside: NonNullable<IFlightCase["outside"]> = {
      jumps: [],
      pushes: [],
      even: false,
      limits: [],
      read: (_second, state, out): void => {
        ++forceReads;
        const x: number = state[0]!;
        // Spatially growing transverse force (loss = 0) over velocity-dominated travel: needs ~1/6 of PICTURE.
        out[0] = 0;
        out[1] = 200 * x * x;
        out[2] = 0;
        out[3] = 0;
        out[4] = 0;
        out[5] = 0;
      },
      release: () => stiffOutside,
    };
    const state: Float64Array = Float64Array.of(
      1, 0, 0, 0, 0, 0, 1, 20, 0, 0, 0, 0, 0,
    );
    const pull = readPull(
      { ...flightCase, outside: stiffOutside },
      state,
      0,
      1 / 24,
    );
    assert.equal(pull.stiffError, 0);
    assert.ok(pull.length > 0 && pull.length < 1 / 48);
    // 1 initial read + 1 full-step check + 1 aimed probe = 3 reads (blind halving requires >= 5 reads to reach < 1/48).
    assert.ok(forceReads <= 3, `expected <= 3 outside.read calls, got ${forceReads}`);
  });

  test("readGap reuses the prepared clearance reader and places only the queried solid (W49)", (): void => {
    const farCount: number = 15;
    let farReads: number = 0;
    const solids: AutoMoviePhysicsFlight.ISolid[] = [
      makePlate({ x: 0, y: -0.5, z: 0 }, { x: 2, y: 0.5, z: 2 }),
      ...Array.from({ length: farCount }, (_, i) => {
        const s = makePlate({ x: 20 + i * 5, y: 0, z: 0 }, { x: 0.5, y: 0.5, z: 0.5 });
        return {
          ...s,
          get place() {
            ++farReads;
            return s.place;
          },
        };
      }),
    ];
    const props: AutoMoviePhysicsFlight.IProps = {
      body: makeBall(0.1, 1),
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 1 },
      start: { place: { x: 0, y: 1, z: 0 }, attitude: STILL, velocity: ZERO, turning: ZERO },
      wishes: [],
      outside: null,
      solids,
    };
    const report = createFindingReport("test.readGap");
    const flightCase: IFlightCase = prepareFlightCase(report, props, 0, 1);
    assert.ok(flightCase.gapReader && flightCase.gapPlaces);
    const state: Float64Array = Float64Array.of(0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const move = holdRoot(writeRoot(flightCase.body, 0.25, state, 1), 0.25);
    farReads = 0;
    for (let k: number = 0; k < 10; ++k) {
      const touch = readGap(flightCase, move, 0, 0.25);
      // Ball of radius 0.1 at y=1 above top of box at y=0 => gap = 0.9.
      assert.ok(Math.abs(touch.gap - 0.9) < 1e-6, `expected 0.9, got ${touch.gap}`);
    }
    const prepared = flightCase.links;
    assert.ok(prepared);
    let lookups = 0;
    const links = {
      ...prepared,
      get links() { ++lookups; return prepared.links; },
    };
    const gapReader = prepareClearanceReader(links);
    const tracked = { ...flightCase, links, gapReader };
    lookups = 0;
    const first = readGap(tracked, move, 0, 0.25);
    assert.ok(lookups > 0);
    lookups = 0;
    for (const count of [8, 16]) {
      for (let i = 0; i < count; ++i)
        assert.deepEqual(readGap(tracked, move, 0, 0.25), first);
      assert.equal(lookups, 0);
      // A cached validation cannot supply missing coordinates.
      assert.equal(gapReader.isValidPair("apart", 1, 0, 7), false);
      assert.equal(gapReader.isValidPair("apart", 1, 0, 14), true);
    }
    for (let i = 1; i <= 16; ++i) {
      state.set([i, -2, 3, 4], 3);
      const root = writeRoot(flightCase.body, 0.25, state, 1);
      assert.deepEqual(
        readGap(flightCase, root, 0, 0.25),
        readGap(flightCase, holdRoot(root, 0.25), 0, 0.25),
      );
    }
    assert.equal(farReads, 0, "readGap must not touch unqueried solids");
  });

  test("prepareFlightBody binary-searches prepacked knot times and solveDense matches exact linear solutions (W46)", (): void => {
    const knotCount: number = 64;
    let secondReads: number = 0;
    const shape = Array.from({ length: knotCount }, (_, i) => {
      const entry = {
        second: i * 0.1,
        centre: { x: i * 0.05, y: 0, z: 0 },
        inertia: Float64Array.of(1, 1, 1, 0, 0, 0),
        inner: ZERO,
      };
      return {
        get second(): number {
          ++secondReads;
          return entry.second;
        },
        centre: entry.centre,
        inertia: entry.inertia,
        inner: entry.inner,
      };
    });
    const body = prepareFlightBody({ shape });
    const afterPrepare: number = secondReads;
    const out: Float64Array = new Float64Array(15);
    for (let q: number = 0; q < 20; ++q) {
      const t: number = 0.05 + q * 0.3;
      body.read(t, out);
      // Linearly advancing x(t) = 0.5 * t => centre.x == 0.5 * t, velocity.x == 0.5.
      assert.ok(Math.abs(out[0]! - 0.5 * t) < 1e-10);
      assert.ok(Math.abs(out[3]! - 0.5) < 1e-10);
    }
    assert.equal(secondReads, afterPrepare, "prepareFlightBody.read must use prepacked Float64Array times");

    // Flat solveDense matches exact solution for 4x4 system with 2 right-hand sides.
    const mat = Float64Array.of(
      4, 1, 0, 0,
      1, 3, 1, 0,
      0, 1, 2, 1,
      0, 0, 1, 5,
    );
    const exact = [1, 2, 3, 4, -2, 0.5, 1.5, -1]; // col-major rhs pairs: x0=(1,2,3,4), x1=(-2,0.5,1.5,-1)
    const rhs = new Float64Array(8);
    for (let r: number = 0; r < 4; ++r) {
      let s0: number = 0;
      let s1: number = 0;
      for (let c: number = 0; c < 4; ++c) {
        s0 += mat[4 * r + c]! * exact[c]!;
        s1 += mat[4 * r + c]! * exact[4 + c]!;
      }
      rhs[2 * r] = s0;
      rhs[2 * r + 1] = s1;
    }
    const sol = solveDense(mat, rhs, 2);
    for (let r: number = 0; r < 4; ++r) {
      assert.ok(Math.abs(sol[2 * r]! - exact[r]!) < 1e-12);
      assert.ok(Math.abs(sol[2 * r + 1]! - exact[4 + r]!) < 1e-12);
    }
  });

  test.each([8, 16])("a second solid only cuts an analytic slide at its first touch over %i pictures", (frames): void => {
    const until = frames / 60;
    const run = (wall?: number) => {
      let reads = 0;
      const floor = makePlate({ x: 0, y: -0.5, z: 0 }, { x: 10, y: 0.5, z: 10 });
      const solids: AutoMoviePhysicsFlight.ISolid[] = [{
        ...floor,
        get place() {
          ++reads;
          return floor.place;
        },
      }];
      if (wall !== undefined)
        solids.push({
          ...makePlate({ x: wall, y: 0, z: 0 }, { x: 0.01, y: 1, z: 1 }),
          keeps: false,
        });
      const given = prepareFlightCase(createFindingReport("slide"), {
        body: makeBall(0.1, 1), gravity: { ...ZERO, y: -9.81 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        outside: null, solids,
      }, 0, until);
      const state = Float64Array.of(0, 0.1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0);
      const flown = walkFlight(given, state, 0, until);
      return { flown, reads };
    };
    const plain = run();
    const distant = run(20);
    const close = run(0.18);
    assert.equal(plain.flown.end, until);
    assert.equal(close.flown.stopped?.solid, 1);
    assert.ok(Math.abs(close.flown.end - 0.07) < 1e-9);
    assert.ok(distant.reads <= plain.reads, JSON.stringify([distant.reads, plain.reads]));
    /** All that a flight tells, with its movements as what they give at both ends and in the middle. */
    const tell = ({ ways, free, ...rest }: ReturnType<typeof walkFlight>) => {
      const read = ({ start, end, knots, step, pull, read: write }: (typeof ways)[number]) => ({
        start, end, knots, step, pull,
        states: [start, (start + end) / 2, end].map((second) => {
          const out = new Float64Array(13);
          write(second, out);
          return out;
        }),
      });
      return { ...rest, ways: ways.map(read), free: free.map(read) };
    };
    assert.deepEqual(tell(distant.flown), tell(plain.flown));
  });

  test.each([8, 16])("all %i passing resistances set the first stop in either order", (count): void => {
    let reads = 0;
    const solids = Array.from({ length: count }, (_, index) => {
      const place = makeLine("place", [0, 0, 0]);
      if (index) place.coefficients[1] = -9;
      return {
        ...makePlate(ZERO, { x: 1, y: 1, z: 1 }),
        resists: 200 / count,
        get place() { ++reads; return place; },
      };
    });
    const given = prepareFlightCase(createFindingReport("passing"), {
      body: makeBall(0.1, 1), gravity: ZERO,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      outside: null, solids,
    }, 0, 1);
    const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0);
    const order = [...solids.keys()];
    for (const passed of [new Set(order), new Set(order.reverse())]) {
      reads = 0;
      const way = slowFlight(given, passed, state, 0, 1, 0);
      assert.ok(typeof way !== "number");
      assert.equal(reads, count);
      assert.equal(way.end, 1 / 200);
      const out = new Float64Array(13);
      way.read(way.end, out);
      assert.equal(out[7], 0);
    }
  });

  test("a floor can leave at the terminal of a stationary piece", (): void => {
    const floor = makePlate({ ...ZERO, y: -0.5 }, { x: 10, y: 0.5, z: 10 }, {
      ...makeLine("place", [0, 0, 0]),
      times: Float64Array.of(0, 0.5), terminal: Float64Array.of(0.5, 0, 0),
    });
    const given = prepareFlightCase(createFindingReport("slide"), {
      body: makeBall(0.1, 1), gravity: { ...ZERO, y: -9.81 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      outside: null, solids: [floor],
    }, 0, 1);
    const state = Float64Array.of(0, 0.1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0);
    assert.equal(rollOnLevel(given, 0, state, 0, 1, 0, 0.004, 0), null);
    assert.equal(rollOnLevel(given, 0, state, 0, 0.5, 0, 0.004, 0), null);
  });

  test("rollOnLevel solves tilted constant-slope pure rolling and sliding in one analytic stretch (W19)", (): void => {
    const radius: number = 0.1;
    const mass: number = 1;
    const g: number = 9.81;
    const makeRampCase = (angleDeg: number, friction: number) => {
      const theta: number = (angleDeg * Math.PI) / 180;
      const half: number = -theta / 2; // rotate -theta about Z so +X tilts downward (+X, -Y)
      const qz: number = AutoMovieGeometryMath.sin(half);
      const qw: number = AutoMovieGeometryMath.cos(half);
      const sinT: number = AutoMovieGeometryMath.sin(theta);
      const cosT: number = AutoMovieGeometryMath.cos(theta);
      // Outward +Y normal of rotated box is (sinT, cosT, 0); down-slope unit vector is (cosT, -sinT, 0).
      const halfY: number = 0.5;
      let rampPlaceReads: number = 0;
      const rawPlace = makeLine("place", [0, 0, 0]);
      const countedPlace: IAutoMovieStagedCurve = {
        ...rawPlace,
        coefficients: new Proxy(rawPlace.coefficients, {
          get: (target, prop) => {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++rampPlaceReads;
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        }),
      };
      const rampSolid: AutoMoviePhysicsFlight.ISolid = {
        body: 1,
        link: 0,
        keeps: true,
        rolling: 0,
        resists: null,
        response: { friction, restitution: 0, stated: true, compliance: null },
        solid: {
          kind: "box",
          id: "ramp",
          material: "stone",
          halfExtents: { x: 10, y: halfY, z: 2 },
          transform: {
            position: ZERO,
            rotation: { x: 0, y: 0, z: qz, w: qw },
          },
        },
        place: countedPlace,
        attitude: makeLine("attitude", [0, 0, 0, 1]),
      };
      // Start ball at rest touching the top face of the ramp at local (0, halfY + radius, 0).
      const startPos: IAutoMovieVector3 = {
        x: (halfY + radius) * sinT,
        y: (halfY + radius) * cosT,
        z: 0,
      };
      const res = AutoMoviePhysicsFlight.fly({
        body: makeBall(radius, mass),
        gravity: { x: 0, y: -g, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        interval: { start: 0, end: 0.5 },
        start: {
          place: startPos,
          attitude: STILL,
          velocity: ZERO,
          turning: ZERO,
        },
        wishes: [],
        outside: null,
        solids: [rampSolid],
      });
      return { res, startPos, sinT, cosT, rampPlaceReads };
    };

    // 1. Pure rolling on 20 deg ramp (friction 0.6 > (2/7) tan(20 deg) ≈ 0.104):
    // Analytic acceleration a = (5/7) g sin(20 deg) in ONE single "rolls" stretch (instead of 30 PICTURE steps).
    const roll = makeRampCase(20, 0.6);
    assert.equal(roll.res.success, true);
    const rollStretches = roll.res.value.stretches;
    assert.equal(rollStretches.length, 1, `expected 1 analytic roll stretch over 0.5s, got ${rollStretches.length}`);
    assert.equal(rollStretches[0]!.kind, "rolls");
    assert.ok(roll.rampPlaceReads <= 200, `W19: analytic tilted roll must read ramp place O(1) times, got ${roll.rampPlaceReads}`);
    const aRoll: number = (5 / 7) * g * roll.sinT;
    const sRoll: number = 0.5 * aRoll * 0.25;
    const endRollPos = new Float64Array(3);
    const endRollVel = new Float64Array(3);
    assert.ok(roll.res.value.pieces.place !== null);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(roll.res.value.pieces.place, 0.5, "left", endRollPos, endRollVel, 0);
    assert.ok(Math.abs(endRollPos[0]! - (roll.startPos.x + sRoll * roll.cosT)) < 1e-6);
    assert.ok(Math.abs(endRollPos[1]! - (roll.startPos.y - sRoll * roll.sinT)) < 1e-6);
    assert.ok(Math.abs(endRollVel[0]! - aRoll * 0.5 * roll.cosT) < 1e-6);
    assert.ok(Math.abs(endRollVel[1]! - -aRoll * 0.5 * roll.sinT) < 1e-6);

    // 2. Positive control — steep low-friction 45 deg ramp (friction 0.1 < (2/7) tan(45 deg) ≈ 0.286):
    // Slides with exact a = g (sin(45 deg) - 0.1 cos(45 deg)) in ONE single "slides" stretch.
    const slide = makeRampCase(45, 0.1);
    assert.equal(slide.res.success, true);
    const slideStretches = slide.res.value.stretches;
    assert.equal(slideStretches.length, 1, `expected 1 analytic slide stretch over 0.5s, got ${slideStretches.length}`);
    assert.equal(slideStretches[0]!.kind, "slides");
    assert.ok(slide.rampPlaceReads <= 200, `W19: analytic tilted slide must read ramp place O(1) times, got ${slide.rampPlaceReads}`);
    const aSlide: number = g * (slide.sinT - 0.1 * slide.cosT);
    const sSlide: number = 0.5 * aSlide * 0.25;
    const endSlidePos = new Float64Array(3);
    assert.ok(slide.res.value.pieces.place !== null);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(slide.res.value.pieces.place, 0.5, "left", endSlidePos);
    assert.ok(Math.abs(endSlidePos[0]! - (slide.startPos.x + sSlide * slide.cosT)) < 1e-6);
    assert.ok(Math.abs(endSlidePos[1]! - (slide.startPos.y - sSlide * slide.sinT)) < 1e-6);
  });

  test("retains the earliest box hit when a later solid hits sooner, preserves equal-time order, and avoids distant squared-distance overflow (#8177)", (): void => {
    // Ball (radius 0.1) moves at vx = 10 m/s from x = 0 along +X:
    // - Solid 0: compact box centered at x = 1.3 (half 0.2, face at x = 1.1) -> hits at t = 0.10 s
    // - Solid 1: compact box centered at x = 0.8 (half 0.2, face at x = 0.6) -> hits at t = 0.05 s
    // - Solid 2: compact box centered at x = 1.2 (half 0.2, face at x = 1.0, sphere min x ≈ 0.85 > 0.6) -> pruned past 0.05 s
    // - Solid 3: extreme distant box at x = 1e160 (must not overflow squared distance or produce NaN)
    const runOrder = (includeEarlier: boolean) => {
      let solid2Reads: number = 0;
      const rawPlace2 = makeLine("place", [0, 0, 0]);
      const countedPlace2: IAutoMovieStagedCurve = {
        ...rawPlace2,
        coefficients: new Proxy(rawPlace2.coefficients, {
          get: (target, prop) => {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++solid2Reads;
            const val: unknown = Reflect.get(target, prop, target);
            return typeof val === "function" ? val.bind(target) : val;
          },
        }),
      };
      const half = { x: 0.2, y: 0.2, z: 0.2 };
      const solids: AutoMoviePhysicsFlight.ISolid[] = [
        { ...makePlate({ x: 1.3, y: 0, z: 0 }, half), keeps: false },
        ...(includeEarlier ? [{ ...makePlate({ x: 0.8, y: 0, z: 0 }, half), keeps: false }] : []),
        { ...makePlate({ x: 1.2, y: 0, z: 0 }, half, countedPlace2), keeps: false },
        { ...makePlate({ x: 1e160, y: 0, z: 0 }, half), keeps: false },
      ];
      const given = prepareFlightCase(createFindingReport("hr11-earliest"), {
        body: makeBall(0.1, 1),
        gravity: ZERO,
        tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
        outside: null,
        solids,
      }, 0, 1);
      const state = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 10, 0, 0, 0, 0, 0);
      const flown = walkFlight(given, state, 0, 1);
      return { flown, solid2Reads };
    };
    const withEarlier = runOrder(true);
    const withoutEarlier = runOrder(false);
    assert.ok(withEarlier.flown.stopped !== null);
    assert.equal(withEarlier.flown.stopped.solid, 1, "earlier hit at 0.05 s must override earlier-indexed 0.10 s hit");
    assert.ok(Math.abs(withEarlier.flown.stopped.second - 0.05) < 1e-6, `expected 0.05 s, got ${withEarlier.flown.stopped.second}`);
    assert.ok(withoutEarlier.flown.stopped !== null);
    assert.equal(withoutEarlier.flown.stopped.solid, 1, "without solid 1, solid 2 at 0.09 s wins over 0.10 s");
    assert.ok(Math.abs(withoutEarlier.flown.stopped.second - 0.09) < 1e-6);
    // Pruning solid 2 beyond the tightened 0.05 s hit skips findMeeting completely (only startup setup reads remain).
    assert.ok(
      withEarlier.solid2Reads < withoutEarlier.solid2Reads,
      `expected pruned solid2Reads (${withEarlier.solid2Reads}) < unpruned (${withoutEarlier.solid2Reads})`,
    );

    // Equal-time witnesses: solid 0 and solid 1 both have face at x = 0.6 -> deterministic solid 0 wins.
    const half = { x: 0.2, y: 0.2, z: 0.2 };
    const tiedGiven = prepareFlightCase(createFindingReport("hr11-tie"), {
      body: makeBall(0.1, 1),
      gravity: ZERO,
      tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
      outside: null,
      solids: [
        { ...makePlate({ x: 0.8, y: 0, z: 0 }, half), keeps: false },
        { ...makePlate({ x: 0.8, y: 0, z: 0 }, half), keeps: false },
      ],
    }, 0, 1);
    const tiedFlown = walkFlight(tiedGiven, Float64Array.of(0, 0, 0, 0, 0, 0, 1, 10, 0, 0, 0, 0, 0), 0, 1);
    assert.ok(tiedFlown.stopped !== null);
    assert.equal(tiedFlown.stopped.solid, 0, "equal-time witnesses must keep deterministic first-index order");
    assert.ok(Math.abs(tiedFlown.stopped.second - 0.05) < 1e-6);
  });
});

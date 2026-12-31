import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFindingReport } from "../findings/createFindingReport";
import { LOOSE } from "./LOOSE";
import { createState } from "./createState";
import { layArc } from "./layArc";
import { layAttitudes } from "./layAttitudes";
import { layStart } from "./layStart";
import { prepareLoose } from "./prepareLoose";

const { writeSineCosine } = AutoMovieGeometryBinary64Operations;

const POSITION_LIMIT: number = AutoMovieGeometryTolerance.POLICY.maxRelativePosition;
const ROTATION_LIMIT_RAD: number = AutoMovieGeometryMath.radians(AutoMovieGeometryTolerance.POLICY.maxRotationDegrees);

function toVec3(p: readonly [number, number]): { readonly x: number; readonly y: number; readonly z: number } {
  return { x: p[0], y: p[1], z: 0 };
}

/** Relative 2D position error normalized by nonzero local arc extent `whole` (never world origin). */
function relativeArcPositionError(
  actual: readonly [number, number],
  expected: readonly [number, number],
  whole: number,
): number {
  const dx: number = actual[0] - expected[0];
  const dy: number = actual[1] - expected[1];
  return Math.sqrt(dx * dx + dy * dy) / whole;
}

/** Independent exact circular-arc reference using half-angle identities to avoid cancellation. */
function referenceArc(
  whole: number,
  apart: number,
): (way: number) => readonly [along: number, deep: number] {
  if (apart >= whole) return (way) => [(way * apart) / whole, 0];
  let high: number;
  if (apart <= 0) {
    high = Math.PI;
  } else {
    const deficit: number = (whole - apart) / whole;
    let low: number = 0;
    high = Math.PI;
    for (let turn: number = 0; turn < 60; ++turn) {
      const m: number = (low + high) / 2;
      const lhs: number = m < 0.08
        ? m * m * (
            -1 / 6 + m * m * (
              1 / 120 + m * m * (
                -1 / 5040 + m * m * (1 / 362_880 - (m * m) / 39_916_800)
              )
            )
          ) + deficit
        : AutoMovieGeometryMath.sin(m) * whole - apart * m;
      if (lhs > 0) low = m;
      else high = m;
    }
  }
  const radius: number = whole / (2 * high);
  return (way) => {
    const u: number = way / (2 * radius);
    const v: number = high - u;
    return [
      2 * radius * AutoMovieGeometryMath.sin(u) * AutoMovieGeometryMath.cos(v),
      2 * radius * AutoMovieGeometryMath.sin(u) * AutoMovieGeometryMath.sin(v),
    ];
  };
}

/** Matched pre-optimization `layArc` iterative Newton control (`2 * EPS` stop) for same-input trig work counts. */
function oldLayArc(
  whole: number,
  apart: number,
  readTrig: typeof writeSineCosine,
): (way: number) => readonly [along: number, deep: number] {
  if (apart >= whole) return (way) => [(way * apart) / whole, 0];
  const trig: Float64Array = new Float64Array(2);
  let low: number = 0;
  let high: number = Math.PI;
  if (apart > 0) {
    let guess: number = Math.sqrt(6 * (1 - apart / whole));
    for (let turn: number = 0; turn < 60; ++turn) {
      readTrig(guess, trig, 0);
      const f: number = trig[0]! * whole - apart * guess;
      if (Math.abs(f) <= 2 * Number.EPSILON * whole * Math.max(1, guess)) {
        high = guess;
        break;
      }
      if (f > 0) low = guess;
      else high = guess;
      const df: number = trig[1]! * whole - apart;
      const cand: number = df < 0 ? guess - f / df : 0;
      guess = cand > low && cand < high ? cand : 0.5 * (low + high);
    }
  }
  readTrig(high, trig, 0);
  const sinHigh: number = trig[0]!;
  const cosHigh: number = trig[1]!;
  const radius: number = whole / (2 * high);
  const oneMinusCosHigh: number = cosHigh >= 0 ? (sinHigh * sinHigh) / (1 + cosHigh) : 1 - cosHigh;
  return (way) => {
    const angle: number = high - way / radius;
    readTrig(angle, trig, 0);
    const sinA: number = trig[0]!;
    const cosA: number = trig[1]!;
    const oneMinusCosA: number = cosA >= 0 ? (sinA * sinA) / (1 + cosA) : 1 - cosA;
    return [radius * (sinHigh - sinA), radius * (oneMinusCosHigh - oneMinusCosA)];
  };
}

function stillCurve(kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.from(values.flatMap((v) => [v, 0, 0, 0])),
  };
}

function makeBentCordCase(
  segmentLengths: readonly number[],
  apart: number,
  offset: readonly [number, number, number] = [0, 0, 0],
  distance: number = 0.001,
) {
  const rest: number[] = [0, 0, 0];
  let x: number = 0;
  for (const len of segmentLengths) {
    x += len;
    rest.push(x, 0, 0);
  }
  const endIdx: number = segmentLengths.length;
  const cord: IAutoMovieRigLooseCord = {
    type: "cord",
    id: "arc-cord",
    closed: false,
    radius: 0.004,
    density: 0.1,
    stretch: null,
    bend: 0.01,
    twist: 0.01,
    damping: 0.2,
    material: "hemp",
    rest: Float64Array.from(rest),
    fixed: [{
      link: "root",
      points: Uint32Array.of(0, endIdx),
      at: Float64Array.of(0, 0, 0, apart, 0, 0),
    }],
  };
  const rig: IAutoMovieResolvedRig = {
    rig: {
      type: "rig",
      id: "arc",
      links: [{ id: "root", mass: null, solids: [] }],
      materials: [{ id: "hemp" }],
      loose: [cord],
    },
    digest: "arc",
    links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
    coordinates: [],
    sites: [],
    shares: [],
    couplings: [],
    ends: [],
    carriers: [],
    symmetries: [],
    mass: null,
  };
  const report = createFindingReport(LOOSE);
  const one = prepareLoose(report, {
    bodies: [{
      body: 0,
      rig,
      loose: [0],
      shape: [],
      pieces: {
        body: 0,
        interval: { start: 0, end: 1 },
        holder: -1,
        place: stillCurve("place", offset),
        attitude: stillCurve("attitude", [0, 0, 0, 1]),
        coordinates: [],
        still: new Float64Array(0),
      },
    }],
    led: [],
    holds: [],
    contacts: [],
    changes: [],
    laws: [],
    gravity: { x: 0, y: -9.81, z: 0 },
    tolerance: { distance, angle: 0.1, time: 0.001 },
    interval: { start: 0, end: 1 },
    start: "settled",
    most: 1e7,
  });
  return { report, one };
}

describe("layArc closed-form and shortest-piece refined arc placement", (): void => {
  test("stays within <= 0.5% relative position error with real pose controls, setup+sample trig counts vs old Newton, and nonzero approximation", (): void => {
    // Real measured arc pose controls below (0.49%), at inclusive (0.50%), and above (0.51%) local extent `whole`,
    // verified via shared `AutoMovieGeometryTolerance.withinPosition` both at origin and under translation (+1000, -500).
    const wholeProbe: number = 200;
    const basePt = referenceArc(wholeProbe, 100)(100);
    for (const shift of [[0, 0], [1000, -500]] as const) {
      const shiftedExp: readonly [number, number] = [basePt[0] + shift[0], basePt[1] + shift[1]];
      for (const [rel, shouldPass] of [[0.0049, true], [0.005, true], [0.0051, false]] as const) {
        const shiftedAct: readonly [number, number] = [shiftedExp[0] + rel * wholeProbe, shiftedExp[1]];
        assert.equal(
          AutoMovieGeometryTolerance.withinPosition(toVec3(shiftedAct), toVec3(shiftedExp), wholeProbe),
          shouldPass,
          `shift=${shift.join(",")} rel=${rel}`,
        );
      }
    }

    const ratios: readonly number[] = [0, 0.001, 0.05, 0.25, 0.49, 0.5, 0.51, 0.9, 0.99, 0.9999, 0.999999, 1];
    const shares: readonly number[] = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
    let maxObservedRelErr: number = 0;
    for (const whole of [0.01, 1, 100]) {
      for (const ratio of ratios) {
        const apart: number = ratio * whole;
        const expected = referenceArc(whole, apart);
        let newTrigCalls: number = 0;
        const countedNew: typeof writeSineCosine = (angle, out, offset) => {
          ++newTrigCalls;
          writeSineCosine(angle, out, offset);
        };
        const arc = layArc(whole, apart, undefined, countedNew);
        const setupCalls: number = newTrigCalls;
        const expectedSetupCalls: number = apart >= whole ? 0 : 1;
        assert.equal(setupCalls, expectedSetupCalls, `ratio=${ratio}: setup=${setupCalls}`);

        // Compare endpoint against BOTH actual target [apart, 0] and independent reference.
        const endPoint = arc(whole);
        assert.ok(
          AutoMovieGeometryTolerance.withinPosition(toVec3(endPoint), toVec3([apart, 0]), whole),
          `whole=${whole} ratio=${ratio} pinned end err=${relativeArcPositionError(endPoint, [apart, 0], whole)}`,
        );

        for (const share of shares) {
          const way: number = share * whole;
          const actual = arc(way);
          const exp = expected(way);
          const relErr: number = relativeArcPositionError(actual, exp, whole);
          if (relErr > maxObservedRelErr) maxObservedRelErr = relErr;
          assert.ok(
            AutoMovieGeometryTolerance.withinPosition(toVec3(actual), toVec3(exp), whole),
            `whole=${whole}, ratio=${ratio}, share=${share}: relErr=${relErr} > ${POSITION_LIMIT}`,
          );
          // Mirror symmetry against actual target chord [apart, 0] within policy + exact internal symmetry.
          const mirror = arc(whole - way);
          assert.ok(Math.abs(actual[0] + mirror[0] - endPoint[0]) <= 8 * Number.EPSILON * whole);
          assert.ok(Math.abs(actual[1] - mirror[1]) <= 8 * Number.EPSILON * whole);
        }
        const totalNewCalls: number = newTrigCalls;
        // Matched same-input old Newton control on interior ratios proves strictly fewer total (setup + sample) trig calls.
        if (whole === 1 && ratio > 0 && ratio < 1) {
          let oldTrigCalls: number = 0;
          const oldArc = oldLayArc(whole, apart, (angle, out, offset) => {
            ++oldTrigCalls;
            writeSineCosine(angle, out, offset);
          });
          const oldSetupCalls: number = oldTrigCalls;
          for (const share of shares) {
            const way: number = share * whole;
            oldArc(way);
            oldArc(whole - way);
          }
          oldArc(whole);
          const minOldSetup: number = ratio <= 0.9999 ? 4 : 3;
          assert.ok(oldSetupCalls >= minOldSetup, `old Newton control at ratio=${ratio} only took ${oldSetupCalls} setup calls`);
          assert.ok(
            totalNewCalls < oldTrigCalls,
            `ratio=${ratio}: total new trig calls ${totalNewCalls} must be < old ${oldTrigCalls}`,
          );
        }
        const startPt = arc(0);
        assert.ok(Math.abs(startPt[0]) <= 4 * Number.EPSILON * whole);
        assert.ok(Math.abs(startPt[1]) <= 4 * Number.EPSILON * whole);
      }
    }
    assert.ok(
      maxObservedRelErr > 1e-5 && maxObservedRelErr <= POSITION_LIMIT,
      `expected nonzero approximation in (1e-5, 0.005], got ${maxObservedRelErr}`,
    );
  });

  test("pins short final piece (0.0001) through layStart -> createState -> layAttitudes within <= 0.5 deg and <= 0.5% across ratios, scales, translations, and missing-side warning", (): void => {
    // Exact auditor counterexample: whole = 1, apart = 0.5, final piece = 0.0001, plus both sides of 0.5 and near-taut.
    for (const scale of [0.01, 1, 100]) {
      const segs: readonly number[] = [0.3333 * scale, 0.3333 * scale, 0.3333 * scale, 0.0001 * scale];
      const whole: number = scale;
      const offset: readonly [number, number, number] = [100 * scale, -50 * scale, 25 * scale];
      for (const ratio of [0.49, 0.5, 0.51, 0.99, 0.9999]) {
        const apart: number = ratio * whole;
        const { report, one } = makeBentCordCase(segs, apart, offset, 0.001 * scale);
        const start = layStart(one, 0);
        const state = createState(one, start, 0, one.rest);
        const attitudes = layAttitudes(one, state.bases, state.places, new Map());

        // Independent exact pinned arc places and attitudes.
        const ref = referenceArc(whole, apart);
        const refPlaces: Float64Array = new Float64Array(start.places.length);
        let way: number = 0;
        for (let i: number = 0; i < segs.length; ++i) {
          const [along, deep] = ref(way);
          refPlaces[3 * i] = offset[0] + along;
          refPlaces[3 * i + 1] = offset[1] - deep;
          refPlaces[3 * i + 2] = offset[2];
          way += segs[i]!;
        }
        // Pin final endpoint separately, matching layStart.ts:276.
        refPlaces[3 * segs.length] = offset[0] + apart;
        refPlaces[3 * segs.length + 1] = offset[1];
        refPlaces[3 * segs.length + 2] = offset[2];
        const refAttitudes = layAttitudes(one, state.bases, refPlaces, new Map());

        // Compare pinned final short edge length (<= 0.5% of 0.0001 * scale) and direction angle (<= 0.5 deg).
        const lastIdx: number = segs.length;
        const prevIdx: number = segs.length - 1;
        const ax: number = start.places[3 * lastIdx]! - start.places[3 * prevIdx]!;
        const ay: number = start.places[3 * lastIdx + 1]! - start.places[3 * prevIdx + 1]!;
        const az: number = start.places[3 * lastIdx + 2]! - start.places[3 * prevIdx + 2]!;
        const rx: number = refPlaces[3 * lastIdx]! - refPlaces[3 * prevIdx]!;
        const ry: number = refPlaces[3 * lastIdx + 1]! - refPlaces[3 * prevIdx + 1]!;
        const rz: number = refPlaces[3 * lastIdx + 2]! - refPlaces[3 * prevIdx + 2]!;
        const aLen: number = Math.sqrt(ax * ax + ay * ay + az * az);
        const rLen: number = Math.sqrt(rx * rx + ry * ry + rz * rz);
        assert.ok(
          AutoMovieGeometryTolerance.withinSize(aLen, rLen),
          `scale=${scale} ratio=${ratio}: pinned short last edge lenRelErr=${Math.abs(aLen - rLen) / rLen} > 0.005`,
        );
        const cosAng: number = Math.min(1, Math.max(-1, (ax * rx + ay * ry + az * rz) / (aLen * rLen)));
        const dirErrRad: number = AutoMovieGeometryMath.acos(cosAng);
        assert.ok(
          dirErrRad <= ROTATION_LIMIT_RAD,
          `scale=${scale} ratio=${ratio}: pinned short last edge dirErr=${AutoMovieGeometryMath.degrees(dirErrRad)} deg > 0.5`,
        );

        // Compare resulting composed attitudes for every piece including the short last piece.
        for (let p: number = 0; p < segs.length; ++p) {
          const qa = { x: attitudes[4 * p]!, y: attitudes[4 * p + 1]!, z: attitudes[4 * p + 2]!, w: attitudes[4 * p + 3]! };
          const qr = { x: refAttitudes[4 * p]!, y: refAttitudes[4 * p + 1]!, z: refAttitudes[4 * p + 2]!, w: refAttitudes[4 * p + 3]! };
          assert.ok(
            AutoMovieGeometryTolerance.withinRotation(qa, qr),
            `scale=${scale} ratio=${ratio} piece=${p}: attitude exceeds 0.5 deg`,
          );
        }

        // Missing-side warning fires iff deep > distance, while retained state stays usable.
        const deep: number = Math.sqrt(Math.max(0, whole * whole - apart * apart)) / 2;
        const missingWarnings = report.findings.filter(({ kind }) => kind === "missing");
        assert.equal(missingWarnings.length, deep > 0.001 * scale ? 1 : 0);
      }
    }

    // Tight short-piece tolerance still uses strictly fewer setup trig calls than old 2*EPS Newton.
    let tightNew: number = 0;
    layArc(1, 0.5, 0.005 * 0.0001, (angle, out, offset) => {
      ++tightNew;
      writeSineCosine(angle, out, offset);
    });
    let tightOld: number = 0;
    oldLayArc(1, 0.5, (angle, out, offset) => {
      ++tightOld;
      writeSineCosine(angle, out, offset);
    });
    assert.ok(tightNew >= 2 && tightNew < tightOld, `tight polish setup calls=${tightNew} vs old=${tightOld}`);
  });

  test("guards whole <= 0, proves zero-length leg finding at caller, and preserves boundary shapes and bit-identical interleaved sampling", (): void => {
    // Helper contract guard: whole <= 0 never divides by zero or produces NaN/Infinity.
    const degenerate = layArc(0, 0);
    assert.deepEqual(degenerate(0), [0, 0]);
    assert.deepEqual(degenerate(0.5), [0, 0]);

    // Caller exclusion proof: zero-length piece emits a located range finding in prepareLoose and layStart stays finite.
    const { report, one } = makeBentCordCase([0, 0], 0);
    assert.ok(report.findings.some(({ kind }) => kind === "range"), "zero-length leg must emit a located range finding");
    const laid = layStart(one, 0);
    for (let i: number = 0; i < laid.places.length; ++i)
      assert.ok(!AutoMovieGeometryMath.overflowsBinary64(laid.places[i]!), `non-finite coordinate at ${i}`);

    // Taut chord (apart >= whole) lies exactly on the chord with zero sag.
    const flat = layArc(2, 2);
    assert.deepEqual(flat(0), [0, 0]);
    assert.deepEqual(flat(0.5), [0.5, 0]);
    assert.deepEqual(flat(2), [2, 0]);

    // Closed circle (apart === 0) peaks at diameter whole / pi at midpoint.
    const loop = layArc(2, 0);
    const [midAlong, midDeep] = loop(1);
    assert.ok(Math.abs(midAlong) <= 4 * Number.EPSILON * 2);
    assert.ok(Math.abs(midDeep - 2 / Math.PI) <= 4 * Number.EPSILON * 2);

    // Interleaved forward, backward, and repeated reads across two closures match bit-for-bit.
    const arcA = layArc(3, 1.5);
    const arcB = layArc(5, 4.5);
    const samplesA: readonly (readonly [number, number])[] = [0.2, 1.5, 2.7].map((w) => arcA(w));
    const samplesB: readonly (readonly [number, number])[] = [0.5, 2.5, 4.2].map((w) => arcB(w));
    for (let i: number = 2; i >= 0; --i) {
      const againB = arcB([0.5, 2.5, 4.2][i]!);
      const againA = arcA([0.2, 1.5, 2.7][i]!);
      assert.ok(Object.is(againA[0], samplesA[i]![0]) && Object.is(againA[1], samplesA[i]![1]));
      assert.ok(Object.is(againB[0], samplesB[i]![0]) && Object.is(againB[1], samplesB[i]![1]));
    }
  });
});

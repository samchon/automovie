import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import { AutoMovieMotionWalk } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { axisAngleQuaternion } from "./internal/axisAngleQuaternion.ts";
import { createAircraftRig } from "./internal/createAircraftRig.ts";
import { createBipedRig } from "./internal/createBipedRig.ts";
import { createDeckRig } from "./internal/createDeckRig.ts";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const HIP_HEIGHT: number = 0.92;

function instantRef(id: string): { readonly type: "instant"; readonly id: string } {
  return { type: "instant", id };
}

/** Bit-for-bit binary64 equality on every numeric output and active relation of two samples. */
function assertSampleBitExact(
  actual: IAutoMovieStagedSample,
  expected: IAutoMovieStagedSample,
  label: string,
): void {
  assert.ok(Object.is(actual.second, expected.second), `${label}: second mismatch`);
  assert.equal(actual.side, expected.side, `${label}: side mismatch`);
  assert.deepEqual(actual.relations, expected.relations, `${label}: relations mismatch`);
  assert.equal(actual.bodies.length, expected.bodies.length, `${label}: body count mismatch`);
  for (let b: number = 0; b < expected.bodies.length; ++b) {
    const ab = actual.bodies[b]!;
    const eb = expected.bodies[b]!;
    assert.equal(ab.type, eb.type, `${label}: body ${b} type mismatch`);
    if (ab.type !== "present" || eb.type !== "present") continue;
    assert.equal(ab.frames.length, eb.frames.length);
    for (let i: number = 0; i < eb.frames.length; ++i)
      assert.ok(Object.is(ab.frames[i], eb.frames[i]), `${label}: body ${b} frame[${i}]`);
    assert.equal(ab.values.length, eb.values.length);
    for (let i: number = 0; i < eb.values.length; ++i)
      assert.ok(Object.is(ab.values[i], eb.values[i]), `${label}: body ${b} value[${i}]`);
    assert.ok(ab.rates !== null && eb.rates !== null);
    for (let i: number = 0; i < eb.rates.length; ++i)
      assert.ok(Object.is(ab.rates[i], eb.rates[i]), `${label}: body ${b} rate[${i}]`);
    assert.ok(ab.velocities !== null && eb.velocities !== null);
    for (let i: number = 0; i < eb.velocities.length; ++i)
      assert.ok(Object.is(ab.velocities[i], eb.velocities[i]), `${label}: body ${b} velocity[${i}]`);
  }
}

function deterministicShuffle(length: number, seed: number): number[] {
  const order: number[] = Array.from({ length }, (_, i) => i);
  let state: number = seed;
  for (let i: number = length - 1; i > 0; --i) {
    state = (state * 1664525 + 1013904223) % 4294967296;
    const j: number = state % (i + 1);
    const tmp: number = order[i]!;
    order[i] = order[j]!;
    order[j] = tmp;
  }
  return order;
}

function buildWalkStaging(): IAutoMovieStaging {
  return {
    type: "staging",
    id: "seek-parity-walk",
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    tolerance: { distance: 0.005, angle: 1, time: 0.001 },
    end: instantRef("stop"),
    bodies: [
      { id: "floor", fixed: true, rig: createDeckRig("floor", 10), start: { in: { type: "world" }, place: { position: ZERO, rotation: IDENTITY } } },
      { id: "walker", rig: createBipedRig("walker"), start: { in: { type: "world" }, place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY } } },
    ],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "stop", at: { type: "second", second: 2.2 } },
      AutoMovieMotionWalk.flat({
        id: "walk",
        from: instantRef("start"),
        body: "walker",
        distance: 1.25,
        steps: 4,
        duration: 2.2,
      }),
    ],
  };
}

function buildBankedStaging(): IAutoMovieStaging {
  const qMid = axisAngleQuaternion({ x: 0, y: 0, z: 1 }, Math.PI / 6);
  return {
    type: "staging",
    id: "seek-parity-banked",
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    tolerance: { distance: 0.01, angle: 0.5, time: 0.001 },
    end: instantRef("t2"),
    bodies: [
      { id: "plane", rig: createAircraftRig("plane"), start: { in: { type: "world" }, place: { position: { x: 0, y: 50, z: 0 }, rotation: IDENTITY } } },
    ],
    statements: [
      { type: "instant", id: "t0", at: { type: "second", second: 0 } },
      { type: "instant", id: "t1", at: { type: "second", second: 1.0 } },
      { type: "instant", id: "t2", at: { type: "second", second: 2.0 } },
      {
        type: "base",
        id: "flight",
        body: "plane",
        during: { type: "interval", from: instantRef("t0"), to: instantRef("t2") },
        pace: { type: "keyed" },
        keys: [],
        root: {
          in: { type: "world" },
          keys: [
            { at: instantRef("t0"), place: { position: { x: 0, y: 50, z: 0 }, rotation: IDENTITY } },
            { at: instantRef("t1"), place: { position: { x: 20, y: 50, z: 40 }, rotation: qMid } },
            { at: instantRef("t2"), place: { position: { x: 50, y: 50, z: 60 }, rotation: IDENTITY } },
          ],
        },
      },
    ],
  };
}

function verifyMotionSeekParity(motion: IAutoMovieStagedMotion, label: string): void {
  const end: number = motion.interval.end;
  // Combine 24 fps, 60 fps, 120 fps timestamps plus every declared instant seam.
  const timeSet = new Set<number>([0, end]);
  for (const fps of [24, 60, 120]) {
    const count: number = Math.min(24, Math.max(4, Math.round(end * fps)));
    for (let i: number = 0; i <= count; ++i) timeSet.add((end * i) / count);
  }
  for (const { second } of motion.instants)
    if (second !== null && second >= 0 && second <= end) timeSet.add(second);

  const times: readonly number[] = [...timeSet].sort((a, b) => a - b);
  const queries: readonly { readonly second: number; readonly side: "left" | "right" }[] =
    times.flatMap((second) => [
      { second, side: "left" as const },
      { second, side: "right" as const },
    ]);

  // 1. Forward sequential baseline reader.
  const forwardReader = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;
  const baseline: IAutoMovieStagedSample[] = queries.map(({ second, side }) =>
    forwardReader.read({ second, side, rates: true }));

  // 2. First-read-late: fresh reader whose very first query is a late interior seam.
  const lateIndex: number = Math.floor(queries.length * 0.73);
  const lateReader = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;
  const lateFirst = lateReader.read({ ...queries[lateIndex]!, rates: true });
  assertSampleBitExact(lateFirst, baseline[lateIndex]!, `${label} first-late`);

  // 3. Reverse order on a fresh reader.
  const reverseReader = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;
  for (let i: number = queries.length - 1; i >= 0; --i) {
    const sample = reverseReader.read({ ...queries[i]!, rates: true });
    assertSampleBitExact(sample, baseline[i]!, `${label} reverse[${i}]`);
  }

  // 4. Shuffled order on a fresh reader.
  const shuffledReader = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;
  const shuffledOrder: number[] = deterministicShuffle(queries.length, 9577);
  for (const index of shuffledOrder) {
    const sample = shuffledReader.read({ ...queries[index]!, rates: true });
    assertSampleBitExact(sample, baseline[index]!, `${label} shuffled[${index}]`);
  }

  // 5. Repeated reads at identical timestamps and interleaved reads across two readers.
  const readerA = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;
  const readerB = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;
  for (const index of [lateIndex, 0, queries.length - 1, Math.floor(queries.length / 3)]) {
    const q = queries[index]!;
    const a1 = readerA.read({ ...q, rates: true });
    const b1 = readerB.read({ ...queries[queries.length - 1 - index]!, rates: true });
    const a2 = readerA.read({ ...q, rates: true });
    assertSampleBitExact(a1, baseline[index]!, `${label} repeatA1[${index}]`);
    assertSampleBitExact(a2, baseline[index]!, `${label} repeatA2[${index}]`);
    assertSampleBitExact(b1, baseline[queries.length - 1 - index]!, `${label} interleaveB[${index}]`);
  }
}

describe("Animator acceptance — Arbitrary, first-late, reversed, shuffled and repeated seek parity", (): void => {
  test.each([
    ["banked-aircraft-turn", buildBankedStaging],
    ["stationary-walk-phasePose", buildWalkStaging],
  ] as const)("every non-sequential seek order matches forward playback bit-for-bit for %s with zero compiler work during reads", (_name, build): void => {
    let playbackEvents: number = 0;
    let duringPlayback: boolean = false;
    const compiler = new AutoMovieCompiler({
      observe: () => {
        if (duringPlayback) ++playbackEvents;
      },
    });
    try {
      const staging = build();
      const compiled = compiler.staging.compile({ staging });
      assert.ok(compiled.success && compiled.value !== null, compiled.success ? "" : JSON.stringify(compiled.errors));
      duringPlayback = true;
      try {
        verifyMotionSeekParity(compiled.value.motion, staging.id);
      } finally {
        duringPlayback = false;
      }
      assert.equal(playbackEvents, 0, "Playback seeks must trigger zero compiler/solver work");
    } finally {
      compiler.close();
    }
  });
});

import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMassMovement,
  AutoMovieKinematicsMassSupport,
  AutoMovieKinematicsMotionPlaying,
} from "@automovie/kinematics";
import {
  AutoMovieMotionGesture,
  AutoMovieMotionHousehold,
  AutoMovieMotionTraversal,
  AutoMovieMotionWalk,
} from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { assertJointLimits } from "./internal/assertJointLimits";
import { createBipedRig } from "./internal/createBipedRig";
import { createDeckRig } from "./internal/createDeckRig";
import { buildDeclarativeTemplateScenarios } from "./internal/declarativeTemplateScenarios";
import { readSiteWorld } from "./internal/readSiteWorld";

const FORBIDDEN_PHYSICS_SERVICES: readonly string[] = [
  "stagingCompilation.mass",
  "stagingCompilation.flight",
  "stagingCompilation.loose",
  "stagingCompilation.lag",
  "stagingCompilation.loadReader",
];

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
    for (let i: number = 0; i < eb.frames.length; ++i)
      assert.ok(Object.is(ab.frames[i], eb.frames[i]), `${label}: body ${b} frame[${i}]`);
    for (let i: number = 0; i < eb.values.length; ++i)
      assert.ok(Object.is(ab.values[i], eb.values[i]), `${label}: body ${b} value[${i}]`);
    assert.ok(ab.rates !== null && eb.rates !== null);
    for (let i: number = 0; i < eb.rates.length; ++i)
      assert.ok(Object.is(ab.rates[i], eb.rates[i]), `${label}: body ${b} rate[${i}]`);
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

function verifyArbitrarySeekParity(motion: IAutoMovieStagedMotion, label: string): void {
  const end: number = motion.interval.end;
  const times: number[] = [];
  for (let i: number = 0; i <= 12; ++i) times.push((end * i) / 12);
  const queries = times.flatMap((second) => [
    { second, side: "left" as const },
    { second, side: "right" as const },
  ]);

  const forward = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;
  const baseline = queries.map((q) => forward.read({ ...q, rates: true }));

  // Reverse order on a fresh reader.
  const reverse = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;
  for (let i: number = queries.length - 1; i >= 0; --i) {
    assertSampleBitExact(
      reverse.read({ ...queries[i]!, rates: true }),
      baseline[i]!,
      `${label} reverse[${i}]`,
    );
  }

  // Shuffled order on a fresh reader (starting from a late interior sample).
  const shuffled = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;
  const order: number[] = deterministicShuffle(queries.length, 9581);
  for (const idx of order) {
    assertSampleBitExact(
      shuffled.read({ ...queries[idx]!, rates: true }),
      baseline[idx]!,
      `${label} shuffled[${idx}]`,
    );
  }
}

describe("Animator acceptance — Declarative traversal, household, and conversational templates", (): void => {
  test.each(buildDeclarativeTemplateScenarios())(
    "$name compiles cleanly with zero physics, obeys joint limits, and matches forward/reverse/shuffled seeks bit-for-bit",
    ({ name, staging, actors, endSecond }): void => {
      const spyMassMove = vi.spyOn(AutoMovieKinematicsMassMovement, "move");
      const spySupportMeasure = vi.spyOn(AutoMovieKinematicsMassSupport, "measure");
      const events: Record<string, number> = {};
      let duringPlayback: boolean = false;
      let playbackEvents: number = 0;
      const compiler = new AutoMovieCompiler({
        observe: (event: { readonly name: string; readonly type: string }): void => {
          const key: string = `${event.name}.${event.type}`;
          events[key] = (events[key] ?? 0) + 1;
          if (duringPlayback) ++playbackEvents;
        },
      });
      try {
        const compiled = compiler.staging.compile({ staging });
        for (const service of FORBIDDEN_PHYSICS_SERVICES) {
          for (const [key, count] of Object.entries(events)) {
            if (key.startsWith(`${service}.`) && count > 0)
              assert.fail(`${name} invoked forbidden physics service ${key}`);
          }
        }
        assert.equal(spyMassMove.mock.calls.length, 0, `${name}: moveMass must not run`);
        assert.equal(spySupportMeasure.mock.calls.length, 0, `${name}: supportMeasure must not run`);
        assert.ok(compiled.success && compiled.value !== null, `${name}: ${compiled.success ? "" : JSON.stringify(compiled.errors)}`);

        const { motion } = compiled.value;
        const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
        assert.ok(prepared.success, `${name}: prepare failed`);
        const reader = prepared.value;

        duringPlayback = true;
        try {
          // Verify joint limits across the timeline.
          for (let i: number = 0; i <= 20; ++i) {
            const second: number = (endSecond * i) / 20;
            const sample = reader.read({ second, side: i === 20 ? "left" : "right" });
            for (const actor of actors) assertJointLimits(motion, sample, actor);
          }
          // Verify bit-for-bit arbitrary seek parity.
          verifyArbitrarySeekParity(motion, name);
        } finally {
          duringPlayback = false;
        }
        assert.equal(playbackEvents, 0, `${name}: seeks must trigger zero compiler work`);
      } finally {
        compiler.close();
        spyMassMove.mockRestore();
        spySupportMeasure.mockRestore();
      }
    },
  );

  test("symbolic retiming scales emitted beat timestamps proportionally without local arithmetic", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const runFor = (duration: number, leadInDuration: number): number => {
        const staging = {
          type: "staging" as const,
          id: `retime-${duration}-${leadInDuration}`,
          gravity: { x: 0, y: -9.81, z: 0 },
          clearance: null,
          tolerance: { distance: 0.005, angle: 1, time: 0.001 },
          end: { type: "instant" as const, id: "stop" },
          bodies: [
            { id: "floor", fixed: true, rig: createDeckRig("floor", 10), start: { in: { type: "world" as const }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
            { id: "actor", rig: createBipedRig("actor"), start: { in: { type: "world" as const }, place: { position: { x: 0, y: 0.92, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
          ],
          statements: [
            { type: "instant" as const, id: "t0", at: { type: "second" as const, second: 0 } },
            { type: "instant" as const, id: "stop", at: { type: "second" as const, second: leadInDuration + duration + 0.5 } },
            ...(leadInDuration > 0
              ? [
                  AutoMovieMotionWalk.flat({
                    id: "leadIn",
                    from: { type: "instant", id: "t0" },
                    body: "actor",
                    distance: 0.6,
                    steps: 2,
                    duration: leadInDuration,
                  }),
                ]
              : []),
            AutoMovieMotionTraversal.trayCarry({
              id: "tray",
              from: { type: "instant", id: leadInDuration > 0 ? "leadIn/end" : "t0" },
              body: "actor",
              distance: 1.0,
              steps: 4,
              duration,
            }),
          ],
        };
        const compiled = compiler.staging.compile({ staging });
        assert.ok(compiled.success && compiled.value !== null, compiled.success ? "" : JSON.stringify(compiled.errors));
        const mid2 = compiled.value.motion.instants.find(({ statement }) =>
          statement.path[0] === "tray" && statement.path.at(-1) === "mid2");
        assert.ok(mid2 && mid2.second !== null);
        return mid2.second;
      };
      const baseMid: number = runFor(2.0, 0);
      const doubledMid: number = runFor(4.0, 0);
      const chainedMid: number = runFor(2.0, 1.5);
      assert.ok(Math.abs(doubledMid - 2 * baseMid) <= 1e-9, `doubled=${doubledMid}, 2*base=${2 * baseMid}`);
      assert.ok(Math.abs((chainedMid - 1.5) - baseMid) <= 1e-9, `chained=${chainedMid}, base+1.5=${baseMid + 1.5}`);
    } finally {
      compiler.close();
    }
  });

  test("key kinematic goals: stairCarry rises, aboutFace turns 180 deg, converse layers over walk without altering root", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const scenarios = buildDeclarativeTemplateScenarios();
      // 1. stairCarry rises vertically across 3 step elevations (4 steps -> 3*0.14 = 0.42 m).
      const stair = scenarios.find((s) => s.name === "traversal.stairCarry")!;
      const stairComp = compiler.staging.compile({ staging: stair.staging });
      assert.ok(stairComp.success && stairComp.value !== null);
      const stairReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: stairComp.value.motion }).value!;
      const stairStart = readSiteWorld(stairComp.value.motion, stairReader.read({ second: 0, side: "right" }), "actor");
      const stairEnd = readSiteWorld(stairComp.value.motion, stairReader.read({ second: stair.endSecond, side: "left" }), "actor");
      assert.ok(Math.abs((stairEnd.position.y - stairStart.position.y) - 0.42) <= 0.03, `stair rise=${stairEnd.position.y - stairStart.position.y}`);

      // 2. aboutFace rotates facing direction 180 degrees (+Z -> -Z).
      const turn = scenarios.find((s) => s.name === "traversal.aboutFace")!;
      const turnComp = compiler.staging.compile({ staging: turn.staging });
      assert.ok(turnComp.success && turnComp.value !== null);
      const turnReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: turnComp.value.motion }).value!;
      const turnEnd = readSiteWorld(turnComp.value.motion, turnReader.read({ second: turn.endSecond, side: "left" }), "actor");
      const { x, y, z, w } = turnEnd.rotation;
      const forwardZ: number = 1 - 2 * (x * x + y * y);
      assert.ok(forwardZ < -0.95, `aboutFace must face -Z, got forwardZ=${forwardZ} (q=${x},${y},${z},${w})`);

      // 3. Layering Gesture.converse over Walk.flat preserves exact walk root trajectory while moving arm.
      const walkOnly = {
        type: "staging" as const,
        id: "walk-only-baseline",
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        tolerance: { distance: 0.005, angle: 1, time: 0.001 },
        end: { type: "instant" as const, id: "stop" },
        bodies: [
          { id: "floor", fixed: true, rig: createDeckRig("floor", 10), start: { in: { type: "world" as const }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
          { id: "actor", rig: createBipedRig("actor"), start: { in: { type: "world" as const }, place: { position: { x: 0, y: 0.92, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
        ],
        statements: [
          { type: "instant" as const, id: "start", at: { type: "second" as const, second: 0 } },
          { type: "instant" as const, id: "stop", at: { type: "second" as const, second: 2.2 } },
          AutoMovieMotionWalk.flat({ id: "walkBase", from: { type: "instant", id: "start" }, body: "actor", distance: 1.0, steps: 4, duration: 2.2 }),
        ],
      };
      const walkWithGesture = {
        ...walkOnly,
        id: "walk-with-converse",
        statements: [
          ...walkOnly.statements,
          AutoMovieMotionGesture.converse({ id: "say", from: { type: "instant", id: "start" }, body: "actor", kind: "indicate", duration: 1.8 }),
        ],
      };
      const cWalk = compiler.staging.compile({ staging: walkOnly });
      const cBoth = compiler.staging.compile({ staging: walkWithGesture });
      assert.ok(cWalk.success && cWalk.value !== null && cBoth.success && cBoth.value !== null);
      const rWalk = AutoMovieKinematicsMotionPlaying.prepare({ motion: cWalk.value.motion }).value!;
      const rBoth = AutoMovieKinematicsMotionPlaying.prepare({ motion: cBoth.value.motion }).value!;
      const sWalk = rWalk.read({ second: 1.0, side: "right" });
      const sBoth = rBoth.read({ second: 1.0, side: "right" });
      const rootWalk = readSiteWorld(cWalk.value.motion, sWalk, "actor");
      const rootBoth = readSiteWorld(cBoth.value.motion, sBoth, "actor");
      assert.ok(Object.is(rootWalk.position.z, rootBoth.position.z), "converse must not alter walk root z");
      const handWalk = readSiteWorld(cWalk.value.motion, sWalk, "actor", "rightKnuckles");
      const handBoth = readSiteWorld(cBoth.value.motion, sBoth, "actor", "rightKnuckles");
      assert.ok(handBoth.position.y > handWalk.position.y + 0.15, "converse indicate must visibly raise gesturing hand");

      // 4. Household tablePass coordinates both actors on one clock.
      const pass = scenarios.find((s) => s.name === "household.tablePass")!;
      const passComp = compiler.staging.compile({ staging: pass.staging });
      assert.ok(passComp.success && passComp.value !== null);
      const passReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: passComp.value.motion }).value!;
      const passMid = passReader.read({ second: 0.9, side: "right" });
      const giverHand = readSiteWorld(passComp.value.motion, passMid, "giver", "rightKnuckles");
      const receiverHand = readSiteWorld(passComp.value.motion, passMid, "receiver", "rightKnuckles");
      assert.ok(giverHand.position.z > 0.25, `giver hand must reach forward across table: z=${giverHand.position.z}`);
      assert.ok(receiverHand.position.z < 0.75, `receiver hand must reach forward across table: z=${receiverHand.position.z}`);
      // Unused symbol guard: verify AutoMovieMotionHousehold is re-exported from package root.
      assert.equal(typeof AutoMovieMotionHousehold.wipeSurface, "function");
    } finally {
      compiler.close();
    }
  });
});

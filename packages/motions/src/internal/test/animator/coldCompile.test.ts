import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieKinematicsBaseLaying,
  AutoMovieKinematicsMomentTimes,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsMotionWriting,
  AutoMovieKinematicsPhaseCut,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsStagingReading,
  AutoMovieKinematicsStatementReads,
  AutoMovieKinematicsTimeSetting,
} from "@automovie/kinematics";
import { AutoMovieMotionWalk } from "@automovie/motions";
import assert from "node:assert/strict";
import { Session } from "node:inspector/promises";
import { types } from "node:util";
import { describe, test } from "vitest";

import { createBipedRig } from "./internal/createBipedRig";
import { createDeckRig } from "./internal/createDeckRig";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const HIP_HEIGHT: number = 0.92;

function instantRef(id: string): { readonly type: "instant"; readonly id: string } {
  return { type: "instant", id };
}

function makeWalkStaging(actors: number): IAutoMovieStaging {
  const rig = createBipedRig("walker");
  const floorRig = createDeckRig("floor", 12);
  const bodies: IAutoMovieStaging["bodies"][number][] = [
    {
      id: "floor",
      fixed: true,
      rig: floorRig,
      start: { in: { type: "world" }, place: { position: ZERO, rotation: IDENTITY } },
    },
  ];
  const statements: IAutoMovieStaging["statements"][number][] = [
    { type: "instant", id: "start", at: { type: "second", second: 0 } },
    { type: "instant", id: "stop", at: { type: "second", second: 2.5 } },
  ];
  for (let i: number = 0; i < actors; ++i) {
    const id: string = `walker${i}`;
    bodies.push({
      id,
      rig,
      start: {
        in: { type: "world" },
        place: { position: { x: i * 1.5, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY },
      },
    });
    statements.push(
      AutoMovieMotionWalk.flat({
        id: `walk${i}`,
        from: instantRef("start"),
        body: id,
        distance: 1.25,
        steps: 4,
        duration: 2.5,
      }),
    );
  }
  return {
    type: "staging",
    id: `cold-walk-${actors}`,
    gravity: { x: 0, y: 0, z: 0 },
    clearance: null,
    tolerance: { distance: 0.005, angle: 1, time: 0.001 },
    end: instantRef("stop"),
    bodies,
    statements,
  };
}

describe("Animator cold-compile work counts and stage breakdown", (): void => {
  test("1-person and 2-person 4-step 1.25 m walks execute zero pose solves, zero physics, and linear stage counts", async (): Promise<void> => {
    if (process.env.AUTOMOVIE_PROFILE_COLD === "1") {
      const staging = makeWalkStaging(2);
      for (let w: number = 0; w < 5; ++w) {
        const warm = new AutoMovieCompiler({ brands: types });
        warm.staging.motion({ staging });
        warm.close();
      }
      const session = new Session();
      session.connect();
      await session.post("Profiler.enable");
      await session.post("Profiler.start");
      const p0: number = performance.now();
      for (let i: number = 0; i < 20; ++i) {
        const c = new AutoMovieCompiler({ brands: types });
        c.staging.motion({ staging });
        c.close();
      }
      const p1: number = performance.now();
      const { profile } = await session.post("Profiler.stop");
      session.disconnect();
      const hits = new Map<string, number>();
      let total: number = 0;
      for (const n of profile.nodes) {
        if (!n.hitCount) continue;
        total += n.hitCount;
        const cf = n.callFrame;
        const file: string = cf.url ? cf.url.replace(/^.*automovie[\\/]/u, "") : "(native)";
        const key: string = `${cf.functionName || "(anon)"} @ ${file}:${cf.lineNumber + 1}`;
        hits.set(key, (hits.get(key) ?? 0) + n.hitCount);
      }
      const avgMs: number = (p1 - p0) / 20;
      console.log(`[CPU-PROFILE 20x cold compiler.staging.motion(2 actors)] avg=${avgMs.toFixed(3)}ms samples=${total}`);
      for (const [k, v] of [...hits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25))
        console.log(`  ${((v / total) * 100).toFixed(1)}% (${(((v / total) * avgMs)).toFixed(2)}ms) ${k}`);
    }
    for (const actors of [1, 2]) {
      const staging = makeWalkStaging(actors);
      // Warm up V8 JIT across 5 isolated cold sessions, then measure a fresh cold compiler session.
      for (let w: number = 0; w < 5; ++w) {
        const warmup = new AutoMovieCompiler({ brands: types });
        warmup.staging.compile({ staging });
        warmup.close();
      }

      const counts: Record<string, number> = {};
      const stageMs: Record<string, number> = {};
      let lastEventTime: number = performance.now();
      const compiler = new AutoMovieCompiler({
        brands: types,
        observe: (event): void => {
          const now: number = performance.now();
          const key: string = `${event.name}.${event.type}`;
          counts[key] = (counts[key] ?? 0) + 1;
          stageMs[key] = (stageMs[key] ?? 0) + (now - lastEventTime);
          lastEventTime = now;
        },
      });
      try {
        lastEventTime = performance.now();
        const t0: number = lastEventTime;
        const motionRes = compiler.staging.motion({ staging });
        const t1: number = performance.now();
        const compileRes = compiler.staging.compile({ staging });
        const t2: number = performance.now();
        assert.ok(motionRes.success && motionRes.value !== null);
        assert.ok(compileRes.success && compileRes.value !== null);

        // Work-count guards: pure animator phasePose walk requires 0 pose solves, 0 physics, 0 clearances.
        assert.equal(counts["stagingCompilation.pose.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.mass.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.flight.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.loose.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.lag.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.rigClearance.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.canonicalRig.execute"], 2); // floor + shared walker rig
        assert.equal(counts["stagingCompilation.reading.execute"], 1);
        assert.equal(counts["stagingCompilation.times.execute"], 1);
        assert.equal(counts["stagingCompilation.base.execute"], 1);
        assert.equal(counts["stagingCompilation.motion.execute"], 1);

        // Direct engine pipeline measurement (separating Kinematics math cost from Compiler record cost).
        const e0: number = performance.now();
        const floorAdmitted = AutoMovieKinematicsRigAdmission.admit({ rig: staging.bodies[0]!.rig as never });
        const walkerAdmitted = AutoMovieKinematicsRigAdmission.admit({ rig: staging.bodies[1]!.rig as never });
        assert.ok(floorAdmitted.success && walkerAdmitted.success);
        const e1: number = performance.now();
        const rigs: Record<string, typeof floorAdmitted.value> = { floor: floorAdmitted.value };
        for (let i: number = 0; i < actors; ++i) rigs[`walker${i}`] = walkerAdmitted.value;
        const read = AutoMovieKinematicsStagingReading.read({ staging, rigs });
        assert.ok(read.success);
        const e2: number = performance.now();
        const reads = AutoMovieKinematicsStatementReads.find({ staging: read.value });
        assert.ok(reads.success);
        const e3: number = performance.now();
        const timed = AutoMovieKinematicsMomentTimes.solve({
          ...AutoMovieKinematicsTimeSetting.open(read.value),
          durations: read.value.durations,
          tolerance: staging.tolerance.time,
          wanted: [],
        });
        assert.ok(timed.success);
        const settled = AutoMovieKinematicsTimeSetting.settle(read.value, timed.value.seconds);
        const cut = AutoMovieKinematicsPhaseCut.cut({
          staging: settled,
          seconds: timed.value.seconds,
          missed: timed.value.missed,
        });
        assert.ok(cut.success);
        const e4: number = performance.now();
        const laid = AutoMovieKinematicsBaseLaying.lay({
          staging: settled,
          schedule: cut.value,
          carried: [],
          tracks: [],
        });
        assert.ok(laid.success);
        const e5: number = performance.now();
        AutoMovieKinematicsMotionWriting.write({
          staging: settled,
          schedule: cut.value,
          pieces: laid.value,
          loose: [],
          events: [],
        });
        const e6: number = performance.now();
        const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: motionRes.value });
        assert.ok(reader.success);
        const s0: number = performance.now();
        for (let k: number = 0; k < 100; ++k)
          reader.value.read({ second: (2.5 * k) / 100 });
        const s1: number = performance.now();

        console.log(
          `[COLD-PROFILE actors=${actors}] compiler.motion=${(t1 - t0).toFixed(3)}ms compileReportAdd=${(t2 - t1).toFixed(3)}ms | ` +
          `engine=${(e6 - e0).toFixed(3)}ms (admit=${(e1 - e0).toFixed(3)} read=${(e2 - e1).toFixed(3)} ` +
          `reads=${(e3 - e2).toFixed(3)} time+cut=${(e4 - e3).toFixed(3)} layBase+phasePose=${(e5 - e4).toFixed(3)} write=${(e6 - e5).toFixed(3)}) | ` +
          `100 seeks=${(s1 - s0).toFixed(3)}ms (${(((s1 - s0) / 100) * 1000).toFixed(1)}us/seek) | ` +
          `stages=${JSON.stringify(Object.fromEntries(Object.entries(stageMs).map(([k, v]) => [k, +v.toFixed(3)])))}`,
        );
      } finally {
        compiler.close();
      }
    }
  });
});

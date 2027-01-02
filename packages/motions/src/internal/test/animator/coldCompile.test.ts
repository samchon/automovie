import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import { AutoMovieMotionWalk } from "@automovie/motions";
import assert from "node:assert/strict";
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

describe("Animator cold-compile work-count guards", (): void => {
  test.each([1, 2])(
    "%i-person 4-step 1.25 m walk compiles with zero pose solves, zero physics, zero clearances, and exact arbitrary seeks",
    (actors: number): void => {
      const staging: IAutoMovieStaging = makeWalkStaging(actors);
      const counts: Record<string, number> = {};
      const compiler: AutoMovieCompiler = new AutoMovieCompiler({
        brands: types,
        observe: (event): void => {
          const key: string = `${event.name}.${event.type}`;
          counts[key] = (counts[key] ?? 0) + 1;
        },
      });
      try {
        const motionRes = compiler.staging.motion({ staging });
        assert.ok(motionRes.success && motionRes.value !== null);
        const compileRes = compiler.staging.compile({ staging });
        assert.ok(compileRes.success && compileRes.value !== null);

        // Work-count guards: pure animator phasePose walk requires 0 pose solves, 0 physics, 0 clearances, 0 base checks.
        assert.equal(counts["stagingCompilation.pose.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.mass.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.flight.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.loose.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.lag.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.check.service"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.clearances.service"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.rigClearance.execute"] ?? 0, 0);
        assert.equal(counts["stagingCompilation.canonicalRig.execute"], 2); // floor + shared walker rig
        assert.equal(counts["stagingCompilation.reading.execute"], 1);
        assert.equal(counts["stagingCompilation.times.execute"], 1);
        assert.equal(counts["stagingCompilation.base.execute"], 1);
        assert.equal(counts["stagingCompilation.motion.execute"], 1);

        // Arbitrary seek parity: reverse/shuffled direct reads match forward playback bit-for-bit.
        const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: motionRes.value });
        assert.ok(prepared.success);
        const seconds: readonly number[] = [0, 0.35, 0.9, 1.25, 1.8, 2.5];
        const forward = seconds.map((second) => prepared.value.read({ second }));
        for (let i: number = seconds.length - 1; i >= 0; --i)
          assert.deepEqual(prepared.value.read({ second: seconds[i]! }), forward[i]);
      } finally {
        compiler.close();
      }
    },
  );
});

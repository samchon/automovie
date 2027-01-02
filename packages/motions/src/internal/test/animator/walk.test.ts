import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import { AutoMovieMotionWalk } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertJointLimits } from "./internal/assertJointLimits";
import { axisAngleQuaternion } from "./internal/axisAngleQuaternion";
import { createBipedRig } from "./internal/createBipedRig";
import { createDeckRig } from "./internal/createDeckRig";
import { detectJointPops } from "./internal/detectJointPops";
import { readSiteWorld } from "./internal/readSiteWorld";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const RAD: number = Math.PI / 180;
const HIP_HEIGHT: number = 0.92;

function instantRef(id: string): { readonly type: "instant"; readonly id: string } {
  return { type: "instant", id };
}

describe("Animator acceptance — Walking on stationary and moving platforms", (): void => {
  test("two-person 4-step 1.25 m stationary walk reaches target independently with smooth pelvis, swing clearance and joint limits", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const rig = createBipedRig("walker");
      const floorRig = createDeckRig("floor", 12);
      const staging: IAutoMovieStaging = {
        type: "staging",
        id: "two-person-stationary-walk",
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        tolerance: { distance: 0.005, angle: 1, time: 0.001 },
        end: instantRef("stop"),
        bodies: [
          {
            id: "floor",
            fixed: true,
            rig: floorRig,
            start: { in: { type: "world" }, place: { position: ZERO, rotation: IDENTITY } },
          },
          {
            id: "walkerA",
            rig,
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY },
            },
          },
          {
            id: "walkerB",
            rig,
            start: {
              in: { type: "world" },
              place: { position: { x: 1.5, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY },
            },
          },
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "stop", at: { type: "second", second: 2.5 } },
          AutoMovieMotionWalk.flat({
            id: "walkA",
            from: instantRef("start"),
            body: "walkerA",
            distance: 1.25,
            steps: 4,
            duration: 2.5,
          }),
          AutoMovieMotionWalk.flat({
            id: "walkB",
            from: instantRef("start"),
            body: "walkerB",
            distance: 1.25,
            steps: 4,
            duration: 2.5,
          }),
        ],
      };

      const compiled = compiler.staging.compile({ staging });
      assert.ok(compiled.success, compiled.success ? "" : JSON.stringify(compiled.errors));
      assert.ok(compiled.value !== null);
      const { motion } = compiled.value;
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(prepared.success);
      const reader = prepared.value;

      // Sample uniformly at 60 Hz across the 2.5 s walk.
      const fps: number = 60;
      const totalFrames: number = 150;
      const pelvisA: IAutoMovieVector3[] = [];
      const pelvisB: IAutoMovieVector3[] = [];
      let maxLeftLift: number = -Infinity;
      let maxRightLift: number = -Infinity;

      for (let i: number = 0; i <= totalFrames; ++i) {
        const second: number = i / fps;
        const sample = reader.read({ second, side: i === totalFrames ? "left" : "right", rates: true });
        assertJointLimits(motion, sample, "walkerA");
        assertJointLimits(motion, sample, "walkerB");

        const rootA: IAutoMovieRigidTransform = readSiteWorld(motion, sample, "walkerA");
        const rootB: IAutoMovieRigidTransform = readSiteWorld(motion, sample, "walkerB");
        pelvisA.push(rootA.position);
        pelvisB.push(rootB.position);

        // Two independent actors at x = 0 and x = 1.5 must have identical local motion.
        assert.ok(Math.abs((rootB.position.x - 1.5) - rootA.position.x) <= 1e-9, `x drift at ${second} s`);
        assert.ok(Math.abs(rootB.position.y - rootA.position.y) <= 1e-9, `y drift at ${second} s`);
        assert.ok(Math.abs(rootB.position.z - rootA.position.z) <= 1e-9, `z drift at ${second} s`);

        const leftSole: IAutoMovieRigidTransform = readSiteWorld(motion, sample, "walkerA", "leftSole");
        const rightSole: IAutoMovieRigidTransform = readSiteWorld(motion, sample, "walkerA", "rightSole");
        if (leftSole.position.y > maxLeftLift) maxLeftLift = leftSole.position.y;
        if (rightSole.position.y > maxRightLift) maxRightLift = rightSole.position.y;
      }

      // Both actors arrive at z = 1.25 m along +Z within tolerance.
      const finalSample = reader.read({ second: 2.5, side: "left" });
      const finalA = readSiteWorld(motion, finalSample, "walkerA");
      const finalB = readSiteWorld(motion, finalSample, "walkerB");
      assert.ok(Math.abs(finalA.position.z - 1.25) <= 0.01, `walkerA final z=${finalA.position.z}`);
      assert.ok(Math.abs(finalB.position.z - 1.25) <= 0.01, `walkerB final z=${finalB.position.z}`);
      assert.ok(Math.abs(finalA.position.x) <= 0.01, `walkerA final x=${finalA.position.x}`);
      assert.ok(Math.abs(finalB.position.x - 1.5) <= 0.01, `walkerB final x=${finalB.position.x}`);

      // Both feet achieve clear swing lift above the deck (authored lift = 0.08 m).
      assert.ok(maxLeftLift >= 0.05, `left sole swing clearance too low: ${maxLeftLift}`);
      assert.ok(maxRightLift >= 0.05, `right sole swing clearance too low: ${maxRightLift}`);

      // Pelvis trajectory has zero 4th-order finite-difference pops.
      const popA = detectJointPops(pelvisA);
      const popB = detectJointPops(pelvisB);
      assert.equal(popA.popCount, 0, `walkerA pelvis pop: max=${popA.maxPop} at frame ${popA.worstIndex}`);
      assert.equal(popB.popCount, 0, `walkerB pelvis pop: max=${popB.maxPop} at frame ${popB.worstIndex}`);

      // Verify stance sole slip stays within tolerance at each beat's planted intervals.
      const instantOf = (name: string): number => {
        const found = motion.instants.find(({ statement }) =>
          statement.path[0] === "walkA" && statement.path.at(-1) === name);
        assert.ok(found && found.second !== null, `Missing instant walkA/${name}`);
        return found.second;
      };
      // Step 1 swings left -> rightSole stays planted from start (0) through land1.
      const land1: number = instantOf("land1");
      const rightPlantStart = readSiteWorld(motion, reader.read({ second: 0, side: "right" }), "walkerA", "rightSole");
      for (let k: number = 1; k <= 10; ++k) {
        const t: number = (land1 * k) / 10;
        const cur = readSiteWorld(motion, reader.read({ second: t, side: "right" }), "walkerA", "rightSole");
        const horizSlip: number = Math.sqrt(
          (cur.position.x - rightPlantStart.position.x) * (cur.position.x - rightPlantStart.position.x) +
          (cur.position.z - rightPlantStart.position.z) * (cur.position.z - rightPlantStart.position.z),
        );
        assert.ok(horizSlip <= 0.015, `rightSole stance slip at ${t} s: ${horizSlip} m`);
      }
    } finally {
      compiler.close();
    }
  });

  test("walking on a translating and turning moving platform tracks deck-local foot plants and advances 1.25 m along deck +Z", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const rig = createBipedRig("deck-walker");
      const deckRig = createDeckRig("deck", 8);
      const duration: number = 2.2;
      const deckSpeedX: number = 0.5;
      const yawDegPerSec: number = 30;

      const deckAt = (t: number): IAutoMovieRigidTransform => ({
        position: { x: deckSpeedX * t, y: 0, z: 0 },
        rotation: axisAngleQuaternion({ x: 0, y: 1, z: 0 }, yawDegPerSec * t * RAD),
      });

      const deckKeyCount: number = 11;
      const deckInstants = Array.from({ length: deckKeyCount + 1 }, (_, i) => ({
        type: "instant" as const,
        id: `d${i}`,
        at: { type: "second" as const, second: (duration * i) / deckKeyCount },
      }));
      const deckKeys = deckInstants.map(({ id }, i) => ({
        at: instantRef(id),
        place: deckAt((duration * i) / deckKeyCount),
      }));

      const deckMoveStatement = {
        type: "base" as const,
        id: "deckMoves",
        body: "deck",
        during: { type: "interval" as const, from: instantRef("d0"), to: instantRef(`d${deckKeyCount}`) },
        pace: { type: "keyed" as const },
        keys: [],
        root: { keys: deckKeys },
      };

      const deckOnlyStaging: IAutoMovieStaging = {
        type: "staging",
        id: "deck-only",
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        tolerance: { distance: 0.005, angle: 1, time: 0.001 },
        end: instantRef(`d${deckKeyCount}`),
        bodies: [
          {
            id: "deck",
            rig: deckRig,
            start: { in: { type: "world" }, place: deckAt(0) },
          },
        ],
        statements: [...deckInstants, deckMoveStatement],
      };

      const combinedStaging: IAutoMovieStaging = {
        ...deckOnlyStaging,
        id: "moving-platform-walk",
        bodies: [
          ...deckOnlyStaging.bodies,
          {
            id: "actor",
            rig,
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY },
            },
          },
        ],
        statements: [
          ...deckOnlyStaging.statements,
          AutoMovieMotionWalk.flat({
            id: "deckWalk",
            from: instantRef("d0"),
            body: "actor",
            distance: 1.25,
            steps: 4,
            duration,
            support: { type: "body", body: "deck", frame: "top" },
          }),
        ],
      };

      const soloCompiled = compiler.staging.compile({ staging: deckOnlyStaging });
      const combinedCompiled = compiler.staging.compile({ staging: combinedStaging });
      assert.ok(soloCompiled.success && soloCompiled.value !== null);
      assert.ok(combinedCompiled.success && combinedCompiled.value !== null, combinedCompiled.success ? "" : JSON.stringify(combinedCompiled.errors));

      const soloMotion = soloCompiled.value.motion;
      const motion = combinedCompiled.value.motion;
      const soloReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: soloMotion }).value!;
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;

      // Platform deck's own trajectory must be strictly untouched by the walker.
      for (let i: number = 0; i <= 22; ++i) {
        const second: number = (duration * i) / 22;
        const side = i === 22 ? "left" : "right";
        const sSolo = soloReader.read({ second, side });
        const sComb = reader.read({ second, side });
        const deckSolo = readSiteWorld(soloMotion, sSolo, "deck", "top");
        const deckComb = readSiteWorld(motion, sComb, "deck", "top");
        assert.ok(Object.is(deckSolo.position.x, deckComb.position.x));
        assert.ok(Object.is(deckSolo.position.y, deckComb.position.y));
        assert.ok(Object.is(deckSolo.position.z, deckComb.position.z));
        assert.ok(Object.is(deckSolo.rotation.x, deckComb.rotation.x));
        assert.ok(Object.is(deckSolo.rotation.y, deckComb.rotation.y));
        assert.ok(Object.is(deckSolo.rotation.z, deckComb.rotation.z));
        assert.ok(Object.is(deckSolo.rotation.w, deckComb.rotation.w));
      }

      // Helper to express any world point in deck/top local frame at the same sample.
      const toDeckLocal = (sample: ReturnType<typeof reader.read>, worldPos: IAutoMovieVector3): IAutoMovieVector3 => {
        const deckTop: IAutoMovieRigidTransform = readSiteWorld(motion, sample, "deck", "top");
        const invDeck: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(deckTop);
        return AutoMovieGeometryRigidTransform.preparePoint(invDeck)(worldPos);
      };

      // Verify joint limits, smooth swing clearance above the moving deck, and local pelvis continuity.
      const localPelvis: IAutoMovieVector3[] = [];
      let maxDeckLocalLeftY: number = -Infinity;
      let maxDeckLocalRightY: number = -Infinity;
      const stepsSampled: number = 132;
      for (let i: number = 0; i <= stepsSampled; ++i) {
        const second: number = (duration * i) / stepsSampled;
        const sample = reader.read({ second, side: i === stepsSampled ? "left" : "right" });
        assertJointLimits(motion, sample, "actor");
        localPelvis.push(toDeckLocal(sample, readSiteWorld(motion, sample, "actor").position));
        const leftLocal = toDeckLocal(sample, readSiteWorld(motion, sample, "actor", "leftSole").position);
        const rightLocal = toDeckLocal(sample, readSiteWorld(motion, sample, "actor", "rightSole").position);
        if (leftLocal.y > maxDeckLocalLeftY) maxDeckLocalLeftY = leftLocal.y;
        if (rightLocal.y > maxDeckLocalRightY) maxDeckLocalRightY = rightLocal.y;
      }

      assert.ok(maxDeckLocalLeftY >= 0.05, `moving deck leftSole clearance=${maxDeckLocalLeftY}`);
      assert.ok(maxDeckLocalRightY >= 0.05, `moving deck rightSole clearance=${maxDeckLocalRightY}`);
      const popLocal = detectJointPops(localPelvis);
      assert.equal(popLocal.popCount, 0, `moving deck pelvis pop: max=${popLocal.maxPop}`);

      // Verify planted rightSole local-frame slip on the moving/turning deck during step 1 (0 -> land1).
      const land1Instant = motion.instants.find(({ statement }) =>
        statement.path[0] === "deckWalk" && statement.path.at(-1) === "land1");
      assert.ok(land1Instant && land1Instant.second !== null);
      const s0 = reader.read({ second: 0, side: "right" });
      const rightStartLocal: IAutoMovieVector3 = toDeckLocal(
        s0,
        readSiteWorld(motion, s0, "actor", "rightSole").position,
      );
      const sLand1 = reader.read({ second: land1Instant.second, side: "right" });
      const rightLand1Local: IAutoMovieVector3 = toDeckLocal(
        sLand1,
        readSiteWorld(motion, sLand1, "actor", "rightSole").position,
      );
      const plantDrift: number = AutoMovieGeometryVector3.distance(rightStartLocal, rightLand1Local);
      assert.ok(
        plantDrift <= 0.02,
        `rightSole drifted in moving deck local frame from t=0 to land1: ${plantDrift} m`,
      );

      // Final actor root has advanced 1.25 m along deck/top local +Z (while world frame has translated & rotated).
      const finalSample = reader.read({ second: duration, side: "left" });
      const finalRootLocal: IAutoMovieVector3 = toDeckLocal(
        finalSample,
        readSiteWorld(motion, finalSample, "actor").position,
      );
      assert.ok(
        Math.abs(finalRootLocal.z - 1.25) <= 0.015,
        `moving deck final local z=${finalRootLocal.z} (expected 1.25)`,
      );
      assert.ok(
        Math.abs(finalRootLocal.x) <= 0.015,
        `moving deck final local x=${finalRootLocal.x} (expected 0)`,
      );
    } finally {
      compiler.close();
    }
  });

  test("full two-person AutoMovieHuman rig compiles 4-step 1.25 m walk via pure animator AutoMovieMotionWalk.flat with zero findings", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const person: IAutoMovieHumanInput = {
        type: "human",
        id: "person",
        parameters: { body: { anatomy: { sex: "male" } } },
      };
      assert.ok(compiler.replace([person]).success);
      const floorRig = createDeckRig("floor", 14);
      const staging: IAutoMovieStaging = {
        type: "staging",
        id: "two-human-walk",
        gravity: ZERO,
        clearance: null,
        tolerance: { distance: 0.005, angle: 1, time: 0.001 },
        end: instantRef("stop"),
        bodies: [
          {
            id: "floor",
            fixed: true,
            rig: floorRig,
            start: { in: { type: "world" }, place: { position: ZERO, rotation: IDENTITY } },
          },
          {
            id: "person-0",
            rig: { type: "reference", target: "human", id: "person", scope: [] },
            start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } },
          },
          {
            id: "person-1",
            rig: { type: "reference", target: "human", id: "person", scope: [] },
            start: { in: { type: "world" }, place: { position: { x: 1.5, y: 0, z: 0 }, rotation: IDENTITY } },
          },
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "stop", at: { type: "second", second: 2.85 } },
          AutoMovieMotionWalk.flat({
            id: "person-0Walks",
            body: "person-0",
            from: instantRef("start"),
            distance: 1.25,
            steps: 4,
            duration: 2.5,
          }),
          AutoMovieMotionWalk.flat({
            id: "person-1Walks",
            body: "person-1",
            from: instantRef("start"),
            distance: 1.25,
            steps: 4,
            duration: 2.5,
          }),
        ],
      };
      const compiled = compiler.staging.compile({ staging });
      assert.ok(compiled.success, compiled.success ? "" : JSON.stringify(compiled.errors));
      assert.ok(compiled.value !== null);
      const { motion } = compiled.value;
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(prepared.success);
      const reader = prepared.value;

      const startSample = reader.read({ second: 0, side: "right" });
      const endSample = reader.read({ second: 2.5, side: "left" });
      const p0Start = readSiteWorld(motion, startSample, "person-0");
      const p0End = readSiteWorld(motion, endSample, "person-0");
      const p1Start = readSiteWorld(motion, startSample, "person-1");
      const p1End = readSiteWorld(motion, endSample, "person-1");

      assert.ok(
        Math.abs((p0End.position.z - p0Start.position.z) - 1.25) <= 0.02,
        `person-0 travel=${p0End.position.z - p0Start.position.z}`,
      );
      assert.ok(
        Math.abs((p1End.position.z - p1Start.position.z) - 1.25) <= 0.02,
        `person-1 travel=${p1End.position.z - p1Start.position.z}`,
      );
      assertJointLimits(motion, endSample, "person-0");
      assertJointLimits(motion, endSample, "person-1");
    } finally {
      compiler.close();
    }
  });
});

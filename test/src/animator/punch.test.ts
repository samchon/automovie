import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertJointLimits } from "./internal/assertJointLimits.ts";
import { axisAngleQuaternion } from "./internal/axisAngleQuaternion.ts";
import { createBipedRig } from "./internal/createBipedRig.ts";
import { readSiteWorld } from "./internal/readSiteWorld.ts";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const FACING_BACK: IAutoMovieQuaternion = axisAngleQuaternion(
  { x: 0, y: 1, z: 0 },
  Math.PI,
);
const HIP_HEIGHT: number = 0.92;

function instantRef(id: string): { readonly type: "instant"; readonly id: string } {
  return { type: "instant", id };
}

function partnerStatements(): readonly IAutoMovieStagingStatement[] {
  return [
    { type: "instant", id: "start", at: { type: "second", second: 0 } },
    { type: "instant", id: "tMid", at: { type: "second", second: 0.6 } },
    { type: "instant", id: "tHold", at: { type: "second", second: 0.68 } },
    { type: "instant", id: "tReturn", at: { type: "second", second: 0.95 } },
    { type: "instant", id: "stop", at: { type: "second", second: 1.2 } },
    {
      type: "base",
      id: "partnerHeadTurn",
      body: "partner",
      during: { type: "interval", from: instantRef("start"), to: instantRef("stop") },
      pace: { type: "keyed" },
      keys: [
        { at: instantRef("start"), values: [{ of: "head", axis: "turn", value: -20 }] },
        { at: instantRef("tMid"), values: [{ of: "head", axis: "turn", value: 18 }] },
        { at: instantRef("tHold"), values: [{ of: "head", axis: "turn", value: 26 }] },
        { at: instantRef("stop"), values: [{ of: "head", axis: "turn", value: 35 }] },
      ],
    },
  ];
}

describe("Animator acceptance — Moving-target punch and unreachable miss", (): void => {
  test("fist tracks a moving partner cheek to exact contact, holds without mutating partner, and withdraws cleanly", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const rig = createBipedRig("fighter");
      const partnerZ: number = 0.56;
      const partnerOnlyStaging: IAutoMovieStaging = {
        type: "staging",
        id: "partner-alone",
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        tolerance: { distance: 0.005, angle: 1, time: 0.001 },
        end: instantRef("stop"),
        bodies: [
          {
            id: "partner",
            fixed: true,
            rig,
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: HIP_HEIGHT, z: partnerZ }, rotation: FACING_BACK },
            },
          },
        ],
        statements: partnerStatements(),
      };

      const punchStaging: IAutoMovieStaging = {
        ...partnerOnlyStaging,
        id: "moving-cheek-punch",
        bodies: [
          ...partnerOnlyStaging.bodies,
          {
            id: "striker",
            fixed: true,
            rig,
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY },
            },
          },
        ],
        statements: [
          ...partnerOnlyStaging.statements,
          {
            type: "goal",
            id: "punchHold",
            when: { type: "interval", from: instantRef("tMid"), to: instantRef("tHold") },
            approach: { from: instantRef("start") },
            aim: {
              type: "frame",
              frame: { type: "body", body: "striker", frame: "rightKnuckles" },
              in: { type: "body", body: "partner", frame: "leftCheek" },
              hold: {
                x: { type: "held", value: 0 },
                y: { type: "held", value: 0 },
                z: { type: "held", value: 0 },
                turnX: { type: "open" },
                turnY: { type: "open" },
                turnZ: { type: "open" },
              },
            },
          },
          {
            type: "goal",
            id: "withdrawToGuard",
            when: { type: "moment", at: instantRef("tReturn") },
            approach: { from: instantRef("tHold") },
            aim: {
              type: "frame",
              frame: { type: "body", body: "striker", frame: "rightKnuckles" },
              in: { type: "body", body: "striker", frame: "hipsOrigin" },
              hold: {
                x: { type: "held", value: -0.18 },
                y: { type: "held", value: 0.30 },
                z: { type: "held", value: 0.22 },
                turnX: { type: "open" },
                turnY: { type: "open" },
                turnZ: { type: "open" },
              },
            },
          },
        ],
      };

      const soloCompiled = compiler.staging.compile({ staging: partnerOnlyStaging });
      const punchCompiled = compiler.staging.compile({ staging: punchStaging });
      assert.ok(soloCompiled.success && soloCompiled.value !== null);
      assert.ok(punchCompiled.success && punchCompiled.value !== null, punchCompiled.success ? "" : JSON.stringify(punchCompiled.errors));

      const soloMotion = soloCompiled.value.motion;
      const motion = punchCompiled.value.motion;
      const soloReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: soloMotion }).value!;
      const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;

      // 1. Partner trajectory is bit-for-bit unchanged by striker's punch (read-only target).
      for (let i: number = 0; i <= 24; ++i) {
        const second: number = i * 0.05;
        const side = i === 24 ? "left" : "right";
        const sSolo = soloReader.read({ second, side });
        const sPunch = reader.read({ second, side });
        const cSolo = readSiteWorld(soloMotion, sSolo, "partner", "leftCheek");
        const cPunch = readSiteWorld(motion, sPunch, "partner", "leftCheek");
        assert.ok(Object.is(cSolo.position.x, cPunch.position.x));
        assert.ok(Object.is(cSolo.position.y, cPunch.position.y));
        assert.ok(Object.is(cSolo.position.z, cPunch.position.z));
      }

      // 2. Knuckles meet partner's moving leftCheek at impact (0.6 s) and stay attached across hold [0.6, 0.68].
      const holdTimes: readonly number[] = [0.6, 0.62, 0.64, 0.66, 0.68];
      const cheekPositionsDuringHold: IAutoMovieVector3[] = [];
      for (const second of holdTimes) {
        const side = second === 0.68 ? "left" : "right";
        const sample = reader.read({ second, side });
        assertJointLimits(motion, sample, "striker");
        const cheek = readSiteWorld(motion, sample, "partner", "leftCheek").position;
        const knuckles = readSiteWorld(motion, sample, "striker", "rightKnuckles").position;
        cheekPositionsDuringHold.push(cheek);
        const gap: number = AutoMovieGeometryVector3.distance(knuckles, cheek);
        assert.ok(
          gap <= punchStaging.tolerance.distance + 1e-6,
          `Contact gap at ${second} s: ${gap} m exceeds tolerance ${punchStaging.tolerance.distance} m`,
        );
      }
      // Prove the cheek genuinely moved during the hold so tracking is non-trivial.
      const cheekTravel: number = AutoMovieGeometryVector3.distance(
        cheekPositionsDuringHold[0]!,
        cheekPositionsDuringHold.at(-1)!,
      );
      assert.ok(cheekTravel > 0.005, `Partner cheek must move during hold, moved ${cheekTravel} m`);

      // 3. Withdrawal clears the cheek without a second contact on [0.75, 0.95].
      const withdrawSample = reader.read({ second: 0.95, side: "right" });
      assertJointLimits(motion, withdrawSample, "striker");
      const guardGap: number = AutoMovieGeometryVector3.distance(
        readSiteWorld(motion, withdrawSample, "striker", "rightKnuckles").position,
        readSiteWorld(motion, withdrawSample, "partner", "leftCheek").position,
      );
      assert.ok(guardGap > 0.2, `Withdrawal did not clear cheek: gap=${guardGap} m`);
      for (let t: number = 0.76; t <= 0.95; t += 0.04) {
        const sample = reader.read({ second: t, side: "right" });
        const dist: number = AutoMovieGeometryVector3.distance(
          readSiteWorld(motion, sample, "striker", "rightKnuckles").position,
          readSiteWorld(motion, sample, "partner", "leftCheek").position,
        );
        assert.ok(dist > 0.05, `Second contact during withdrawal at ${t} s: dist=${dist} m`);
      }
    } finally {
      compiler.close();
    }
  });

  test("unreachable target 5 m away stops cleanly at joint/reach limit, remains playable, and reports the residual", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const rig = createBipedRig("fighter");
      const farPartnerZ: number = 5.0;
      const unreachableStaging: IAutoMovieStaging = {
        type: "staging",
        id: "unreachable-punch",
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        tolerance: { distance: 0.005, angle: 1, time: 0.001 },
        end: instantRef("stop"),
        bodies: [
          {
            id: "partner",
            fixed: true,
            rig,
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: HIP_HEIGHT, z: farPartnerZ }, rotation: FACING_BACK },
            },
          },
          {
            id: "striker",
            fixed: true,
            rig,
            start: {
              in: { type: "world" },
              place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY },
            },
          },
        ],
        statements: [
          ...partnerStatements(),
          {
            type: "goal",
            id: "farPunch",
            when: { type: "moment", at: instantRef("tMid") },
            approach: { from: instantRef("start") },
            aim: {
              type: "frame",
              frame: { type: "body", body: "striker", frame: "rightKnuckles" },
              in: { type: "body", body: "partner", frame: "leftCheek" },
              hold: {
                x: { type: "held", value: 0 },
                y: { type: "held", value: 0 },
                z: { type: "held", value: 0 },
                turnX: { type: "open" },
                turnY: { type: "open" },
                turnZ: { type: "open" },
              },
            },
          },
        ],
      };

      const compiled = compiler.staging.compile({ staging: unreachableStaging });
      assert.ok(compiled.value !== null, "Unreachable target must still return playable motion");
      const { motion, report } = compiled.value;
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(prepared.success);
      const reader = prepared.value;

      // Striker respects every joint limit and does not snap to 5 m away.
      const impactSample = reader.read({ second: 0.6, side: "right" });
      assertJointLimits(motion, impactSample, "striker");
      assertJointLimits(motion, impactSample, "partner");
      const knuckles = readSiteWorld(motion, impactSample, "striker", "rightKnuckles").position;
      const cheek = readSiteWorld(motion, impactSample, "partner", "leftCheek").position;
      const actualGap: number = AutoMovieGeometryVector3.distance(knuckles, cheek);
      assert.ok(actualGap > 3.5, `Arm cannot physically bridge 5 m: gap=${actualGap} m`);
      assert.ok(knuckles.z > 0.2, `Arm should still extend forward toward target: z=${knuckles.z} m`);

      // Report must honestly identify the missed goal with its residual.
      const punchReport = report.statements.find(({ statement }) =>
        statement.path.at(-1) === "farPunch");
      assert.ok(punchReport !== undefined, "Report must contain farPunch statement");
      const missed = punchReport.answers.find(({ outcome }) =>
        outcome.type === "nearest" || outcome.type === "impossible" || outcome.type === "undecided");
      assert.ok(missed !== undefined, `Expected missed/nearest finding, got ${JSON.stringify(punchReport.answers)}`);
    } finally {
      compiler.close();
    }
  });
});

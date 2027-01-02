import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStaging,
  IAutoMovieStagingValue,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertJointLimits } from "./internal/assertJointLimits.ts";
import { createBipedRig } from "./internal/createBipedRig.ts";
import { detectJointPops } from "./internal/detectJointPops.ts";
import { readSiteWorld } from "./internal/readSiteWorld.ts";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const HIP_HEIGHT: number = 0.92;

function instantRef(id: string): { readonly type: "instant"; readonly id: string } {
  return { type: "instant", id };
}

function legPose(hipFlex: number, kneeFlex: number, ankleFlex: number): readonly IAutoMovieStagingValue[] {
  return [
    { of: "leftUpperLeg", axis: "flexion", value: hipFlex },
    { of: "leftLowerLeg", axis: "flexion", value: kneeFlex },
    { of: "leftFoot", axis: "flexion", value: ankleFlex },
    { of: "rightUpperLeg", axis: "flexion", value: hipFlex },
    { of: "rightLowerLeg", axis: "flexion", value: kneeFlex },
    { of: "rightFoot", axis: "flexion", value: ankleFlex },
  ];
}

/**
 * Author a pure kinematic jump with explicit apex height `apexHeight` (m) and airtime
 * `airtime` (s) — zero gravity formula coupling `t = sqrt(2H / g)`.
 */
function buildJumpStaging(id: string, apexHeight: number, airtime: number): IAutoMovieStaging {
  const rig = createBipedRig("jumper");
  const tLow: number = 0.25;
  const tTakeoff: number = 0.45;
  const tApex: number = tTakeoff + 0.5 * airtime;
  const tTouchdown: number = tTakeoff + airtime;
  const tAbsorbed: number = tTouchdown + 0.2;
  const tSettled: number = tTouchdown + 0.5;
  const forwardDist: number = 0.8;

  const standing = legPose(0, 0, 0);
  const crouch = legPose(35, 70, -35);
  const tucked = legPose(40, 80, -20);

  return {
    type: "staging",
    id,
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    tolerance: { distance: 0.005, angle: 1, time: 0.001 },
    end: instantRef("settled"),
    bodies: [
      {
        id: "jumper",
        rig,
        start: {
          in: { type: "world" },
          place: { position: { x: 0, y: HIP_HEIGHT, z: 0 }, rotation: IDENTITY },
        },
      },
    ],
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      { type: "instant", id: "low", at: { type: "second", second: tLow } },
      { type: "instant", id: "takeoff", at: { type: "second", second: tTakeoff } },
      { type: "instant", id: "apex", at: { type: "second", second: tApex } },
      { type: "instant", id: "touchdown", at: { type: "second", second: tTouchdown } },
      { type: "instant", id: "absorbed", at: { type: "second", second: tAbsorbed } },
      { type: "instant", id: "settled", at: { type: "second", second: tSettled } },
      {
        type: "base",
        id: "authoredJump",
        body: "jumper",
        during: { type: "interval", from: instantRef("start"), to: instantRef("settled") },
        pace: { type: "keyed" },
        root: {
          keys: [
            { at: instantRef("start"), place: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } },
            { at: instantRef("low"), place: { position: { x: 0, y: -0.16, z: 0.04 }, rotation: IDENTITY } },
            { at: instantRef("takeoff"), place: { position: { x: 0, y: 0, z: 0.1 }, rotation: IDENTITY } },
            {
              at: instantRef("apex"),
              place: { position: { x: 0, y: apexHeight, z: 0.5 * forwardDist }, rotation: IDENTITY },
            },
            {
              at: instantRef("touchdown"),
              place: { position: { x: 0, y: 0, z: forwardDist }, rotation: IDENTITY },
            },
            {
              at: instantRef("absorbed"),
              place: { position: { x: 0, y: -0.14, z: forwardDist }, rotation: IDENTITY },
            },
            {
              at: instantRef("settled"),
              place: { position: { x: 0, y: 0, z: forwardDist }, rotation: IDENTITY },
            },
          ],
        },
        keys: [
          { at: instantRef("start"), values: standing },
          { at: instantRef("low"), values: crouch },
          { at: instantRef("takeoff"), values: standing },
          { at: instantRef("apex"), values: tucked },
          { at: instantRef("touchdown"), values: standing },
          { at: instantRef("absorbed"), values: crouch },
          { at: instantRef("settled"), values: standing },
        ],
      },
    ],
  };
}

describe("Animator acceptance — Authored jump with independent apex height and airtime", (): void => {
  test("varying apex height with fixed airtime and varying airtime with fixed apex height proves zero g = 9.81 coupling", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const measureJump = (name: string, apexHeight: number, airtime: number) => {
        const compiled = compiler.staging.compile({ staging: buildJumpStaging(name, apexHeight, airtime) });
        assert.ok(compiled.success && compiled.value !== null, compiled.success ? "" : JSON.stringify(compiled.errors));
        const { motion } = compiled.value;
        const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion }).value!;

        const timeOf = (cue: string): number => {
          const found = motion.instants.find(({ statement }) => statement.path.at(-1) === cue);
          assert.ok(found && found.second !== null, `Missing cue ${cue}`);
          return found.second;
        };
        const tTakeoff: number = timeOf("takeoff");
        const tApex: number = timeOf("apex");
        const tTouchdown: number = timeOf("touchdown");
        const tSettled: number = timeOf("settled");

        const actualAirtime: number = tTouchdown - tTakeoff;
        assert.ok(Math.abs(actualAirtime - airtime) <= 1e-9, `airtime=${actualAirtime} vs ${airtime}`);

        const apexSample = reader.read({ second: tApex, side: "right" });
        const apexRoot = readSiteWorld(motion, apexSample, "jumper").position;
        const leftSoleApex = readSiteWorld(motion, apexSample, "jumper", "leftSole").position;
        const rightSoleApex = readSiteWorld(motion, apexSample, "jumper", "rightSole").position;
        const actualRise: number = apexRoot.y - HIP_HEIGHT;

        assert.ok(
          Math.abs(actualRise - apexHeight) <= 0.005,
          `${name}: apex rise=${actualRise} m, expected ${apexHeight} m`,
        );
        assert.ok(leftSoleApex.y > apexHeight, `${name}: leftSole airborne at apex (${leftSoleApex.y})`);
        assert.ok(rightSoleApex.y > apexHeight, `${name}: rightSole airborne at apex (${rightSoleApex.y})`);

        // Check continuity and joint limits across the entire jump at 60 Hz.
        const pelvis: IAutoMovieVector3[] = [];
        const samples: number = Math.round(tSettled * 60);
        for (let i: number = 0; i <= samples; ++i) {
          const second: number = (tSettled * i) / samples;
          const sample = reader.read({ second, side: i === samples ? "left" : "right" });
          assertJointLimits(motion, sample, "jumper");
          pelvis.push(readSiteWorld(motion, sample, "jumper").position);
        }
        const pops = detectJointPops(pelvis);
        assert.equal(pops.popCount, 0, `${name}: unexpected jump pop max=${pops.maxPop}`);

        return { actualAirtime, actualRise, endZ: pelvis.at(-1)!.z };
      };

      const baseline = measureJump("jump-baseline", 0.4, 0.6);
      const tallerSameTime = measureJump("jump-taller-same-time", 0.9, 0.6);
      const longerSameHeight = measureJump("jump-longer-same-height", 0.4, 1.2);

      // Varying apex height (+0.5 m) keeps airtime completely fixed (gravity would force T_air = 0.857 s).
      assert.ok(Math.abs(tallerSameTime.actualAirtime - baseline.actualAirtime) <= 1e-9);
      assert.ok(Math.abs((tallerSameTime.actualRise - baseline.actualRise) - 0.5) <= 0.005);

      // Doubling airtime (0.6 s -> 1.2 s) keeps apex height completely fixed (gravity would force H = 1.766 m).
      assert.ok(Math.abs(longerSameHeight.actualRise - baseline.actualRise) <= 0.005);
      assert.ok(Math.abs(longerSameHeight.actualAirtime - 2 * baseline.actualAirtime) <= 1e-9);
    } finally {
      compiler.close();
    }
  });
});

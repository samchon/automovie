import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { axisAngleQuaternion } from "./internal/axisAngleQuaternion.ts";
import { createAircraftRig } from "./internal/createAircraftRig.ts";
import { readSiteWorld } from "./internal/readSiteWorld.ts";

const RAD: number = Math.PI / 180;
const DEG: number = 180 / Math.PI;
const ALTITUDE: number = 50;
const RADIUS: number = 100;
const DURATION: number = 4.0;
const SWEEP_DEG: number = 90;

function instantRef(id: string): { readonly type: "instant"; readonly id: string } {
  return { type: "instant", id };
}

function buildTurnStaging(id: string, peakBankDeg: number): IAutoMovieStaging {
  const rig = createAircraftRig("plane");
  const count: number = 16;
  const instants = Array.from({ length: count + 1 }, (_, i) => ({
    type: "instant" as const,
    id: `k${i}`,
    at: { type: "second" as const, second: (DURATION * i) / count },
  }));

  const placeAt = (share: number): IAutoMovieRigidTransform => {
    const yawRad: number = SWEEP_DEG * share * RAD;
    // Smooth symmetric bank profile: 0 at endpoints, peakBankDeg at midpoint.
    const bankRad: number = peakBankDeg * AutoMovieGeometryMath.sin(Math.PI * share) * RAD;
    const position: IAutoMovieVector3 = {
      x: RADIUS * (1 - AutoMovieGeometryMath.cos(yawRad)),
      y: ALTITUDE,
      z: RADIUS * AutoMovieGeometryMath.sin(yawRad),
    };
    const qYaw: IAutoMovieQuaternion = axisAngleQuaternion({ x: 0, y: 1, z: 0 }, yawRad);
    const qRoll: IAutoMovieQuaternion = axisAngleQuaternion({ x: 0, y: 0, z: 1 }, bankRad);
    return {
      position,
      rotation: AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(qYaw, qRoll)),
    };
  };

  const keys = instants.map(({ id: keyId }, i) => ({
    at: instantRef(keyId),
    place: placeAt(i / count),
  }));

  return {
    type: "staging",
    id,
    gravity: { x: 0, y: -9.81, z: 0 },
    clearance: null,
    tolerance: { distance: 0.01, angle: 0.5, time: 0.001 },
    end: instantRef(`k${count}`),
    bodies: [
      {
        id: "plane",
        rig,
        start: { in: { type: "world" }, place: placeAt(0) },
      },
    ],
    statements: [
      ...instants,
      {
        type: "base",
        id: "turnArc",
        body: "plane",
        during: { type: "interval", from: instantRef("k0"), to: instantRef(`k${count}`) },
        pace: { type: "keyed" },
        keys: [],
        root: { in: { type: "world" }, keys },
      },
    ],
  };
}

describe("Animator acceptance — Banked aircraft turn without gravity or aerodynamics", (): void => {
  test("changing only the bank curve keeps route and heading identical while wingtip landmarks match authored roll at interior samples", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      const bankedCompiled = compiler.staging.compile({ staging: buildTurnStaging("banked-turn", 30) });
      const levelCompiled = compiler.staging.compile({ staging: buildTurnStaging("level-turn", 0) });
      assert.ok(bankedCompiled.success && bankedCompiled.value !== null, bankedCompiled.success ? "" : JSON.stringify(bankedCompiled.errors));
      assert.ok(levelCompiled.success && levelCompiled.value !== null, levelCompiled.success ? "" : JSON.stringify(levelCompiled.errors));

      const bankedMotion = bankedCompiled.value.motion;
      const levelMotion = levelCompiled.value.motion;
      const bankedReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: bankedMotion }).value!;
      const levelReader = AutoMovieKinematicsMotionPlaying.prepare({ motion: levelMotion }).value!;

      // Inspect interior instants (including midpoints strictly between consecutive keys).
      const interiorSeconds: readonly number[] = [0.625, 1.125, 1.625, 2.0, 2.375, 2.875, 3.375];
      for (const second of interiorSeconds) {
        const share: number = second / DURATION;
        const expectedYawRad: number = SWEEP_DEG * share * RAD;
        const expectedBankDeg: number = 30 * AutoMovieGeometryMath.sin(Math.PI * share);

        const sBank = bankedReader.read({ second, side: "right" });
        const sLevel = levelReader.read({ second, side: "right" });

        const rootBank = readSiteWorld(bankedMotion, sBank, "plane");
        const rootLevel = readSiteWorld(levelMotion, sLevel, "plane");

        // 1. Altitude stays strictly at authored 50 m (zero gravity drop).
        assert.ok(Math.abs(rootBank.position.y - ALTITUDE) <= 0.01, `banked altitude drift at ${second} s: ${rootBank.position.y}`);
        assert.ok(Math.abs(rootLevel.position.y - ALTITUDE) <= 0.01, `level altitude drift at ${second} s: ${rootLevel.position.y}`);

        // 2. Both curves follow the exact same spatial route.
        const routeGap: number = AutoMovieGeometryVector3.distance(rootBank.position, rootLevel.position);
        assert.ok(routeGap <= 0.01, `route diverged at ${second} s: ${routeGap} m`);

        // 3. Nose landmark forward vector matches authored tangent heading within tolerance.angle (0.5 deg).
        for (const [label, motion, sample, root] of [
          ["banked", bankedMotion, sBank, rootBank],
          ["level", levelMotion, sLevel, rootLevel],
        ] as const) {
          const nose = readSiteWorld(motion, sample, "plane", "nose").position;
          const forward = AutoMovieGeometryVector3.normalize(
            AutoMovieGeometryVector3.subtract(nose, root.position),
          );
          const expectedDir: IAutoMovieVector3 = {
            x: AutoMovieGeometryMath.sin(expectedYawRad),
            y: 0,
            z: AutoMovieGeometryMath.cos(expectedYawRad),
          };
          const dot: number = Math.min(1, Math.max(-1, AutoMovieGeometryVector3.dot(forward, expectedDir)));
          const headingErrDeg: number = AutoMovieGeometryMath.acos(dot) * DEG;
          assert.ok(
            headingErrDeg <= 0.5,
            `${label} heading error at ${second} s: ${headingErrDeg} deg`,
          );
        }

        // 4. Wingtip roll landmarks match authored bank angle in banked turn and 0 deg in level turn.
        const measureBankDeg = (
          motion: typeof bankedMotion,
          sample: typeof sBank,
        ): number => {
          const left = readSiteWorld(motion, sample, "plane", "leftWingtip").position;
          const right = readSiteWorld(motion, sample, "plane", "rightWingtip").position;
          const dy: number = left.y - right.y;
          const horiz: number = Math.sqrt(
            (left.x - right.x) * (left.x - right.x) + (left.z - right.z) * (left.z - right.z),
          );
          return AutoMovieGeometryMath.atan2(dy, horiz) * DEG;
        };

        const actualBankDeg: number = measureBankDeg(bankedMotion, sBank);
        const actualLevelDeg: number = measureBankDeg(levelMotion, sLevel);
        assert.ok(
          Math.abs(actualBankDeg - expectedBankDeg) <= 0.5,
          `banked roll at ${second} s: got ${actualBankDeg} deg, expected ${expectedBankDeg} deg`,
        );
        assert.ok(
          Math.abs(actualLevelDeg) <= 0.5,
          `level roll at ${second} s: got ${actualLevelDeg} deg, expected 0 deg`,
        );
      }
    } finally {
      compiler.close();
    }
  });
});

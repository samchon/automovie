import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { humanFixtureBody } from "./humanFixtureBody";

/** An upright arm and its independent rest-rig geometry shared by the bend solve suites. */
export namespace HumanBendSolveFixture {
  /** The public arm presets each solve falls back to. */
  export const preparePreset: typeof AutoMovieMotionHumanBend.prepareArm = AutoMovieMotionHumanBend.prepareArm;

  /** Independent world-space arm geometry from the stored rest joints. */
  export interface IBendFixture {
    body: IAutoMovieMotionHumanBody;
    posture: IAutoMovieMotionHumanPosture;
    shoulder: IAutoMovieVector3;
    point: IAutoMovieVector3;
    upper: number;
    forearm: number;
  }

  /** Build the upright body and a wrist below and forward of the left shoulder. */
  export async function bendFixture(): Promise<IBendFixture> {
    const body = await humanFixtureBody("m-average");
    const shoulder: IAutoMovieVector3 =
      body.rest[AutoMovieCoreBoneIndex.leftUpperArm]!;
    const elbow: IAutoMovieVector3 =
      body.rest[AutoMovieCoreBoneIndex.leftLowerArm]!;
    const wrist: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.leftHand]!;
    return {
      body,
      posture: {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      },
      shoulder,
      point: { x: shoulder.x + 0.2, y: shoulder.y - 0.3, z: shoulder.z + 0.25 },
      upper: AutoMovieCoreVector3.distance(shoulder, elbow),
      forearm: AutoMovieCoreVector3.distance(elbow, wrist),
    };
  }

  /** Compare a chosen elbow with the two lengths measured from the rest rig. */
  export function assertOnWristCircle(
    fixture: IBendFixture,
    wrist: IAutoMovieVector3,
    elbow: IAutoMovieVector3,
  ): void {
    assert.ok(nclose(AutoMovieCoreVector3.distance(fixture.shoulder, elbow), fixture.upper, 1e-6));
    assert.ok(nclose(AutoMovieCoreVector3.distance(elbow, wrist), fixture.forearm, 1e-6));
  }

  /** Require a complete bend solution before checking its geometry. */
  export function accepted<T, Fallback>(result: IAutoMovieResult<T, IAutoMovieMotionError, Fallback>): T {
    assert.ok(result.success);
    return result.value;
  }

  /** Reflect a world point across the performer's median plane. */
  export function mirror(point: IAutoMovieVector3): IAutoMovieVector3 {
    return { ...point, x: -point.x };
  }
}

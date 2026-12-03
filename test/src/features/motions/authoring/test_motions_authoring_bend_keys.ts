import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBend,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { vclose } from "../../internal/vclose";

/**
 * A static trunk is bound once for two distinct wrists, and action seconds
 * are admitted before any wrist request is read.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the shared posture stage and key-time admission.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public keyed and live Bend readers on a stored arm and observes their input reads.
 * @evidence contracts/development/testing.md#independent-expectations The one-wrist solve gives the placement and posture-read baseline independently for each wrist; a non-finite or repeated second cannot name a distinct time key.
 */
export async function test_motions_authoring_bend_keys(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const shoulder: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
  const first: IAutoMovieVector3 = {
    x: shoulder.x + 0.2,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.25,
  };
  const next: IAutoMovieVector3 = { ...first, z: first.z + 0.01 };
  let postureReads: number = 0;
  let wristReads: number = 0;
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    get joints(): IAutoMovieMotionHumanPosture["joints"] {
      ++postureReads;
      return {};
    },
    limbs: {},
  };
  const fixed = { body, side: "left" } as const;
  function key(
    time: number,
    point: IAutoMovieVector3,
  ): AutoMovieMotionHumanBend.ISolveKey {
    return {
      time,
      posture,
      get point(): IAutoMovieVector3 {
        ++wristReads;
        return point;
      },
    };
  }

  const live: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve> =
    AutoMovieMotionHumanBend.prepareSolve(fixed);
  const firstHint: IAutoMovieVector3 = live({ posture, point: first });
  const onePosture: number = postureReads;
  const nextHint: IAutoMovieVector3 = live({ posture, point: next });
  postureReads = 0;
  const read: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveKeys> =
    AutoMovieMotionHumanBend.prepareSolveKeys(fixed, [
      key(0.25, first),
      key(0.75, next),
    ]);
  TestValidator.predicate(
    "two fixed wrists bind one posture and replay both hints in any order",
    [0.75, 0.25, 0.25, 0.75].every((time: number): boolean =>
      vclose(read(time)!, time === 0.25 ? firstHint : nextHint, 1e-9),
    ) &&
      onePosture > 0 &&
      postureReads === onePosture &&
      wristReads === 2,
  );

  for (const time of [NaN, Infinity, -Infinity, 0.25]) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanBend.prepareSolveKeys(fixed, [
          key(0.25, first),
          key(time, next),
        ]),
    );
    TestValidator.predicate(
      `reject ${time} as the second key before reading any wrist or posture`,
      refusal?.kind === "parameter" &&
        refusal.axis === "keys[1].time" &&
        wristReads === 2 &&
        postureReads === onePosture,
    );
  }
}

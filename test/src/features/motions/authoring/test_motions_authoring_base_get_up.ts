import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanPose } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPose";
import {
  LIE_DOWN_POSES,
} from "../../../../../packages/motions/src/internal/floor-support/recovery/LIE_DOWN_POSES";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * The rise transition carries a body lying on its back up through sitting and
 * a squat to standing, and declares the standing base it ends on.
 *
 * On a trained m-average performer lying on its back, over phases `rising`
 * 0.87 s, `seated` 0.87 s, `squatting` 0.87 s and `standing` (0 s):
 *
 * 1. The symmetric rise (`sit`, `squat`, `stood`) lasts the phases and ends
 *    standing.
 * 2. A standing entry is refused on `base`; a route that does not end `stood`
 *    is refused on `route`.
 * 3. The plan's postures read forward and shuffled are identical.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the symmetric rise, the entry and route refusals and the read order.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the base through the owner and reads its duration, base, postures and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The duration is the phases' sum and the ending base is standing by the contract; the refusals name the entry's base and the route.
 */
export async function test_motions_authoring_base_get_up(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const lying: IAutoMovieMotionHumanPosture = {
    ...LIE_DOWN_POSES.supine,
    ...AutoMovieMotionHumanPose.lying({ yaw: 0, turn: 0 }),
    root: { x: 0, y: 0.12, z: 0 },
    limbs: {},
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { posture: lying, base: { kind: "lying" } },
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "rising", length: 0.87, event: false },
        { name: "seated", length: 0.87 },
        { name: "squatting", length: 0.87 },
        { name: "standing", length: 0 },
      ],
    });
  const route: IAutoMovieMotionHumanBase.IRiseStage<string>[] = [
    { stage: "sit", time: "seated" },
    { stage: "squat", time: "squatting" },
    { stage: "stood", time: "standing" },
  ];
  const base = AutoMovieMotionHumanBase.getUp(context, {
    phases,
    start: "rising",
    route,
  });
  const risen = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const evaluate = AutoMovieMotionHumanEvaluator.prepareRead(body, risen);
  const posture = (time: number) => evaluate(time, [], undefined, lying);
  TestValidator.predicate(
    "the rise lasts the phases and ends standing",
    nclose(risen.end, phases.end, 1e-9) &&
      risen.ends?.kind === "standing",
  );

  function refused(axis: string, build: () => unknown): boolean {
    try {
      build();
    } catch (error: unknown) {
      return (
        error instanceof AutoMovieMotionHumanRefusal && error.axis === axis
      );
    }
    return false;
  }
  TestValidator.predicate(
    "a standing entry and a route not ending standing are refused",
    refused("base", () =>
      AutoMovieMotionHumanBase.getUp(motionActionContext(body, {}), {
        phases,
        start: "rising",
        route,
      }),
    ) &&
      refused("route", () =>
        AutoMovieMotionHumanBase.getUp(context, {
          phases,
          start: "rising",
          route: route.slice(0, 2),
        }),
      ),
  );

  const seconds: number[] = Array.from(
    { length: 8 },
    (_: unknown, i: number): number => (risen.end * i) / 7,
  );
  const forward: string[] = seconds.map((s: number): string =>
    JSON.stringify(posture(s)),
  );
  const shuffled: string[] = new Array<string>(seconds.length);
  for (let i: number = 0; i < seconds.length; ++i) {
    const j: number = (i * 3) % seconds.length;
    shuffled[j] = JSON.stringify(posture(seconds[j]!));
  }
  TestValidator.equals("postures read in any order agree", shuffled, forward);
}

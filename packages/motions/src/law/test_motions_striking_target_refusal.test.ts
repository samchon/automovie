import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanStrike,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Refuse a targetless staged limb strike on the public target parameter.
 *
 * Scenarios:
 *
 * 1. Knee, close and foot strikes report a parameter refusal on `at` when
 *    the target is `none`.
 */
export async function test_motions_striking_target_refusal(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: { at: IAutoMovieMotionTarget } = { at: { kind: "none" } };
  const context: IAutoMovieMotionHumanActionContext<typeof params> =
    motionActionContext(body, params);

  for (const [name, prepare] of [
    ["knee", () => AutoMovieMotionHumanStrike.knee(context)],
    [
      "closeStrike",
      () =>
        AutoMovieMotionHumanStrike.closeStrike({
          ...context,
          params: { ...params, technique: "horizontalElbow" },
        }),
    ],
    [
      "footStrike",
      () =>
        AutoMovieMotionHumanStrike.footStrike({
          ...context,
          params: { ...params, technique: "side" },
        }),
    ],
  ] as const) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      prepare,
    );
    TestValidator.equals(
      `${name} requires a target`,
      [refusal?.kind, refusal?.axis, refusal?.value],
      ["parameter", "at", "none"],
    );
  }
}

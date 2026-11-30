import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRelease,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { release } from "../../../../../packages/motions/src/throwing/internal/release";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A release lets go of what the hand holds and refuses an empty hand.
 *
 * On a trained m-average performer standing at the origin holding nothing:
 *
 * 1. Releasing either hand with no prop to loose is refused as an
 *    `affordance` on `hand`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenario names the empty-hand refusal and its axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law and reads the typed refusal's kind and axis.
 * @evidence contracts/development/testing.md#independent-expectations The expected axis is the law's documented refusal.
 */
export async function test_motions_throwing_release(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const refusal = (
    params: IAutoMovieMotionHumanRelease.IParams,
  ): readonly [string, string] | null => {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRelease.IParams> =
      motionActionContext(body, params);
    const caught: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => release.plan(context),
    );
    return caught === null ? null : [caught.kind, caught.axis];
  };
  TestValidator.equals(
    "an empty hand has nothing to let go of",
    [refusal({}), refusal({ hand: "left" })],
    [
      ["affordance", "hand"],
      ["affordance", "hand"],
    ],
  );
}

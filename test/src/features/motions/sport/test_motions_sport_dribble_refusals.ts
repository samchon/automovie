import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { dribble } from "../../../../../packages/motions/src/sport/internal/dribble";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * The dribble rides a ground walk or run and refuses any other entry.
 *
 * On a trained m-average performer standing at the origin with the ball in
 * the right hand and no carrier, the dribble is refused as an `affordance` on
 * `over`, whatever its count, before it reads the ball.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenario names the carrier refusal and its axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the law and reads the typed refusal's kind and axis.
 * @evidence contracts/development/testing.md#independent-expectations The expected axis is the contract's documented refusal.
 */
export async function test_motions_sport_dribble_refusals(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const refusal = (
    params: IAutoMovieMotionHumanBallSport.IDribble,
  ): readonly [string, string] | null => {
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IDribble> =
      motionActionContext(body, params, { holds: { right: "ball" } });
    const caught: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () => dribble.plan(context),
    );
    return caught === null ? null : [caught.kind, caught.axis];
  };
  TestValidator.equals(
    "a dribble without a ground walk or run is refused on over",
    [refusal({ ball: "ball" }), refusal({ ball: "ball", count: 2 })],
    [
      ["affordance", "over"],
      ["affordance", "over"],
    ],
  );
}

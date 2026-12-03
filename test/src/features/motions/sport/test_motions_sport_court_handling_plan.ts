import { AutoMovieMotionHumanCourt as Court } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { stockCourtBall } from "../../internal/fixtures/stockCourtBall";
import { motionActionContext } from "../../internal/motionActionContext";

/** Court possession requires a portable ball, and paired dunk hands target distinct rim sites. */
export async function test_motions_sport_court_handling_plan(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const ball = stockCourtBall();
  for (const held of [false, true]) {
    const context = motionActionContext(
      body,
      {},
      {
        props: [ball],
        holds: held ? { right: ball.subject } : {},
      },
    );
    TestValidator.equals(
      "entry possession",
      Court.holdsBall(context, ball.subject),
      held,
    );
  }
  const fixed = motionActionContext(
    body,
    {},
    {
      props: [{ ...ball, fixed: true }],
      holds: { right: ball.subject },
    },
  );
  TestValidator.equals(
    "a fixed sphere cannot be held",
    Court.holdsBall(fixed, ball.subject),
    false,
  );
  for (const [side, hands, share] of [
    ["right", 1, 0.25],
    ["left", 1, 0.25],
    ["right", 2, 0.125],
    ["left", 2, 0.375],
  ] as const) {
    TestValidator.equals(
      "dunk rim hand",
      Court.rimHand("basket", 0.225, side, hands),
      {
        effector: { type: "hand", side },
        target: {
          type: "ring",
          of: { type: "site", entity: "basket", site: "rimOpening" },
          radius: 0.225,
          share,
        },
        track: "live",
      },
    );
  }
}

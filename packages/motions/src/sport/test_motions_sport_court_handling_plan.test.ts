import { AutoMovieMotionHumanCourt as Court } from "@automovie/motions";
import { assert } from "../../../../test/src/support/unit";

import { humanFixtureBody } from "../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { stockCourtBall } from "../../../../test/src/features/internal/fixtures/stockCourtBall";
import { motionActionContext } from "../../../../test/src/features/internal/motionActionContext";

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
    assert.deepEqual(Court.holdsBall(context, ball.subject), held, "entry possession");
  }
  const fixed = motionActionContext(
    body,
    {},
    {
      props: [{ ...ball, fixed: true }],
      holds: { right: ball.subject },
    },
  );
  assert.deepEqual(Court.holdsBall(fixed, ball.subject), false, "a fixed sphere cannot be held");
  for (const [side, hands, share] of [
    ["right", 1, 0.25],
    ["left", 1, 0.25],
    ["right", 2, 0.125],
    ["left", 2, 0.375],
  ] as const) {
    assert.deepEqual(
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
      "dunk rim hand",
    );
  }
}

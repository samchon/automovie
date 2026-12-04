import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanHousehold,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { ballPossessions } from "../../internal/ballPossessions";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { stockCourtBall } from "../../internal/fixtures/stockCourtBall";
import { nclose } from "../../internal/nclose";

/**
 * The failed fumble ends the grip and begins flight on the same cue.
 *
 * Scenarios:
 * 1. A performer drops a previously held ball 0.3 s into the action.
 * 2. Custody changes from hold to launch and the take passes the audit.
 */
export async function test_motions_daily_household_drop_take(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const stand = {
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 0.5 },
  } as const;
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "household-drop",
    performers: [{
      subject: "a",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "elite" },
    }],
    props: [stockCourtBall()],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "pickUp",
        template: AutoMovieMotionHumanHandling.pickUp,
        params: { prop: "ball", handle: "grip", lift: 0 },
      })
      .play(stand)
      .play({
        name: "dropObject",
        template: AutoMovieMotionHumanHousehold.dropObject,
        params: { prop: "ball", side: "right", holdSeconds: 0.3, openSeconds: 0.3 },
        anchor: "drop",
      })
      .play(stand).node,
  });
  const drop: IAutoMovieMotionHumanSegment = take
    .segments("a")
    .find((segment: IAutoMovieMotionHumanSegment) => segment.id === "drop")!;
  TestValidator.equals(
    "the drop publishes its cue",
    drop.motion.events.map((event) => event.name),
    ["dropped"],
  );
  TestValidator.predicate(
    "the ball leaves exactly 0.3 s into the drop",
    nclose(take.flights("ball")[0]!.launch, drop.offset + 0.3, 1e-9),
  );
  TestValidator.equals(
    "the ball's custody",
    ballPossessions(take.play("ball")),
    ["hold:a:false", "launch:a"],
  );
  assertTakeClean("the household drop", take);
}

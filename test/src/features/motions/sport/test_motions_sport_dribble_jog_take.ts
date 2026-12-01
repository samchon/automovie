import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanThrowCatch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { ballPossessions } from "../../internal/ballPossessions";
import { stockCourtPassFixture } from "../../internal/fixtures/stockCourtPassFixture";

/**
 * A right-hand basketball dribble over a jog plays as a whole take: the hand
 * that picked the ball up pushes it down three times while the run carries
 * the body 4 m, takes it back after each floor bounce, and holds it at the
 * end.
 *
 * On the stock m-average body and stock basketball, an elite performer picks
 * the ball up in the right hand, jogs 4 m along +Z with `dribble` (count 3)
 * over the run, and stands:
 *
 * Scenarios:
 *
 * 1. The dribble names `push1`, `release1`, `push2`, `release2`, `push3`,
 *    `release3` and `held`, in that order, inside the run's window.
 * 2. The ball's play is one possession chain by the dribbler: the pickup's
 *    hold, then for each bounce a launch and the same hand's hold again, which
 *    takes the rebound back rather than catching a pass.
 * 3. The take passes the motion audit at 24 Hz: no jump in any displayed
 *    channel at the dribble's entry or its pushes, the hand clear of the ball
 *    and the feet planted.
 */
export async function test_motions_sport_dribble_jog_take(): Promise<void> {
  const { ball, cast } = await stockCourtPassFixture();
  const dribble = AutoMovieMotionHumanThrowCatch.dribble;
  const Chain = AutoMovieMotionHumanChain.extend({ dribble });
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "dribble-jog",
      laws: [dribble],
      performers: [cast("p", 0, 0, 0)],
      props: [ball],
      composition: Chain.subject("p")
        .pickUp({ prop: "ball", handle: "grip", lift: 0 }, "pickup")
        .run({ to: { x: 0, y: 0, z: 4 }, pace: "jog" }, "jog")
        .over((u) => u.dribble({ ball: "ball", hand: "right", count: 3 }))
        .stand({ hold: 0.3 }).node,
    });
  // 1.
  const run: IAutoMovieMotionHumanSegment = take
    .segments("p")
    .find((segment) => segment.id === "jog")!;
  const bounces: IAutoMovieMotionHumanSegment = take
    .overlays("p")
    .find((segment) => segment.law.name === "dribble")!;
  const names: string[] = bounces.plan.events.map(
    (event: IAutoMovieMotionEvent): string => event.name,
  );
  const expected: string[] = [
    "push1",
    "release1",
    "push2",
    "release2",
    "push3",
    "release3",
    "held",
  ];
  const seconds: number[] = expected.map(
    (name: string): number =>
      bounces.start +
      bounces.plan.duration *
        bounces.plan.events.find((event) => event.name === name)!.share,
  );
  TestValidator.predicate(
    `the dribble's events in order inside the run (${names.join(", ")})`,
    expected.every((name: string) => names.includes(name)) &&
      seconds.every((s: number, i: number) => i === 0 || s > seconds[i - 1]!) &&
      seconds[0]! >= run.start &&
      seconds.at(-1)! <= run.end,
  );

  // 2.
  TestValidator.equals(
    "one dribbler's possession chain",
    ballPossessions(take.play("ball")),
    [
      "hold:p:false",
      "launch:p",
      "hold:p:false",
      "launch:p",
      "hold:p:false",
      "launch:p",
      "hold:p:false",
    ],
  );

  // 3.
  assertTakeClean("the jogging dribble", take);
}

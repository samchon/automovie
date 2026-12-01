import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { ballPossessions } from "../../internal/ballPossessions";
import { stockCourtPassFixture } from "../../internal/fixtures/stockCourtPassFixture";
import { nclose } from "../../internal/nclose";

/**
 * Seconds from the chest pass's release to the catch: the court pass fixture's
 * 0.4 s staging value, a 1.6 m pass at about 4 m/s.
 */
const FLIGHT: number = 0.4;

/**
 * A defender's reaction to the passer's release, seconds: a simple visual
 * reaction time of about 0.2 s (Welford 1980, Reaction Times, ch. 3).
 */
const REACTION: number = 0.2;

/**
 * A receiver running onto a chest pass catches it on the move, and a defender
 * reacts to the release by closing out on the catch.
 *
 * On the stock m-average bodies and stock basketball, an elite passer at the
 * origin facing +Z picks the ball up and chest-passes it to a point 1.6 m
 * ahead at chest height. The receiver runs 3 m across in front of the passer,
 * facing it, and arrives at that point as the ball does, catching it in both
 * hands over the run's last stride; then stands holding it. The defender,
 * beside the receiver's arrival, starts its closeout `REACTION` seconds after
 * the release and raises a high-hand contest at the ball.
 *
 * Scenarios:
 *
 * 1. The ball's play is the passer's pickup, its launch and the receiver's
 *    catch, which captures that launch.
 * 2. The receiver's catch contacts the ball `FLIGHT` seconds after the
 *    release, while its run is still carrying it.
 * 3. The defender's closeout starts `REACTION` seconds after the release.
 * 4. The three performers pass the motion audit at 24 Hz: the hands meet the
 *    ball without cutting into it and the feet stay planted.
 */
export async function test_motions_sport_court_catch_moving(): Promise<void> {
  const { ball, cast } = await stockCourtPassFixture();
  const catchAt: IAutoMovieVector3 = { x: 0, y: 1.33, z: 1.6 };
  const passer = AutoMovieMotionHumanChain.subject("passer")
    .pickUp({ prop: "ball", handle: "grip", lift: 0 }, "pickup")
    .stand({ hold: 2.5 }, "gather")
    .ballSport(
      { kind: "chestPass", prop: "ball", at: catchAt, flightSeconds: FLIGHT },
      "pass",
    )
    .stand({ hold: 0.5 });
  const receiver = AutoMovieMotionHumanChain.subject("receiver")
    .run({ to: { x: 0, y: 0, z: 2.1 }, pace: "run", face: 180 }, "cut")
    .over((u) =>
      u.stageCatch(
        { partner: "pass", ball: "ball", hands: "two", intercept: FLIGHT },
        "receipt",
      ),
    )
    .sync({ of: "pass", event: "stroke", align: "arrive", offset: FLIGHT })
    .stand({ hold: 0.5 });
  const defender = AutoMovieMotionHumanChain.subject("defender")
    .run({ to: { x: -0.7, y: 0, z: 2.4 }, pace: "run", face: 180 }, "closeout")
    .sync({ of: "pass", event: "stroke", align: "start", offset: REACTION })
    .ballSport(
      { kind: "highHandContest", at: catchAt },
      "contest",
    )
    .stand({ hold: 0.3 });
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "court-moving",
      performers: [
        cast("passer", 0, 0, 0),
        cast("receiver", 3, 2.1, 180),
        cast("defender", -2.2, 3.4, 180),
      ],
      props: [ball],
      composition: passer.with(receiver, defender).node,
    });

  // 1.
  TestValidator.equals(
    "the pass's possession chain",
    ballPossessions(take.play("ball")),
    ["hold:passer:false", "launch:passer", "hold:receiver:true"],
  );

  // 2.
  const flight = take.flights("ball")[0]!;
  const cut: IAutoMovieMotionHumanSegment = take
    .segments("receiver")
    .find((segment) => segment.id === "cut")!;
  TestValidator.predicate(
    `the catch is made on the run (${flight.capturedAt?.toFixed(3)} s, run ${cut.start.toFixed(3)}-${cut.end.toFixed(3)} s)`,
    flight.capturedAt !== undefined &&
      nclose(flight.capturedAt, flight.launch + FLIGHT, 1e-9) &&
      flight.capturedAt > cut.start &&
      flight.capturedAt <= cut.end,
  );

  // 3.
  const closeout: IAutoMovieMotionHumanSegment = take
    .segments("defender")
    .find((segment) => segment.id === "closeout")!;
  TestValidator.predicate(
    `the defender reacts to the release (${closeout.start.toFixed(3)} s after ${flight.launch.toFixed(3)} s)`,
    nclose(closeout.start, flight.launch + REACTION, 1e-9),
  );

  // 4.
  assertTakeClean("the moving catch and closeout", take);
}

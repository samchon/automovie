import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";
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
 * The release's pause before the hand opens, seconds: its `hold` phase.
 */
const PAUSE: number = 0.15;

/**
 * A performer who has picked up a ball lets it go from a still hand.
 *
 * On the stock m-average body and stock basketball, an elite performer at the
 * origin facing +Z picks the ball up in its right hand, stands, releases it
 * and stands again.
 *
 * Scenarios:
 *
 * 1. The release's one event is `open`: its `hold` phase names no event.
 * 2. The ball's play is the pickup's hold, then the release's launch.
 * 3. The launch leaves the hand `PAUSE` seconds after the release starts, at
 *    its `open` event.
 * 4. The take passes the motion audit at 24 Hz.
 * 5. A hand that holds nothing is refused.
 */
export async function test_motions_throwing_release_drop(): Promise<void> {
  const { ball, cast } = await stockCourtPassFixture();
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "release-drop",
      performers: [cast("a", 0, 0, 0)],
      props: [ball],
      composition: AutoMovieMotionHumanChain.subject("a")
        .pickUp({ prop: "ball", handle: "grip", lift: 0 }, "pickup")
        .stand({ hold: 0.5 })
        .release({ hand: "right", prop: "ball" }, "drop")
        .stand({ hold: 0.5 }).node,
    });
  const drop: IAutoMovieMotionHumanSegment = take
    .segments("a")
    .find((segment: IAutoMovieMotionHumanSegment) => segment.id === "drop")!;

  // 1.
  TestValidator.equals(
    "the release's events",
    drop.plan.events.map((event) => event.name),
    ["open"],
  );

  // 2.
  TestValidator.equals("the ball's play", ballPossessions(take.play("ball")), [
    "hold:a:false",
    "launch:a",
  ]);

  // 3.
  const flight = take.flights("ball")[0]!;
  TestValidator.predicate(
    `the hand opens at ${flight.launch.toFixed(3)} s, the release from ${drop.start.toFixed(3)} s`,
    nclose(flight.launch, drop.start + PAUSE, 1e-9),
  );

  // 4.
  assertTakeClean("the release", take);

  // 5.
  TestValidator.error("an empty hand", (): void => {
    new AutoMovieMotionHumanPerformance({
      seed: "release-empty",
      performers: [cast("a", 0, 0, 0)],
      props: [ball],
      composition: AutoMovieMotionHumanChain.subject("a")
        .release({ hand: "left" })
        .stand({ hold: 0.5 }).node,
    }).segments("a");
  });
}

import type {
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanActions,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { stockCourtPassFixture } from "../../internal/fixtures/stockCourtPassFixture";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A staged catch follows the displayed defender and its reflected flight.
 *
 * Scenarios:
 *
 * 1. A reflection that still reaches the receiver is caught at the named
 *    interception in either declaration order.
 * 2. The raised left hand after the slide deflects a later, higher pass away from
 *    the receiver. Both declaration orders show the same path and reject the
 *    attempted catch because the reflected pass is out of reach. The catch
 *    reads the prepared flight of each placed observer.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the successful reflected catch, the late left-hand deflection and the reach refusal in both declaration orders.
 * @evidence contracts/development/testing.md#behavioral-verification Reads actual flight contacts, capture times and sampled frames in both orders, then calls the registered catch on each prepared late deflection.
 * @evidence contracts/development/testing.md#independent-expectations The authored 0.4 s reception sets the expected catch time. The physical flight's contact names the defender's raised left hand, and the late interception must fail on reach.
 */
export async function test_motions_sport_stock_court_deflection(): Promise<void> {
  const { ball, cast, chestPass, receive, catchParams } =
    await stockCourtPassFixture();
  const pass = chestPass(0.25, 1.33);
  const blocker = AutoMovieMotionHumanChain.subject("defender")
    .walk(
      {
        to: { x: 0.25, y: 0, z: 1.02 },
        pace: "fast",
        facing: { yaw: 180 },
        manner: { pace: 1.36 },
      },
      "slide",
    )
    .ballSport(
      {
        kind: "highHandContest",
        at: { x: 0, y: 1.85, z: 0.2 },
        manner: { pace: 1.2 },
      },
      "contest",
    )
    .stand({ hold: 0.5 }, "recover");
  const observing = AutoMovieMotionHumanChain.subject("receiver").stand(
    { hold: 3 },
    "target",
  );
  const crowded = [
    cast("passer", 0, 0, 0),
    cast("receiver", 0, 1.57, 180),
    cast("defender", 0.75, 1.02, 180),
  ];
  function contestedTake(
    delivery: typeof pass,
    receiver: typeof observing,
    receiverFirst: boolean,
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "court-witness",
      performers: crowded,
      props: [ball],
      composition: delivery.with(
        ...(receiverFirst ? [receiver, blocker] : [blocker, receiver]),
      ).node,
    });
  }

  const reflected = [false, true].map((receiverFirst) =>
    contestedTake(pass, receive, receiverFirst),
  );
  const reflectionSamples: IAutoMovieVector3[][] = [];
  for (const take of reflected) {
    const flight = take.flights("ball")[0]!;
    const arrival: number = flight.launch + catchParams.intercept;
    TestValidator.predicate(
      "the staged catch takes the reachable reflection at the named time",
      flight.contact?.struck.kind === "person" &&
        flight.contact.struck.subject === "defender" &&
        flight.contact.outcome === "bounce" &&
        flight.end < arrival &&
        flight.capturedAt !== undefined &&
        nclose(flight.capturedAt, arrival, 1e-10),
    );
    reflectionSamples.push(
      [0.3, 0.4].map(
        (after) => take.prop("ball", flight.launch + after).position,
      ),
    );
  }
  TestValidator.predicate(
    "the reflected catch sees the same ball in either declaration order",
    reflectionSamples[0]!.every((position, index) =>
      vclose(position, reflectionSamples[1]![index]!, 1e-10),
    ),
  );

  // Give the defender time to raise a hand after the slide and send the ball
  // through that hand's height. The low pass above meets the arm on the way in.
  const highPass = chestPass(0.85, 1.62);
  const blocked = contestedTake(highPass, observing, false);
  const reordered = contestedTake(highPass, observing, true);
  const strike = blocked.flights("ball")[0]!;
  const secondStrike = reordered.flights("ball")[0]!;
  const struck = strike.contact?.struck;
  TestValidator.predicate(
    "the raised left hand deflects the pass after the slide",
    struck?.kind === "person" &&
      struck.subject === "defender" &&
      /^left(Hand|Thumb|Index|Middle|Ring|Little)/.test(struck.bone) &&
      strike.contact?.outcome === "bounce" &&
      strike.end > blocked.segments("defender")[0]!.end &&
      strike.end < strike.launch + catchParams.intercept,
  );
  TestValidator.predicate(
    "declaration order preserves the actual release and deflection",
    nclose(secondStrike.launch, strike.launch, 1e-10) &&
      nclose(secondStrike.end, strike.end, 1e-10) &&
      struck?.kind === "person" &&
      secondStrike.contact?.struck.kind === "person" &&
      secondStrike.contact.struck.subject === struck.subject &&
      secondStrike.contact.struck.bone === struck.bone,
  );
  for (const seconds of [0.1, 0.2, 0.3])
    TestValidator.predicate(
      "the sampled deflected route keeps its film position in either declaration order",
      vclose(
        blocked.prop("ball", strike.launch + seconds).position,
        reordered.prop("ball", strike.launch + seconds).position,
        1e-10,
      ),
    );
  const stageCatch =
    AutoMovieMotionHumanActions.stageCatch as IAutoMovieMotionHumanCatchObject.IStageLaw;
  for (const take of [blocked, reordered]) {
    const context = take
      .segments("receiver")
      .find((item) => item.id === "target")!.context;
    assert.throws(
      () => stageCatch.plan({ ...context, params: catchParams }),
      (error) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "reach" &&
        error.axis === "partner" &&
        error.value === catchParams.partner &&
        error.reason.includes("beyond the arms"),
    );
  }
}

import type { IAutoMovieMotionHumanPerformer } from "@automovie/interface";
import {
  AutoMovieMotionHumanAcrobatics,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertSportSaltoFlight } from "../../internal/assertSportSaltoFlight";
import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/** Where the salto lands: 0.3 m ahead of the take-off, on the floor. */
const LANDING = { x: 0, y: 0, z: 0.3 };

/**
 * A standing salto: one forward somersault in the air, landed on the feet.
 *
 * On the stored m-average body, an elite performer at the origin facing +Z
 * performs a one-turn forward salto landing `LANDING`, registered with the
 * performance from `AutoMovieMotionHumanAcrobatics`.
 *
 * Scenarios:
 *
 * 1. The salto names the jump's `takeoff`, `apex`, `touchdown` and `settled`
 *    in that order.
 * 2. Its flight turns one whole somersault and lands upright.
 * 3. The take passes the motion audit at 24 Hz.
 * 4. A turn count that rounds below one is refused.
 */
export async function test_motions_sport_salto(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "a",
    body,
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "elite" },
  };
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "salto",
      performers: [performer],
      laws: [AutoMovieMotionHumanAcrobatics.salto],
      composition: AutoMovieMotionHumanChain.subject("a")
        .registered("salto", { to: LANDING, turns: 1 }, "salto").node,
    });
  const salto = take
    .segments("a")
    .find((segment) => segment.id === "salto")!;

  // 1.
  TestValidator.equals(
    "the salto's events",
    salto.plan.events
      .map((event) => event.name)
      .filter((name) =>
        ["takeoff", "apex", "touchdown", "settled"].includes(name),
      ),
    ["takeoff", "apex", "touchdown", "settled"],
  );

  // 2.
  TestValidator.equals(
    "one forward somersault, landed upright",
    assertSportSaltoFlight(take, "a", 1),
    [],
  );

  // 3.
  assertTakeClean("the salto", take);

  // 4.
  TestValidator.error("a salto of no turns", (): void => {
    new AutoMovieMotionHumanPerformance({
      seed: "salto-none",
      performers: [performer],
      laws: [AutoMovieMotionHumanAcrobatics.salto],
      composition: AutoMovieMotionHumanChain.subject("a")
        .registered("salto", { to: LANDING, turns: 0.4 })
        .stand({ hold: 0.5 }).node,
    }).segments("a");
  });
}

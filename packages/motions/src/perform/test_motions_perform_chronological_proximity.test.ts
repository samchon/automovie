import {
  AutoMovieEngineComposition,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { proximityDisplayFixture } from "../../../../tooling/test-runner/src/support/motions/perform/proximityDisplayFixture";

/**
 * Publishes a completed proximity stop before placing dependent candidates.
 *
 * Scenarios:
 *
 * 1. The first performer stops on a world gate. A later partner approaches
 *    the stopped display while another approaches a fixed gate.
 * 2. The partner's stale path would put their contact first. The committed
 *    stop reverses the order in either declaration order of the later acts.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Specifies the earlier stop and how it changes the later candidates' order.
 * @evidence contracts/development/testing.md#behavioral-verification Reads both orders through the public performance schedule and checks the displayed contact.
 * @evidence contracts/development/testing.md#independent-expectations Solves the two linear separation equations with the reaction lag and verifies that the stale prediction reverses the order.
 */
export async function test_motions_perform_chronological_proximity(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const first = proximityDisplayFixture.travel("first", 2, 1);
  const partner = proximityDisplayFixture.travel("partner", 2, -1);
  const independent = proximityDisplayFixture.travel("independent", 2, 1);
  const performers = [
    proximityDisplayFixture.performer(body, "first", 0),
    proximityDisplayFixture.performer(body, "partner", 1),
    proximityDisplayFixture.performer(body, "independent", 2),
  ];
  const seed: string = "chronological-proximity";
  const before = new AutoMovieMotionHumanPerformance({
    composition: first.node,
    performers,
    seed,
  });
  const origin: IAutoMovieVector3 = proximityDisplayFixture.seat(before, "first")(
    0,
  );
  const distance: number = 1 / 16;
  const start: number = 5 / 8;
  const reaction: number = 1 / 4;
  const stop: number = 1 / 4;
  const next: number = start + 1 / 2 - distance;
  const stale: number = start + (1 - (start - reaction) - distance) / 2;
  const refreshed: number = start + 1 - stop - distance;
  TestValidator.predicate(
    "the stale and committed paths reverse candidate order",
    stale < next && next < refreshed,
  );

  const left = first.until({
    type: "proximity",
    proximity: {
      effector: "seat",
      target: {
        kind: "point",
        frame: "world",
        at: { ...origin, x: origin.x + stop + distance },
      },
      distance,
    },
  });
  const nearPartner = partner.until({
    type: "proximity",
    proximity: {
      effector: "seat",
      target: { kind: "person", subject: "first", region: "seat" },
      distance,
    },
  });
  const nearIndependent = independent.until({
    type: "proximity",
    proximity: {
      effector: "seat",
      target: {
        kind: "point",
        frame: "world",
        at: { ...origin, x: origin.x + 2 + 1 / 2 },
      },
      distance,
    },
  });
  for (const order of [
    [nearPartner, nearIndependent],
    [nearIndependent, nearPartner],
  ]) {
    const performance = new AutoMovieMotionHumanPerformance({
      composition: AutoMovieEngineComposition.sequence(
        left,
        AutoMovieEngineComposition.parallel(
          ...order.map((act) => AutoMovieEngineComposition.at("first", act, start)),
        ),
      ),
      performers,
      seed,
    });
    for (const [subject, expected] of [
      ["first", stop],
      ["independent", next],
      ["partner", refreshed],
    ] as const) {
      const entry = performance.schedule.entries.find(
        (e) => e.subject === subject,
      )!;
      TestValidator.predicate(
        `${subject} cuts on the displayed timeline`,
        entry.cut !== undefined && nclose(entry.end, expected, 1e-10),
      );
    }
    TestValidator.predicate(
      "the partner approaches the earlier performer's held material site",
      nclose(
        AutoMovieEngineVector3.distance(
          proximityDisplayFixture.seat(performance, "first")(
            refreshed - reaction,
          ),
          proximityDisplayFixture.seat(performance, "partner")(refreshed),
        ),
        distance,
        1e-8,
      ),
    );
  }
}

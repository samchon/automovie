import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HumanPerformanceCustody } from "../../../../../packages/motions/src/perform/internal/HumanPerformanceCustody";

/**
 * The cells of prepared grip spans select the same carriers as the linear scan
 * at every second, with and without the socket rule.
 *
 * Scenarios:
 *
 * 1. A worn span from the film's start, a socket closing exactly when a hand
 *    releases, the same performer's other hand steadying, a handover and two
 *    releases ending together are read at every span time, between them and
 *    outside them, in shuffled order and twice.
 * 2. Each read gives a fresh record.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the equivalence and the scenario lists the precedence rules the spans exercise.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the custody owner on typed in-memory spans, prepared and unprepared.
 * @evidence contracts/development/testing.md#independent-expectations An unprepared copy of the same spans is the reference; carriers are compared by identity.
 */
export function test_motions_perform_custody_cells(): void {
  type IGrip = IAutoMovieMotionHumanPerformanceState.IGrip;
  const grips: IGrip[] = [
    { subject: "ann", side: "right", bone: "spine", from: -Infinity, to: 1 },
    { subject: "ann", side: "right", from: 1, to: 3 },
    { subject: "ann", side: "left", from: 1.5, to: 2.5 },
    {
      subject: "bob",
      side: "right",
      mount: {} as NonNullable<IGrip["mount"]>,
      from: 3,
      to: 4,
    },
    { subject: "bob", side: "left", from: 3.5, to: 5 },
    { subject: "cy", side: "right", from: 4, to: 5 },
  ];
  const reference: IGrip[] = [...grips];
  HumanPerformanceCustody.prepare(grips);
  const seconds: number[] = [
    4.5, -1, 1, 0.5, 1.5, 1.25, 2, 2.5, 2.75, 3, 3.25, 3.5, 4, 5, 6, 3, 1, -1,
  ];
  for (const takeSocket of [false, true])
    for (const at of seconds) {
      const indexed: HumanPerformanceCustody.ICustody = HumanPerformanceCustody(
        grips,
        at,
        takeSocket,
      );
      const linear: HumanPerformanceCustody.ICustody = HumanPerformanceCustody(
        reference,
        at,
        takeSocket,
      );
      TestValidator.predicate(
        `the cell at ${at} s with socket ${takeSocket}`,
        indexed.active === linear.active &&
          indexed.steady === linear.steady &&
          indexed.released === linear.released &&
          Object.is(indexed.since, linear.since),
      );
    }
  TestValidator.predicate(
    "each read is a fresh record",
    HumanPerformanceCustody(grips, 2, false) !==
      HumanPerformanceCustody(grips, 2, false),
  );
}

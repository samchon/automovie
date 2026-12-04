import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanCustody } from "../../../../../packages/motions/src/internal/prop-custody/IHumanCustody";
import {
  prepareSelectHumanCustody,
} from "../../../../../packages/motions/src/internal/prop-custody/prepareSelectHumanCustody";

/**
 * A prepared prop custody reader selects carriers at grip boundaries and
 * between them in shuffled and repeated reads.
 *
 * Scenarios:
 *
 * 1. A worn span from the film's start, a socket closing exactly when a hand
 *    releases, the same performer's other hand steadying, a handover and two
 *    releases ending together are read before, at and after their boundaries,
 *    with both socket settings.
 * 2. Each read gives a fresh record.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The spans exercise worn, held, steadying and mounted custody at closures and releases. The reader returns a fresh record on repeat reads.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares one custody reader on typed spans and checks its returned identities, indices and prior closure at shuffled times.
 * @evidence contracts/development/testing.md#independent-expectations At 3 s the ending hand still holds unless the socket is admitted, and the socket's closure does not advance the earlier closure time. After the tied releases at 5 s the later span supplies the rest.
 */
export function test_motions_perform_custody_cells(): void {
  type IGrip = IAutoMovieMotionHumanPerformanceState.IGrip;
  const grips: IGrip[] = [
    { subject: "ann", side: "right", bone: "spine", start: -Infinity, end: 1 },
    { subject: "ann", side: "right", start: 1, end: 3 },
    { subject: "ann", side: "left", start: 1.5, end: 2.5 },
    {
      subject: "bob",
      side: "right",
      mount: { prop: "rack", point: "peg" },
      start: 3,
      end: 4,
    },
    { subject: "bob", side: "left", start: 3.5, end: 5 },
    { subject: "cy", side: "right", start: 4, end: 5 },
  ];
  const select = prepareSelectHumanCustody(grips);
  // Carrier indices, with -1 denoting an absent carrier.
  const readings: readonly [
    time: number,
    active: number,
    steady: number,
    released: number,
    since: number,
    socketActive?: number,
  ][] = [
    [4.5, 5, -1, 3, 4],
    [-1, 0, -1, -1, -Infinity],
    [1, 0, -1, -1, -Infinity],
    [0.5, 0, -1, -1, -Infinity],
    [1.5, 1, -1, 0, 1],
    [1.25, 1, -1, 0, 1],
    [2, 1, 2, 0, 1.5],
    [2.5, 1, 2, 0, 1.5],
    [2.75, 1, -1, 2, 1.5],
    [3, 1, -1, 2, 1.5, 3],
    [3.25, 3, -1, 1, 3],
    [3.5, 3, -1, 1, 3],
    [4, 4, -1, 1, 3.5],
    [5, 5, -1, 3, 4],
    [6, -1, -1, 5, 4],
    [3, 1, -1, 2, 1.5, 3],
    [1, 0, -1, -1, -Infinity],
    [-1, 0, -1, -1, -Infinity],
  ];
  for (const takeSocket of [false, true])
    for (const [time, active, steady, released, since, socketActive] of readings) {
      const custody: IHumanCustody = select(time, takeSocket);
      const carrier: number = takeSocket ? (socketActive ?? active) : active;
      TestValidator.predicate(
        `custody at ${time} s with socket ${takeSocket}`,
        custody.active === grips[carrier] &&
          custody.steady === grips[steady] &&
          custody.released === grips[released] &&
          Object.is(custody.since, since),
      );
      TestValidator.equals(
        `carrier indices at ${time} s with socket ${takeSocket}`,
        custody.places,
        { active: carrier, steady, released },
      );
    }
  TestValidator.predicate(
    "each read is a fresh record",
    select(2, false) !== select(2, false),
  );
}

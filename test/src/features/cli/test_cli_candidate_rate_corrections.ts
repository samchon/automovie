import { TestValidator } from "@nestia/e2e";
import {
  AutoMovieCliCandidate,
  type IAutoMovieCliCandidateRate,
  type IAutoMovieCliCandidateRecord,
} from "automovie";

/**
 * Pin the correction rate and its visible sample over synthetic records.
 *
 * Scenarios:
 *
 * 1. Six independent motion hints: two accepted, one corrected, one revised, one
 *    pending and one without a candidate. Only the four decided candidates form
 *    the denominator, so the rate is 1/4. Requests, elapsed seconds, cost per
 *    unit and unpriced candidates are counted over the whole group.
 * 2. An assisted motion hint and an independent direct film form their own groups.
 *    The assisted one never changes the independent rate, and a group with only
 *    a pending candidate has no rate.
 * 3. Groups follow production kind, then commission, whatever the input order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Checks ordering, counts, elapsed seconds, costs and the decided-candidate denominator for a typed sample.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the sample reducer with small in-memory records covering both grouping axes and the five outcome buckets.
 * @evidence contracts/development/testing.md#independent-expectations The fixed sample has one correction in four decided hints, a pending-only film and a separate assisted correction. Literal minute and hour offsets and named costs determine the totals.
 */
export function test_cli_candidate_rate_corrections(): void {
  const sample: IAutoMovieCliCandidateRecord[] = [
    record("assisted-hint", "assisted", "motion-hint", 3600, null, [
      "correction",
    ]),
    record("pending-film", "independent", "direct-film", 3600, null, [], false),
    record("accepted", "independent", "motion-hint", 3600, {
      amount: 10,
      unit: "USD",
    }),
    record(
      "corrected",
      "independent",
      "motion-hint",
      7200,
      { amount: 5, unit: "USD" },
      ["correction", "correction", "revision"],
    ),
    record("revised", "independent", "motion-hint", 1800, null, ["revision"]),
    record(
      "pending",
      "independent",
      "motion-hint",
      3600,
      null,
      ["correction"],
      false,
    ),
    record("absent", "independent", "motion-hint", null, null),
    record("accepted-tokens", "independent", "motion-hint", 3600, {
      amount: 2000,
      unit: "tokens",
    }),
  ];
  const rates: IAutoMovieCliCandidateRate[] =
    AutoMovieCliCandidate.rate(sample);
  TestValidator.equals(
    "group order",
    rates.map((rate: IAutoMovieCliCandidateRate): string =>
      [rate.production, rate.commission].join(" "),
    ),
    [
      "independent motion-hint",
      "independent direct-film",
      "assisted motion-hint",
    ],
  );

  const [hints, films, assisted]: IAutoMovieCliCandidateRate[] = rates;
  TestValidator.equals("hint records", hints.records, 6);
  TestValidator.equals("hint outcomes", hints.outcomes, {
    "no-candidate": 1,
    pending: 1,
    corrected: 1,
    revised: 1,
    accepted: 2,
  });
  TestValidator.equals("hint requests", hints.requests, {
    correction: 3,
    revision: 2,
  });
  TestValidator.predicate(
    "one corrected among four decided",
    hints.correctionRate !== null &&
      Math.abs(hints.correctionRate - 0.25) <= 1e-12,
  );
  TestValidator.equals(
    "elapsed seconds over presented candidates",
    hints.elapsedSeconds,
    3600 + 7200 + 1800 + 3600 + 3600,
  );
  TestValidator.equals("cost per unit", hints.cost, { USD: 15, tokens: 2000 });
  TestValidator.equals("unpriced candidates", hints.unpricedCandidates, 2);

  TestValidator.equals("pending film has no rate", films.correctionRate, null);
  TestValidator.equals("pending film outcome", films.outcomes.pending, 1);
  TestValidator.predicate(
    "assisted group keeps its own rate",
    assisted.records === 1 &&
      assisted.correctionRate !== null &&
      Math.abs(assisted.correctionRate - 1) <= 1e-12,
  );
}

/*
 * One synthetic record opened at midnight. A null delay leaves it without a
 * candidate; otherwise the candidate is presented after the delay and the
 * review ends a day after intake unless it is pending.
 */
function record(
  output: string,
  production: IAutoMovieCliCandidateRecord.Production,
  commission: IAutoMovieCliCandidateRecord.Commission,
  delaySeconds: number | null,
  cost: IAutoMovieCliCandidateRecord.ICost | null,
  requests: readonly IAutoMovieCliCandidateRecord.RequestType[] = [],
  reviewed: boolean = true,
): IAutoMovieCliCandidateRecord {
  const openedAt: string = "2026-04-01T00:00:00.000Z";
  if (delaySeconds === null)
    return {
      output,
      commission,
      production,
      openedAt,
      candidate: null,
      requests: [],
      reviewedAt: null,
    };
  const presentedAt: string = new Date(
    Date.parse(openedAt) + delaySeconds * 1000,
  ).toISOString();
  return {
    output,
    commission,
    production,
    openedAt,
    candidate: {
      subject: output,
      file: `media/automovie/${output}/videos/film.mp4`,
      sha256: "f".repeat(64),
      revision: null,
      presentedAt,
      observed: { mode: "playback", scope: "whole cut at 1x" },
      decision: "Approved for the user",
      unresolved: [],
      cost,
    },
    requests: requests.map(
      (
        type: IAutoMovieCliCandidateRecord.RequestType,
      ): IAutoMovieCliCandidateRecord.IRequest => ({
        type,
        note: `${type} of ${output}`,
        at: presentedAt,
        mark: null,
      }),
    ),
    reviewedAt: reviewed ? "2026-04-02T00:00:00.000Z" : null,
  };
}

import { TestValidator } from "@nestia/e2e";
import {
  AutoMovieCliCandidate,
  type IAutoMovieCliCandidateChange,
  type IAutoMovieCliCandidateRecord,
} from "automovie";

/**
 * Pin the order of a first-candidate record and the outcome it derives.
 *
 * Scenarios:
 *
 * 1. Intake, one presentation, a correction, a revision and the end of the review
 *    keep the requests in order and derive `corrected`, while each intermediate
 *    record stays unchanged.
 * 2. Before a presentation the outcome is `no-candidate` and during the review it
 *    is `pending`. A review that ends with only revisions is `revised` and one
 *    without requests is `accepted`.
 * 3. A second intake, a second first candidate, a request before the presentation
 *    or after the review, and a step earlier than the one it follows all
 *    throw.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Checks record lifecycle, derived outcome and refusals for repeated or out-of-order steps.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the pure updater and classifier on one fixed presentation and explicit UTC steps, with no command host or file reads.
 * @evidence contracts/development/testing.md#independent-expectations The authored request order, first-presentation rule and UTC instants determine accepted transitions and refusals. The expected outcome constants follow candidate presence, closure and request class.
 */
export function test_cli_candidate_update_record(): void {
  const output: string = "harbor--s01";
  const opened: IAutoMovieCliCandidateRecord = AutoMovieCliCandidate.update(
    output,
    null,
    {
      type: "open",
      commission: "motion-hint",
      production: "independent",
      at: "2026-03-01T09:00:00Z",
    },
  );
  TestValidator.equals(
    "no candidate before presentation",
    AutoMovieCliCandidate.outcome(opened),
    "no-candidate",
  );
  const presented: IAutoMovieCliCandidateRecord = AutoMovieCliCandidate.update(
    output,
    opened,
    present("2026-03-01T12:00:00Z"),
  );
  TestValidator.equals(
    "pending during review",
    AutoMovieCliCandidate.outcome(presented),
    "pending",
  );
  const corrected: IAutoMovieCliCandidateRecord = [
    request("revision", "2026-03-01T13:00:00Z"),
    request("correction", "2026-03-01T13:30:00Z"),
  ].reduce(
    (
      record: IAutoMovieCliCandidateRecord,
      change: IAutoMovieCliCandidateChange,
    ): IAutoMovieCliCandidateRecord =>
      AutoMovieCliCandidate.update(output, record, change),
    presented,
  );
  const closed: IAutoMovieCliCandidateRecord = AutoMovieCliCandidate.update(
    output,
    corrected,
    {
      type: "complete",
      at: "2026-03-02T09:00:00Z",
    },
  );
  TestValidator.equals(
    "requests keep their order",
    closed.requests.map(
      (entry: IAutoMovieCliCandidateRecord.IRequest): string => entry.type,
    ),
    ["revision", "correction"],
  );
  TestValidator.equals(
    "corrected",
    AutoMovieCliCandidate.outcome(closed),
    "corrected",
  );
  TestValidator.equals("open record unchanged", opened.candidate, null);
  TestValidator.equals("presented review pending", presented.reviewedAt, null);

  const revised: IAutoMovieCliCandidateRecord = AutoMovieCliCandidate.update(
    output,
    AutoMovieCliCandidate.update(
      output,
      presented,
      request("revision", "2026-03-01T13:00:00Z"),
    ),
    { type: "complete", at: "2026-03-01T14:00:00Z" },
  );
  TestValidator.equals(
    "revised",
    AutoMovieCliCandidate.outcome(revised),
    "revised",
  );
  const accepted: IAutoMovieCliCandidateRecord = AutoMovieCliCandidate.update(
    output,
    presented,
    {
      type: "complete",
      at: "2026-03-01T14:00:00Z",
    },
  );
  TestValidator.equals(
    "accepted",
    AutoMovieCliCandidate.outcome(accepted),
    "accepted",
  );

  TestValidator.error(
    "second intake",
    (): IAutoMovieCliCandidateRecord =>
      AutoMovieCliCandidate.update(output, opened, {
        type: "open",
        commission: "motion-hint",
        production: "independent",
        at: "2026-03-01T09:00:00Z",
      }),
  );
  TestValidator.error(
    "second first candidate",
    (): IAutoMovieCliCandidateRecord =>
      AutoMovieCliCandidate.update(
        output,
        presented,
        present("2026-03-01T15:00:00Z"),
      ),
  );
  TestValidator.error(
    "request before presentation",
    (): IAutoMovieCliCandidateRecord =>
      AutoMovieCliCandidate.update(
        output,
        opened,
        request("correction", "2026-03-01T10:00:00Z"),
      ),
  );
  TestValidator.error(
    "request after review",
    (): IAutoMovieCliCandidateRecord =>
      AutoMovieCliCandidate.update(
        output,
        closed,
        request("correction", "2026-03-03T09:00:00Z"),
      ),
  );
  TestValidator.error(
    "presentation before intake",
    (): IAutoMovieCliCandidateRecord =>
      AutoMovieCliCandidate.update(
        output,
        opened,
        present("2026-03-01T08:00:00Z"),
      ),
  );
  TestValidator.error(
    "review end before last request",
    (): IAutoMovieCliCandidateRecord =>
      AutoMovieCliCandidate.update(output, corrected, {
        type: "complete",
        at: "2026-03-01T13:15:00Z",
      }),
  );
}

/* Present one fixed candidate at the given instant. */
function present(at: string): IAutoMovieCliCandidateChange.IPresent {
  return {
    type: "present",
    candidate: {
      subject: "harbor--s01",
      file: "media/automovie/harbor--s01/videos/film.mp4",
      sha256: "0".repeat(64),
      revision: "0123456789abcdef0123456789abcdef01234567",
      presentedAt: at,
      observed: { mode: "playback", scope: "frames 0-240 at 1x" },
      decision: "Approved for the user",
      unresolved: [],
      cost: null,
    },
  };
}

/* One user request of the given class at the given instant. */
function request(
  type: IAutoMovieCliCandidateRecord.RequestType,
  at: string,
): IAutoMovieCliCandidateChange.IRequest {
  return {
    type: "request",
    request: { type, note: `${type} at ${at}`, at, mark: null },
  };
}

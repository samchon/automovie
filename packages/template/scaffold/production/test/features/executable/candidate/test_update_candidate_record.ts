import { TestValidator } from "@nestia/e2e";

import type { ICandidateChange } from "../../../../src/executable/candidate/ICandidateChange";
import type { ICandidateRecord } from "../../../../src/executable/candidate/ICandidateRecord";
import { classifyCandidateOutcome } from "../../../../src/executable/candidate/classifyCandidateOutcome";
import { updateCandidateRecord } from "../../../../src/executable/candidate/updateCandidateRecord";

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
 */
export function test_update_candidate_record(): void {
  const output: string = "harbor--s01";
  const opened: ICandidateRecord = updateCandidateRecord(output, null, {
    type: "open",
    commission: "motion-hint",
    production: "independent",
    at: "2026-03-01T09:00:00Z",
  });
  TestValidator.equals(
    "no candidate before presentation",
    classifyCandidateOutcome(opened),
    "no-candidate",
  );
  const presented: ICandidateRecord = updateCandidateRecord(
    output,
    opened,
    present("2026-03-01T12:00:00Z"),
  );
  TestValidator.equals(
    "pending during review",
    classifyCandidateOutcome(presented),
    "pending",
  );
  const corrected: ICandidateRecord = [
    request("revision", "2026-03-01T13:00:00Z"),
    request("correction", "2026-03-01T13:30:00Z"),
  ].reduce(
    (record: ICandidateRecord, change: ICandidateChange): ICandidateRecord =>
      updateCandidateRecord(output, record, change),
    presented,
  );
  const closed: ICandidateRecord = updateCandidateRecord(output, corrected, {
    type: "complete",
    at: "2026-03-02T09:00:00Z",
  });
  TestValidator.equals(
    "requests keep their order",
    closed.requests.map(
      (entry: ICandidateRecord.IRequest): string => entry.type,
    ),
    ["revision", "correction"],
  );
  TestValidator.equals(
    "corrected",
    classifyCandidateOutcome(closed),
    "corrected",
  );
  TestValidator.equals("open record unchanged", opened.candidate, null);
  TestValidator.equals("presented review pending", presented.reviewedAt, null);

  const revised: ICandidateRecord = updateCandidateRecord(
    output,
    updateCandidateRecord(
      output,
      presented,
      request("revision", "2026-03-01T13:00:00Z"),
    ),
    { type: "complete", at: "2026-03-01T14:00:00Z" },
  );
  TestValidator.equals("revised", classifyCandidateOutcome(revised), "revised");
  const accepted: ICandidateRecord = updateCandidateRecord(output, presented, {
    type: "complete",
    at: "2026-03-01T14:00:00Z",
  });
  TestValidator.equals(
    "accepted",
    classifyCandidateOutcome(accepted),
    "accepted",
  );

  TestValidator.error(
    "second intake",
    (): ICandidateRecord =>
      updateCandidateRecord(output, opened, {
        type: "open",
        commission: "motion-hint",
        production: "independent",
        at: "2026-03-01T09:00:00Z",
      }),
  );
  TestValidator.error(
    "second first candidate",
    (): ICandidateRecord =>
      updateCandidateRecord(output, presented, present("2026-03-01T15:00:00Z")),
  );
  TestValidator.error(
    "request before presentation",
    (): ICandidateRecord =>
      updateCandidateRecord(
        output,
        opened,
        request("correction", "2026-03-01T10:00:00Z"),
      ),
  );
  TestValidator.error(
    "request after review",
    (): ICandidateRecord =>
      updateCandidateRecord(
        output,
        closed,
        request("correction", "2026-03-03T09:00:00Z"),
      ),
  );
  TestValidator.error(
    "presentation before intake",
    (): ICandidateRecord =>
      updateCandidateRecord(output, opened, present("2026-03-01T08:00:00Z")),
  );
  TestValidator.error(
    "review end before last request",
    (): ICandidateRecord =>
      updateCandidateRecord(output, corrected, {
        type: "complete",
        at: "2026-03-01T13:15:00Z",
      }),
  );
}

/* Present one fixed candidate at the given instant. */
function present(at: string): ICandidateChange.IPresent {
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
  type: ICandidateRecord.RequestType,
  at: string,
): ICandidateChange.IRequest {
  return {
    type: "request",
    request: { type, note: `${type} at ${at}`, at, mark: null },
  };
}

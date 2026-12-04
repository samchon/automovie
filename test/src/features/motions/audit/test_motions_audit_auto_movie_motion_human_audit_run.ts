import type {
  IAutoMovieMotionHumanAudit,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { HUMAN_MOTION_AUDIT_CHECKS } from "../../../../../packages/motions/src/internal/human-motion-verdict/HUMAN_MOTION_AUDIT_CHECKS";
import { runHumanMotionAudit } from "../../../../../packages/motions/src/internal/human-motion-verdict/runHumanMotionAudit";
import { HUMAN_MOTION_AUDIT_LIMITS } from "../../../../../packages/motions/src/internal/human-motion-verdict/HUMAN_MOTION_AUDIT_LIMITS";
import { auditStanceMotion } from "../../internal/auditStanceMotion";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/**
 * `runHumanMotionAudit` returns the generic checks and their findings
 * for one person. A `null` limit leaves the corresponding check unread.
 *
 * Scenarios, the average man's quiet stance for 1 s, both feet planted, read at
 * 4 Hz:
 *
 * 1. Held still, it is clean: every check read, no finding.
 * 2. Sliding 0.1 m along +X over the second, it slips 0.1 m, past the 5 mm limit:
 *    one `slip` finding with that limit, the rest clean.
 * 3. With the slip's limit `null`, the slip is not read and nothing is found.
 *
 * The body is built whole (`humanFixtureBody`): the checks read its colliders,
 * soles, tangle model and mass model on the displayed bones.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names clean measurements, the one sliding-plant finding and disabling that check with a null limit.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the generic audit on stored-body stances with no motion and a fixed horizontal slide, then checks the combined measures and findings.
 * @evidence contracts/development/testing.md#independent-expectations At 0.1 m/s for one second a planted foot moves 0.1 m, above the slip bound and with unchanged displayed rotation and height. The expected finding is a single slip and a null slip limit removes its measurement.
 */
export async function test_motions_audit_auto_movie_motion_human_audit_run(): Promise<void> {
  // Runs every generic check: every collider, the tangle model, the soles and the mass model, a whole-body read.
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const still: IAutoMovieMotionHumanAudit.IReport =
    runHumanMotionAudit(
      auditStanceMotion(body, { contacts: auditStanceMotion.plants() }),
      "a",
      body,
      { rate: 4 },
    );
  TestValidator.predicate(
    "still",
    still.findings.length === 0 &&
      HUMAN_MOTION_AUDIT_CHECKS.every(
        (check: IAutoMovieMotionHumanAudit.Check): boolean =>
          still.measures[check] !== undefined,
      ),
  );
  const sliding: IAutoMovieMotionHumanAuditMotion = auditStanceMotion(body, {
    contacts: auditStanceMotion.plants(),
    shift: (t: number) => ({ x: SLIDE * t, y: 0, z: 0 }),
  });
  const slid: IAutoMovieMotionHumanAudit.IReport =
    runHumanMotionAudit(sliding, "a", body, { rate: 4 });
  TestValidator.predicate(
    "sliding",
    slid.findings.length === 1 &&
      slid.findings[0]!.check === "slip" &&
      slid.findings[0]!.limit === HUMAN_MOTION_AUDIT_LIMITS.slip &&
      nclose(slid.findings[0]!.value, SLIDE, ROUNDING),
  );
  const unread: IAutoMovieMotionHumanAudit.IReport =
    runHumanMotionAudit(sliding, "a", body, {
      rate: 4,
      limits: { slip: null },
    });
  TestValidator.predicate(
    "unread",
    unread.findings.length === 0 && unread.measures.slip === undefined,
  );
}

/** Rounding of a few sums, metres. */
const ROUNDING: number = 1e-9;

/** How far the planted body slides over the take, metres. */
const SLIDE: number = 0.1;

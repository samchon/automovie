import type {
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { auditStanceMotion } from "../../internal/auditStanceMotion";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { prepareAcross as autoMovieMotionHumanAuditTanglePrepareAcross } from "../../../../../packages/motions/src/internal/collider-audit/auto-movie-motion-human-audit-tangle/prepareAcross";

/**
 * `AutoMovieMotionHumanAuditTangle.across` lists every segment of one body that
 * passes into a segment of another in one pose, at its full depth, since two
 * bodies share no joint and no rest pose.
 *
 * Scenarios, two average men in the quiet stance:
 *
 * 1. Two metres apart, nothing passes.
 * 2. In one place, the trunks pass into each other: the hips are among the parts
 *    read, every depth positive, each pair read at second 0.
 *
 * The bodies are built whole (`humanFixtureBody`): the reading places the
 * tangle model's probes and colliders on the displayed bones.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the separated and coincident poses and the returned hip involvement, depths and time.
 * @evidence contracts/development/testing.md#behavioral-verification Calls AuditTangle.across on displayed bones of two stored bodies, first separated by 2 m and then at common coordinates.
 * @evidence contracts/development/testing.md#independent-expectations The 2 m separation clears the stance widths. Coincident hip geometry has positive depth, and the single-pose call assigns every returned pair second 0.
 */
export async function test_motions_audit_auto_movie_motion_human_audit_tangle_across(): Promise<void> {
  // Reads every segment's colliders and tangle probes (`body.tangle`), a whole-body read.
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const still = auditStanceMotion(body).bones("a")(0);
  const away = auditStanceMotion(body, {
    shift: () => ({ x: 2, y: 0, z: 0 }),
  }).bones("b")(0);
  const across = autoMovieMotionHumanAuditTanglePrepareAcross(body, body);
  TestValidator.equals("apart", across(still, away), []);
  const met: IAutoMovieMotionHumanAuditTangle.IPair[] = across(still, still);
  TestValidator.predicate(
    "in one place",
    met.some(
      (pair: IAutoMovieMotionHumanAuditTangle.IPair): boolean =>
        pair.a === "hips",
    ) &&
      met.every(
        (pair: IAutoMovieMotionHumanAuditTangle.IPair): boolean =>
          pair.depth > 0 && pair.time === 0,
      ),
  );
}

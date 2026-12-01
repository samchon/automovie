import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { AutoMovieMotionHumanAuditTangle } from "../../../../../packages/motions/src/audit/internal/AutoMovieMotionHumanAuditTangle";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";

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
  const still: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    resolveHumanPosture(body, standPosture(body, { x: 0, y: 0, z: 0 }, 0)).pose,
  );
  const away: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
    [...still].map(
      ([name, bone]: [AutoMovieHumanoidBone, IAutoMovieResolvedBone]): [
        AutoMovieHumanoidBone,
        IAutoMovieResolvedBone,
      ] => [
        name,
        {
          ...bone,
          worldPosition: AutoMovieEngineVector3.add(bone.worldPosition, {
            x: 2,
            y: 0,
            z: 0,
          }),
        },
      ],
    ),
  );
  TestValidator.equals(
    "apart",
    AutoMovieMotionHumanAuditTangle.across(body, still, body, away),
    [],
  );
  const met: IAutoMovieMotionHumanAuditTangle.IPair[] =
    AutoMovieMotionHumanAuditTangle.across(body, still, body, still);
  TestValidator.predicate(
    "in one place",
    met.some(
      (pair: IAutoMovieMotionHumanAuditTangle.IPair): boolean =>
        pair.a === "hips",
    ) &&
      met.every(
        (pair: IAutoMovieMotionHumanAuditTangle.IPair): boolean =>
          pair.depth > 0 && pair.seconds === 0,
      ),
  );
}

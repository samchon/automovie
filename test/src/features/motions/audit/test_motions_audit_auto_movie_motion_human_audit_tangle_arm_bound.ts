import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { prepareMotionHumanAuditDepths } from "../../../../../packages/motions/src/internal/collider-audit/prepareMotionHumanAuditDepths";
import {
  prepareStandPosture,
} from "../../../../../packages/motions/src/internal/locomotion/prepareStandPosture";
import { prepareHumanColliderPlacement } from "../../../../../packages/motions/src/internal/collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { readHumanArmObstacleBones } from "../../../../../packages/motions/src/internal/arm-clearance/obstacles/readHumanArmObstacleBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { prepareCentre as autoMovieMotionHumanAuditTangleModelPrepareCentre } from "../../../../../packages/motions/src/internal/body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareCentre";
import { prepareBeyond as autoMovieMotionHumanAuditTangleModelPrepareBeyond } from "../../../../../packages/motions/src/internal/body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareBeyond";

/**
 * The arm reading's broad phase only proves a pair clear
 * (`AutoMovieMotionHumanAuditTangle.arm`): where an arm part's bounding sphere
 * and a trunk or leg part's do not meet, no probe of either lies in the other
 * beyond its reference depth, so skipping their probes reads what reading them
 * would.
 *
 * Scenarios, an average man in the quiet stance, his right arm swept over a
 * grid of shoulder flexion, abduction and elbow flexion:
 *
 * 1. Every pair of a right-arm part and a trunk or leg part whose spheres do not
 *    meet reads no probe beyond its reference, in either direction.
 * 2. The grid holds both pairs the spheres prove clear and pairs they do not,
 *    so the check is not vacuous.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the swept arm poses, the sphere test and the probe reading it stands for.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the tangle model's own spheres and probe depths on displayed bones of a stored body.
 * @evidence contracts/development/testing.md#independent-expectations A probe outside a part's sphere cannot lie inside that part, so every skipped pair must read nothing beyond its reference.
 */
export async function test_motions_audit_auto_movie_motion_human_audit_tangle_arm_bound(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const m: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const obstacles = new Set<AutoMovieHumanoidBone>(readHumanArmObstacleBones());
  const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const place = prepareHumanColliderPlacement(body);
  const pose = preparePoseBones(body);
  const resolve = prepareResolveHumanPosture(body);
  const centres = m.parts.map(
    autoMovieMotionHumanAuditTangleModelPrepareCentre,
  );
  const depths = m.parts.map((part) =>
    prepareMotionHumanAuditDepths(part.shapes),
  );
  const beyond = m.parts.map((_, i) =>
    m.parts.map((__, j) =>
      m.related[i]![j]
        ? undefined
        : autoMovieMotionHumanAuditTangleModelPrepareBeyond(m, i, j),
    ),
  );
  let proven: number = 0;
  let read: number = 0;
  let worst: number = -Infinity;
  for (const flexion of FLEXIONS)
    for (const abduction of ABDUCTIONS)
      for (const elbow of ELBOWS) {
        const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] = place(
          pose(
            resolve({
              ...standing,
              joints: {
                ...standing.joints,
                rightUpperArm: [flexion, abduction, 0],
                rightLowerArm: [elbow, 0, 0],
              },
            }).pose,
          ),
        );
        for (let i: number = 0; i < placed.length; i++) {
          if (!m.arms.right[i]) continue;
          for (let j: number = 0; j < placed.length; j++) {
            if (m.related[i]![j]! || m.arms.right[j]) continue;
            if (!obstacles.has(placed[j]!.bone)) continue;
            const apart: number =
              AutoMovieEngineVector3.distance(
                centres[i]!(placed[i]!),
                centres[j]!(placed[j]!),
              ) -
              m.parts[i]!.radius -
              m.parts[j]!.radius;
            if (apart < 0) {
              ++read;
              continue;
            }
            ++proven;
            for (const [a, b] of [
              [i, j],
              [j, i],
            ] as const)
              for (const value of beyond[a]![b]!(
                placed[a]!,
                depths[b]!(placed[b]!),
              ))
                worst = Math.max(worst, value);
          }
        }
      }
  TestValidator.predicate(
    "no pair the spheres prove clear has a probe beyond its reference",
    worst <= 0,
  );
  TestValidator.predicate(
    "the grid has pairs the spheres prove clear and pairs they leave to the probes",
    proven > 0 && read > 0,
  );
}

/** Shoulder flexions swept, degrees. */
const FLEXIONS: readonly number[] = [-40, 0, 40, 80, 120, 160];

/** Shoulder abductions swept, degrees. */
const ABDUCTIONS: readonly number[] = [-20, 0, 30, 60, 90];

/** Elbow flexions swept, degrees. */
const ELBOWS: readonly number[] = [0, 45, 90, 135];

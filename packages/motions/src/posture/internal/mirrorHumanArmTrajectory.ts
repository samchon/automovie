import type { IAutoMovieHumanEffectorPointLimit } from "@automovie/interface";

import { HumanArmMirror } from "./HumanArmMirror";
import type { HumanArmTrajectory } from "./HumanArmTrajectory";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IHumanArmBase } from "../../internal/arm-trajectory/kinematics/IHumanArmBase";
import { prepareHumanContactFreedomMirrored } from "../../internal/contact-freedom/prepareHumanContactFreedomMirrored";

/*
 * A problem in the mirror image of its world: every arm on the other side,
 * its sites, rests and bases mirrored.
 * Parameter problem: The problem.
 * Returns: Its mirror image, each base and site mirrored once.
 */
export function mirrorHumanArmTrajectory(
  problem: HumanArmTrajectory.IProblem,
): HumanArmTrajectory.IProblem {
  const mirrorFreedom = prepareHumanContactFreedomMirrored(HumanArmMirror.flip);
  return {
    ...problem,
    bases: problem.bases.map(HumanArmMirror.mirrored),
    ...(problem.material === undefined
      ? {}
      : {
          material: {
            at: (t: number): IHumanArmBase =>
              HumanArmMirror.mirrored(problem.material!.at(t)),
            bones: problem.material.bones.map((bone: string | undefined) =>
              bone === undefined ? undefined : HumanArmMirror.opposite(bone),
            ),
          },
        }),
    arms: problem.arms.map(
      (arm: HumanArmTrajectory.IArm): HumanArmTrajectory.IArm => ({
        ...arm,
        side: arm.side === "left" ? "right" : "left",
        sites: arm.sites.map(
          (
            s: HumanArmTrajectoryModel.ISite | undefined,
          ): HumanArmTrajectoryModel.ISite | undefined =>
            s === undefined ? undefined : mirroredSite(s, mirrorFreedom),
        ),
        ...(arm.rests === undefined
          ? {}
          : {
              rests: arm.rests.map(
                (
                  r: HumanArmTrajectoryModel.IRest,
                ): HumanArmTrajectoryModel.IRest => ({
                  ...r,
                  on: HumanArmMirror.opposite(r.on),
                }),
              ),
            }),
      }),
    ),
  };
}

/*
 * A site's mirror image across the world's x = 0 plane.
 */
function mirroredSite(
  site: HumanArmTrajectoryModel.ISite,
  mirrorFreedom: ReturnType<typeof prepareHumanContactFreedomMirrored>,
): HumanArmTrajectoryModel.ISite {
  return {
    ...site,
    point: HumanArmMirror.flip(site.point),
    contact: HumanArmMirror.flip(site.contact),
    ...(site.limits === undefined
      ? {}
      : {
          limits: site.limits.map(
            (
              limit: IAutoMovieHumanEffectorPointLimit,
            ): IAutoMovieHumanEffectorPointLimit => ({
              ...limit,
              contact: HumanArmMirror.flip(limit.contact),
            }),
          ),
        }),
    ...(site.rotation === undefined
      ? {}
      : { rotation: HumanArmMirror.turn(site.rotation) }),
    // The freedom's directions are in the hand's frame, mirrored as the
    // contact is.
    ...(site.freedom === undefined
      ? {}
      : { freedom: mirrorFreedom(site.freedom) }),

    // A site riding another arm's segment, in that segment's own frame.
    ...(site.on === undefined
      ? {}
      : {
          on: {
            ...site.on,
            point: HumanArmMirror.flip(site.on.point),
            ...(site.on.normal === undefined
              ? {}
              : { normal: HumanArmMirror.flip(site.on.normal) }),
            ...(site.on.rotation === undefined
              ? {}
              : { rotation: HumanArmMirror.turn(site.on.rotation) }),
          },
        }),
  };
}

import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBodyMeasure,
  IAutoMovieMotionFrameTargetExtended,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { EntityStage } from "./EntityStage";
import type { HumanFrameAtResult } from "./HumanFrameAtResult";
import type { HumanPostureAt } from "./HumanPostureAt";
import type { IEntityBinding } from "./IEntityBinding";
import { prepareDerivedFrameTarget } from "./prepareDerivedFrameTarget";
import { prepareHumanFramePosture } from "./prepareHumanFramePosture";
import { prepareHumanPostureBones } from "./prepareHumanPostureBones";
import { prepareRefusedFrameTarget } from "./prepareRefusedFrameTarget";

/**
 * Find where a line leaves the sphere a limb reaches at a share of its length.
 *
 * The line meets the sphere twice. The nearer point ahead of its start is taken,
 * and the far one when the start lies inside the sphere, as three.js does.
 *
 * @see https://github.com/mrdoob/three.js/blob/r170/src/math/Ray.js
 *   `Ray.intersectSphere`
 */
export function prepareExtendedFrameTarget(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTargetExtended,
  of: EntityStage,
): EntityStage {
  const share: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "target.share",
    target.share,
    { kind: "range", minimum: 0, maximum: 1, unit: "", open: "minimum" },
  );
  if (!share.success) return prepareRefusedFrameTarget(context.subject, share);
  const measure: IAutoMovieBodyMeasure = context.body.measure;
  const radius: number = share.value *
    (target.limb === "arm"
      ? measure.upperArm + measure.forearm
      : measure.thigh + measure.shank);
  const joint: AutoMovieHumanoidBone = target.limb === "arm"
    ? `${target.side}UpperArm`
    : `${target.side}UpperLeg`;
  const bones: ReturnType<typeof prepareHumanPostureBones> =
    prepareHumanPostureBones(context.body, [joint]);
  return prepareDerivedFrameTarget([of], (binding: IEntityBinding) => {
    const posture: ReturnType<typeof prepareHumanFramePosture> =
      prepareHumanFramePosture(context, binding.before);
    return (
      [line]: readonly IAutoMovieRigidTransform[],
      film: number,
      input?: HumanPostureAt,
    ): ReturnType<HumanFrameAtResult> => {
      const along: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        line!.rotation,
        { x: 0, y: 0, z: 1 },
      );
      const root: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        bones(posture(film - context.offset, input))[
          AutoMovieCoreBoneIndex[joint]
        ]!.worldPosition,
        line!.position,
      );
      const nearest: number = AutoMovieCoreVector3.dot(root, along);
      const half: number = radius ** 2 -
        (AutoMovieCoreVector3.dot(root, root) - nearest ** 2);
      const distance: number =
        nearest - Math.sqrt(half) < 0
          ? nearest + Math.sqrt(half)
          : nearest - Math.sqrt(half);
      return half >= 0 && distance >= 0
        ? {
            success: true,
            value: {
              position: AutoMovieCoreVector3.addScaled(
                line!.position,
                along,
                distance,
              ),
              rotation: line!.rotation,
            },
          }
        : refuseHumanMotion({
            kind: "reach",
            axis: "target.share",
            value: target.share,
            performer: context.subject,
            reason: `the ${target.side} ${target.limb} meets no point of the line at this share of its length`,
            fix: "bring the line nearer the joint, or stretch the limb farther",
          }, film);
    };
  });
}

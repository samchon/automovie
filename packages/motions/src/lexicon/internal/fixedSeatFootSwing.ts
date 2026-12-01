import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../posture/internal/HUMAN_BONES_FEET";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";

/*
 * Prepare a tilt between neutral and the request with both original floor
 * contacts. The caller fixes the bearing before asking for the range. Angular
 * resolution is the rig's own; each trial solves only the two legs, and checks
 * the actual ankle and the sole point carried by the actual foot rotation. The
 * body fixes the feet's reader and the leg's length.
 */
export function prepareFixedSeatFootSwing(
  body: IAutoMovieMotionHumanBody,
): (at: PostureAtAngle, requested: number) => OptionalAngle {
  const read: IHumanPoseBones = preparePoseBones(body, HUMAN_BONES_FEET);
  const leg: number = body.measure.thigh + body.measure.shank;
  return (at: PostureAtAngle, requested: number): OptionalAngle => {
    const neutral: IAutoMovieMotionHumanPosture = at(0);
    for (const goal of [neutral.limbs.leftLeg, neutral.limbs.rightLeg]) {
      if (
        !goal?.planted ||
        goal.on !== undefined ||
        !goal.contact ||
        !goal.rotation
      )
        return undefined;
    }
    function supported(degrees: number): boolean {
      const posture: IAutoMovieMotionHumanPosture = at(degrees);
      const legs: IAutoMovieMotionHumanPosture = {
        ...posture,
        limbs: {
          leftLeg: posture.limbs.leftLeg,
          rightLeg: posture.limbs.rightLeg,
        },
      };
      const bones: IAutoMovieResolvedBones = read(
        resolveHumanPosture(body, legs).pose,
      );
      const feet: readonly IAutoMovieResolvedBone[] = [
        bones[AutoMovieEngineBoneIndex.leftFoot]!,
        bones[AutoMovieEngineBoneIndex.rightFoot]!,
      ];
      const goals: readonly IAutoMovieHumanLimbGoal[] = [
        legs.limbs.leftLeg!,
        legs.limbs.rightLeg!,
      ];
      for (let index: number = 0; index < feet.length; ++index) {
        const foot: IAutoMovieResolvedBone = feet[index]!;
        const goal: IAutoMovieHumanLimbGoal = goals[index]!;
        const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          foot.worldPosition,
          goal.point,
        );
        const sole: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          ankle,
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineQuaternion.rotateVector(
              foot.worldRotation,
              goal.contact!,
            ),
            AutoMovieEngineQuaternion.rotateVector(
              goal.rotation!,
              goal.contact!,
            ),
          ),
        );
        // A legal angle differing by the rig's own resolution can move an
        // ankle/sole by at most this arc. World coordinates alone cannot
        // bound the roundoff accumulated through bilateral FK.
        const precision: number =
          (leg + AutoMovieEngineVector3.length(goal.contact!)) *
          AutoMovieEngineRomTolerance *
          AutoMovieEngineQuaternion.DEG2RAD;
        if (
          AutoMovieEngineVector3.length(ankle) > precision ||
          AutoMovieEngineVector3.length(sole) > precision
        )
          return false;
      }
      return true;
    }
    if (!supported(0)) return undefined;
    if (supported(requested)) return requested;
    let near: number = 0;
    let far: number = requested;
    while (Math.abs(far - near) > AutoMovieEngineRomTolerance) {
      const trial: number = (near + far) / 2;
      if (supported(trial)) near = trial;
      else far = trial;
    }
    return near;
  };
}
type PostureAtAngle = (degrees: number) => IAutoMovieMotionHumanPosture;
type OptionalAngle = number | undefined;

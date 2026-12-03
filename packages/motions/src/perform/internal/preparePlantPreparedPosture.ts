import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareRefitHumanPosture } from "../../posture/internal/prepareRefitHumanPosture";
import type { IPreparedPostureClosed } from "./IPreparedPostureClosed";
import { prepareMixPreparedJoint } from "./prepareMixPreparedJoint";
import { nearPrepared } from "./nearPrepared";

/*
 * Clamp a posture into the body's range and place its planted limbs again at
 * the fit just shown, the last stage of an animation system's foot placement
 * (ozz-animation 744eb9d, samples/foot_ik/sample_foot_ik.cc), so neither the
 * clamp nor what was laid since moves a plant.
 *
 * Where nothing was laid since the goals were solved (`plain`), every joint
 * whose clamp gives its record back is kept, and limbs the clamp left as their
 * fit wrote them keep it.
 */
export function preparePlantPreparedPosture(
  body: IAutoMovieMotionHumanBody,
  refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(body, { ownedPairJoints: true }),
): (
  posture: IAutoMovieMotionHumanPosture,
  closed: readonly IPreparedPostureClosed[],
  plain: boolean,
) => IPlanted {
  const { id, bones }: IAutoMovieMotionHumanBody["skeleton"] = body.skeleton;
  const joints: IJoint[] = [];
  for (const { bone } of bones) {
    const channel: string = motionHumanChannel(bone);
    const limb: AutoMovieHumanLimb | undefined = HUMAN_POSTURE_LIMBS.find(
      (each: AutoMovieHumanLimb): boolean => each === channel,
    );
    joints[AutoMovieEngineBoneIndex[bone]] = {
      limb,
      settled: body.settled.includes(bone),
      write: prepareMixPreparedJoint(body, bone, limb !== undefined),
    };
  }
  function pose(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose {
    return {
      skeleton: id,
      root: AutoMovieEngineTransform.of(
        posture.root,
        humanPostureHeading(posture),
      ),
      joints: bones.map(
        ({ bone }: IAutoMovieBone): IAutoMovieJointPose => ({
          bone,
          flexion: posture.joints[bone]?.[0] ?? 0,
          abduction: posture.joints[bone]?.[1] ?? 0,
          twist: posture.joints[bone]?.[2] ?? 0,
        }),
      ),
    };
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    closed: readonly IPreparedPostureClosed[],
    plain: boolean,
  ): IPlanted => {
    const before: IAutoMoviePose = pose(posture);
    const clamped: IAutoMoviePose = plain
      ? {
          ...before,
          joints: before.joints.map(
            (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
              joints[AutoMovieEngineBoneIndex[joint.bone]]!.settled
                ? joint
                : body.projection.joints(joint),
          ),
        }
      : body.projection(before);
    const placed: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of clamped.joints)
      placed[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    const written: IAutoMovieMotionHumanPosture = { ...posture, joints: placed };
    let planted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"] = {};
    for (const { plants, seeds, near, bare, weight } of closed) {
      planted = { ...planted, ...seeds };
      if (
        HUMAN_POSTURE_LIMBS.every(
          (limb: AutoMovieHumanLimb): boolean => plants[limb] === undefined,
        ) ||
        (plain &&
          bare &&
          HUMAN_POSTURE_LIMBS.every(
            (limb: AutoMovieHumanLimb): boolean =>
              plants[limb] === undefined || seeds[limb] !== undefined,
          ) &&
          before.joints.every((was: IAutoMovieJointPose, i: number): boolean => {
            const now: IAutoMovieJointPose | undefined = clamped.joints[i];
            const limb: AutoMovieHumanLimb | undefined =
              joints[AutoMovieEngineBoneIndex[was.bone]]!.limb;
            return (
              limb === undefined ||
              plants[limb] === undefined ||
              (now?.bone === was.bone &&
                Object.is(now.flexion, was.flexion) &&
                Object.is(now.abduction, was.abduction) &&
                Object.is(now.twist, was.twist))
            );
          }))
      )
        continue;
      const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        refit(
          pose(written),
          plants,
          near ?? nearPrepared(seeds),
        );
      planted = { ...planted, ...fitted.seeds };
      fitted.pose.joints.forEach((joint: IAutoMovieJointPose): void => {
        const { limb, write }: IJoint =
          joints[AutoMovieEngineBoneIndex[joint.bone]]!;
        if (limb !== undefined && plants[limb] !== undefined)
          placed[joint.bone] = write(
            placed[joint.bone],
            [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
            weight,
          );
      });
    }
    return { posture: written, seeds: planted };
  };
}

/*
 * A posture planted.
 */
interface IPlanted {
  /* The posture. */
  posture: IAutoMovieMotionHumanPosture;

  /* The fits its planted limbs show. */
  seeds: IAutoMovieMotionHumanResolveHumanPosture.ISeeded["seeds"];
}

/*
 * One joint, by its place in the skeleton.
 */
interface IJoint {
  /* The limb it moves, if any. */
  limb: AutoMovieHumanLimb | undefined;

  /* Whether the clamp gives a record it issued back. */
  settled: boolean;

  /* Its writer. */
  write: ReturnType<typeof prepareMixPreparedJoint>;
}

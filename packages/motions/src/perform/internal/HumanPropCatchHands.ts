import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_TOUCH } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOUCH";
import { catchObjectSphereHands } from "../../throwing/internal/catchObjectSphereHands";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { humanCollidersDistance } from "../../posture/internal/humanCollidersDistance";

/*
 * Assign a spherical prop's receiving hands to its staged capture during their
 * fitted approach. The other surfaces still compete for first contact. The
 * completed capture must reach the same ball frame with each designated hand on
 * the ball's surface.
 */
export namespace HumanPropCatchHands {
  /*
   * The physically modeled gripping parts of one anchored capture.
   */
  export interface IApproach {
    /*
     * Catching performer.
     */
    subject: string;

    /*
     * Hand named by the captured grip.
     */
    side: AutoMovieHumanSide;

    /*
     * First film second of the fitted reception.
     */
    from: number;

    /*
     * Film second when the held state takes custody.
     */
    until: number;
  }

  /*
   * Select the owning capture's gripping parts at the exact superseding
   * instant.
   */
  export function forLaunch(
    launch: IAutoMovieMotionPropLaunch,
    grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
    capturedAt: number | undefined,
  ): readonly IApproach[] {
    if (capturedAt === undefined || launch.sphere === undefined) return [];
    return grips.flatMap((grip): IApproach[] => {
      return grip.from === capturedAt &&
        grip.caught === launch
        ? [{ subject: grip.subject, side: grip.side, from: capturedAt, until: capturedAt }]
        : [];
    });
  }

  /*
   * Remove reserved hands and fingers from the current fresh sweep reading.
   */
  export function omit(
    bones: IAutoMovieResolvedBones,
    approach: readonly IApproach[],
    seconds: number,
  ): IAutoMovieResolvedBones {
    return bones.map(
      (
        bone: IAutoMovieResolvedBone | undefined,
      ): IAutoMovieResolvedBone | undefined =>
        bone !== undefined &&
        approach.some(
          (grip: IApproach): boolean =>
            seconds >= grip.from &&
            seconds <= grip.until &&
            catchObjectSphereHands.part(bone.bone, grip.side),
        )
          ? undefined
          : bone,
    );
  }

  /*
   * Admit a reserved hold only if the actual fitted hand reaches the sphere.
   */
  export function closes(
    self: IAutoMovieMotionHumanPerformanceState,
    grip: IAutoMovieMotionHumanPerformanceState.IGrip,
    frame: IAutoMovieRigidTransform,
  ): boolean {
    const sphere: IAutoMovieMotionPropLaunch["sphere"] = grip.caught?.sphere;
    return (
      sphere === undefined ||
      touches(self, grip.subject, grip.side, grip.from, frame, sphere)
    );
  }

  /*
   * Compare the physical hand displayed at the film second to the sphere.
   */
  export function touches(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    side: AutoMovieHumanSide,
    seconds: number,
    frame: IAutoMovieRigidTransform,
    sphere: NonNullable<IAutoMovieMotionPropLaunch["sphere"]>,
  ): boolean {
    const body: ReturnType<
      typeof HumanPerformanceRead.person
    >["performer"]["body"] = HumanPerformanceRead.person(self, subject)
      .performer.body;
    const hand: AutoMovieHumanoidBone = `${side}Hand`;
    const fitted: IAutoMovieResolvedBone | undefined =
      HumanPerformanceRead.bones(self, subject, seconds, [hand])[
        AutoMovieEngineBoneIndex[hand]
      ];
    if (fitted === undefined || !humanColliderBones(body).includes(hand))
      return false;

    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
    );
    const only: (IAutoMovieResolvedBone | undefined)[] = [];
    only[AutoMovieEngineBoneIndex[hand]] = fitted;
    return (
      humanCollidersDistance(body, only, centre)
        .distance <=
      sphere.radius + HUMAN_ARM_TRAJECTORY_TOUCH / 1000
    );
  }
}

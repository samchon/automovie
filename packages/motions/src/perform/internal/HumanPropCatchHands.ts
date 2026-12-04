import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineBoneNames,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { catchSphereHandPart } from "../../internal/prop-interception/catchSphereHandPart";
import { catchSphereHandParts } from "../../internal/prop-interception/catchSphereHandParts";
import { prepareInspectCatchSphereHand } from "../../internal/prop-interception/prepareInspectCatchSphereHand";
import { HUMAN_ARM_TRAJECTORY_TOUCH } from "../../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_TOUCH";
import { prepareHumanCollidersDistance } from "../../internal/collider-distance/prepareHumanCollidersDistance";
import {
  prepareHumanPerformanceBones,
} from "../../internal/human-performance-reading/prepareHumanPerformanceBones";
import {
  readHumanPerformancePerson,
} from "../../internal/human-performance-reading/readHumanPerformancePerson";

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
    start: number;

    /*
     * Film second when the held state takes custody.
     */
    end: number;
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
    return grips.flatMap(
      (grip: IAutoMovieMotionHumanPerformanceState.IGrip): IApproach[] => {
        const start: number | undefined = grip.caught?.handContactStart;
        return grip.start === capturedAt &&
          grip.caught?.launch === launch &&
          start !== undefined
          ? [{ subject: grip.subject, side: grip.side, start, end: capturedAt }]
          : [];
      },
    );
  }

  /*
   * Remove reserved hands and fingers from the current fresh sweep reading.
   */
  export function prepareOmit(
    approach: readonly IApproach[],
  ): (t: number, bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBones {
    const hands: readonly IReserved[] = approach.map(
      ({ side, start, end }: IApproach): IReserved => ({
        start,
        end,
        parts: AutoMovieEngineBoneNames.map(
          (bone: AutoMovieHumanoidBone): boolean =>
            catchSphereHandPart(bone, side),
        ),
      }),
    );
    return (
      t: number,
      bones: IAutoMovieResolvedBones,
    ): IAutoMovieResolvedBones =>
      bones.map(
        (
          bone: IAutoMovieResolvedBone | undefined,
        ): IAutoMovieResolvedBone | undefined =>
          bone !== undefined &&
          hands.some(
            ({ start, end, parts }: IReserved): boolean =>
              start <= t &&
              t < end &&
              parts[AutoMovieEngineBoneIndex[bone.bone]]!,
          )
            ? undefined
            : bone,
      );
  }

  /*
   * Admit a reserved hold only if the actual fitted hand reaches the sphere.
   */
  export function prepareCloses(
    self: IAutoMovieMotionHumanPerformanceState,
    grip: IAutoMovieMotionHumanPerformanceState.IGrip,
  ): (frame: IAutoMovieRigidTransform) => boolean {
    const {
      caught,
      subject,
      side,
      start: time,
    }: IAutoMovieMotionHumanPerformanceState.IGrip = grip;
    const sphere: IAutoMovieMotionPropLaunch["sphere"] = caught?.launch.sphere;
    if (sphere === undefined || caught?.handContactStart === undefined)
      return (): boolean => true;
    if (caught.reception !== "palms") {
      const touch: ReturnType<typeof prepareTouches> = prepareTouches(
        self,
        subject,
        side,
        sphere,
      );
      return (frame: IAutoMovieRigidTransform): boolean => touch(time, frame);
    }
    const { body } = readHumanPerformancePerson(self, subject).performer;
    const bones: IAutoMovieResolvedBones = prepareHumanPerformanceBones(
      self,
      subject,
      catchSphereHandParts(body.colliders.bones, side),
    )(time);
    const inspect: ReturnType<typeof prepareInspectCatchSphereHand> =
      prepareInspectCatchSphereHand(body, side);
    return (frame: IAutoMovieRigidTransform): boolean =>
      inspect(
        AutoMovieEngineVector3.add(
          frame.position,
          AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
        ),
        sphere.radius,
        bones,
      ) !== undefined;
  }

  /*
   * Compare the physical hand displayed at the film second to the sphere.
   */
  export function prepareTouches(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    side: AutoMovieHumanSide,
    sphere: NonNullable<IAutoMovieMotionPropLaunch["sphere"]>,
  ): (t: number, frame: IAutoMovieRigidTransform) => boolean {
    const { body } = readHumanPerformancePerson(self, subject).performer;
    const hand: AutoMovieHumanoidBone = `${side}Hand`;
    const index: number = AutoMovieEngineBoneIndex[hand];
    const requested: readonly AutoMovieHumanoidBone[] = [hand];
    const collides: boolean = body.colliders.bones.includes(hand);
    const shown: ReturnType<typeof prepareHumanPerformanceBones> =
      prepareHumanPerformanceBones(self, subject, requested);
    const distanceOf: ReturnType<typeof prepareHumanCollidersDistance> =
      prepareHumanCollidersDistance(body);
    return (t: number, frame: IAutoMovieRigidTransform): boolean => {
      const fitted: IAutoMovieResolvedBone | undefined = shown(t)[index];
      if (fitted === undefined || !collides) return false;

      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, sphere.centre),
      );
      const only: (IAutoMovieResolvedBone | undefined)[] = [];
      only[index] = fitted;
      return (
        distanceOf(only)(centre).distance <=
        sphere.radius + HUMAN_ARM_TRAJECTORY_TOUCH / 1000
      );
    };
  }
}

/*
 * A reserved hand, by the bones it takes and when.
 */
interface IReserved {
  /* The film second it is reserved from. */
  start: number;

  /* The film second it is reserved until. */
  end: number;

  /* Whether each bone, by its index, is one of its parts. */
  parts: readonly boolean[];
}

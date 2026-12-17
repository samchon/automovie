import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { prepareHumanGraspReachAround } from "../grasp/prepareHumanGraspReachAround";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { ISearched as IPickUpSearchSearched } from "./pick-up-search/ISearched";

/**
 * Whether a stance's grasp keeps the reaching arm out of its own body: the
 * arm fitted to the grasp found from the stance, its fingers closed on the
 * grip, read by the tangle audit's arm reading within the skin
 * (`AutoMovieCoreFilmTolerance.SELF`) at the grip and at the lifted place,
 * the body held at the stance's key. A stance whose arm the body's own
 * segments hold apart, the arm through a thigh, is admitted by none of its
 * later stages, so the stance is refused before its arm is planned: a
 * minimum-distance bound to the body checked at the candidate, as Drake's
 * inverse kinematics bounds a posture's signed distances from below
 * (`multibody/inverse_kinematics/minimum_distance_lower_bound_constraint.h`).
 * Parameter context: The pick up's context.
 * Parameter side: The reaching arm.
 * Parameter authored: The grip as the archetype declares it.
 * Parameter lift: The asked lift, metres.
 * Returns: The reader of a stance's admission, refused with the arm's
 * segment, the body's and the depth past the skin.
 */
export function preparePickUpStanceArm(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  side: AutoMovieHumanSide,
  authored: IAutoMovieMotionHumanGrasp.ITarget,
  lift: number,
): (
  found: IPickUpSearchSearched,
) => IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(context.body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
  );
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(context.body);
  const tangle: ReturnType<typeof prepareArm> = prepareArm(
    context.body,
    side,
    undefined,
    AutoMovieCoreFilmTolerance.SELF,
  );
  const close: ReturnType<typeof prepareCloseHumanGrip> = prepareCloseHumanGrip(
    context.body,
    side,
    authored.grip,
  );
  const around: (turn: number) => IAutoMovieMotionHumanGrasp.ITarget =
    prepareHumanGraspReachAround(authored);
  return (
    found: IPickUpSearchSearched,
  ): IAutoMovieResult<undefined, IAutoMovieMotionError, null> => {
    const { chosen, bend, stance }: IPickUpSearchSearched = found;
    const key: IAutoMovieMotionHumanPosture = stance.posture;
    const fingers: IAutoMovieMotionHumanPosture["joints"] = close(
      chosen.shown,
      around(chosen.turn).colliders,
    ).joints;
    const places: readonly (readonly [string, IAutoMovieVector3])[] = [
      ["grip", chosen.wrist.point],
      ...(lift > 0
        ? [["lifted place", AutoMovieCoreVector3.add(chosen.wrist.point, { x: 0, y: lift, z: 0 })] as const]
        : []),
    ];
    for (const [name, point] of places) {
      const arm: IAutoMovieHumanLimbGoal = {
        point,
        rotation: chosen.shown.rotation,
        bend,
        reference: chosen.reference,
        planted: true,
      };
      const bones: IAutoMovieResolvedBones = posed(
        resolve({
          ...key,
          joints: { ...key.joints, ...fingers },
          limbs:
            side === "left"
              ? { ...key.limbs, leftArm: arm }
              : { ...key.limbs, rightArm: arm },
        }).pose,
      );
      let segment: AutoMovieHumanoidBone | undefined;
      let solid: AutoMovieHumanoidBone | undefined;
      let excess: number = 0;
      const degrees: number = tangle(
        bones,
        place(bones),
        (worst: number): boolean => worst > 0,
        (
          probe: AutoMovieHumanoidBone,
          into: AutoMovieHumanoidBone,
          _baseline: number,
          past: number,
        ): void => {
          segment = probe;
          solid = into;
          excess = past;
        },
      );
      if (degrees > 0)
        return refuseHumanMotion({
          kind: "reach",
          axis: "stance",
          value: excess,
          feasible: { kind: "range", minimum: null, maximum: 0, unit: "m" },
          reason: `${context.subject}: the ${side} arm fitted to the grasp of ${context.params.prop} from this stance passes ${segment ?? "a segment"} ${(excess * 1000).toFixed(1)} mm past the skin into ${solid ?? "the body"} at the ${name}`,
          fix: "step closer to the prop first, or set it where the arm reaches it clear of the legs",
        }, context.entry.time, point);
    }
    return { success: true, value: undefined };
  };
}

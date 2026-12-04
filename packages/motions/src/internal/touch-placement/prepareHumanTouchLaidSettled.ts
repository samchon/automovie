import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareHumanTouchLaidRest } from "./prepareHumanTouchLaidRest";

/*
 * The elbow's place of an effector that meets its place end on (`reach`),
 * settled with the hand it carries: the hand runs from the elbow to the
 * place, and the elbow is where the arm bends for that hand, so each is
 * solved from the other until they agree. Least-strain candidates share
 * the fixed entry posture's arm chain and placed colliders.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Parameter tangent: Which tangent.
 * Parameter elbow: Where the elbow lies: the place of least strain, or `level`
 * with the shoulder; least strain when absent.
 * Returns: The solve, from the entry posture and the region at the entry, of
 * the elbow's place, world: the lay's origin and the bend hint.
 * A `reach` refusal on `elbow` when the elbow still
 * moves by more than the solver resolves after the rounds a halving would
 * need.
 */
export function prepareHumanTouchLaidSettled(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  elbow: NonNullable<IAutoMovieMotionHumanTouch.ITouch["elbow"]> = "natural",
): (
  posture: IAutoMovieMotionHumanPosture,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
) => IAutoMovieVector3 {
  const rest: ReturnType<typeof prepareHumanTouchLaidRest> =
    prepareHumanTouchLaidRest(body, side, effector, tangent, "reach", elbow);
  const fixed = { body, side, fallback: "hang" } as const;
  const level:
    | ReturnType<typeof AutoMovieMotionHumanBend.prepareLevel>
    | undefined =
    elbow === "level"
      ? AutoMovieMotionHumanBend.prepareLevel(fixed)
      : undefined;
  const strain:
    | ReturnType<typeof AutoMovieMotionHumanBend.prepareSolveAt>
    | undefined =
    elbow === "level"
      ? undefined
      : AutoMovieMotionHumanBend.prepareSolveAt(fixed);
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: IHumanPoseBones = preparePoseBones(body, [
    side === "left" ? "leftLowerArm" : "rightLowerArm",
  ]);
  const lower: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftLowerArm
      : AutoMovieEngineBoneIndex.rightLowerArm;
  const reached: (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture =
    side === "left"
      ? (posture, goal) => ({
          ...posture,
          limbs: { ...posture.limbs, leftArm: goal },
        })
      : (posture, goal) => ({
          ...posture,
          limbs: { ...posture.limbs, rightArm: goal },
        });

  // Settled when the elbow moves less than the solver resolves it: its
  // swivel resolution (`AutoMovieEngineHingedArmSwivel.RESOLUTION`) swept on the upper
  // arm. Two elbows of one shoulder lie within two upper arms, so a
  // settling at least as fast as halving meets that within as many rounds
  // as halvings of two upper arms down to it; one still moving refuses.
  const tolerance: number =
    (body.measure.upperArm *
      AutoMovieEngineHingedArmSwivel.RESOLUTION *
      Math.PI) /
    180;
  const rounds: number =
    Math.ceil(Math.log2((2 * body.measure.upperArm) / tolerance)) + 1;
  return (
    posture: IAutoMovieMotionHumanPosture,
    place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  ): IAutoMovieVector3 => {
    const bend: ReturnType<NonNullable<typeof strain>> =
      strain?.({ posture }) ?? ((goal) => level!({ posture, ...goal }));
    let from: IAutoMovieVector3 | undefined;
    let hint: IAutoMovieVector3 = hang(posture);
    let moved: number = Infinity;
    for (let round: number = 0; round < rounds && moved > tolerance; ++round) {
      const goal: IAutoMovieHumanLimbGoal = rest(
        posture,
        place,
        hint,
        undefined,
        from,
      );
      const next: IAutoMovieVector3 = bend({
        point: goal.point,
        rotation: goal.rotation!,
      });
      // The line into the place runs from the elbow the arm takes for that
      // hand on this bend, so the hand laid on it continues the forearm.
      const taken: IAutoMovieVector3 = posed(
        resolve(reached(posture, { ...goal, bend: next })).pose,
      )[lower]!.worldPosition;
      moved = Math.max(
        AutoMovieEngineVector3.distance(next, hint),
        AutoMovieEngineVector3.distance(taken, from ?? hint),
      );
      hint = next;
      from = taken;
    }
    if (moved > tolerance)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "elbow",
        value: elbow,
        feasible: null,
        reason: `the ${side} elbow and the hand it carries end on did not settle: after ${rounds} rounds the elbow still moved ${(moved * 1000).toFixed(1)} mm`,
        fix: "lay the effector across the region instead of end on, or move the region nearer the shoulder",
      });
    return hint;
  };
}

import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { listResolvedBones } from "../prop-interception/listResolvedBones";
import { prepareHumanCollidersDistance } from "../collider-distance/prepareHumanCollidersDistance";
import { prepareHumanTouchEffectorLocal } from "./prepareHumanTouchEffectorLocal";
import { prepareBone as humanHandPrepareBone } from "../hand-placement/human-hand/prepareBone";
import { SHAPES as HUMAN_HAND_SHAPES } from "../hand-placement/human-hand/SHAPES";

/**
 * How far a skin surface stands inside its own hand's colliders, metres: the
 * stand-off that lays the skin, not the bone axis, on a region. A tool's tip
 * stands outside the hand and takes none.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The reader of an effector's metres, not negative.
 * When the effector's shape does not admit its contact
 * (`admit`).
 */
export function prepareHumanTouchEffectorPad(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (effector: IAutoMovieMotionHumanTouchEffector.IEffector) => number {
  const localOf: ReturnType<typeof prepareHumanTouchEffectorLocal> =
    prepareHumanTouchEffectorLocal(body, side);
  const hand: number =
    side === "left"
      ? AutoMovieEngineBoneIndex.leftHand
      : AutoMovieEngineBoneIndex.rightHand;
  const boneOf: ReturnType<typeof humanHandPrepareBone> =
    humanHandPrepareBone(side);
  const distanceOf: ReturnType<typeof prepareHumanCollidersDistance> =
    prepareHumanCollidersDistance(body);
  return (effector: IAutoMovieMotionHumanTouchEffector.IEffector): number => {
    humanTouchEffectorAdmit(effector);
    if (effector.tool !== undefined) return 0;
    const own: AutoMovieHumanoidBone = boneOf(effector.surface);
    const rest: IAutoMovieVector3 | undefined =
      body.rest[AutoMovieEngineBoneIndex[own]];

    // A rig without the bone, or a profile with no collider on it, has no
    // skin there to stand off.
    if (
      rest === undefined ||
      !body.profile.segments.some(
        (
          segment: IAutoMovieMotionHumanBody["profile"]["segments"][number],
        ): boolean => segment.bone === own && (segment.shapes?.length ?? 0) !== 0,
      )
    )
      return 0;
    const bones: IAutoMovieResolvedBones = listResolvedBones([
      {
        bone: own,
        worldPosition: rest,
        worldRotation: AutoMovieEngineQuaternion.identity(),
      } as IAutoMovieResolvedBone,
    ]);
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      body.rest[hand]!,
      localOf(effector).point,
    );
    return Math.max(0, -distanceOf(bones)(at).distance);
  };
}

/**
 * The hand shapes whose posed hand an effector's contact lies on, by hand
 * surface: a palm contact is the palm laid flat, a fist's is the fist, the
 * index fingertip's and pad's are the finger held out flat or pointing, every
 * other digit's tip and pad are the digit held out straight in a flat hand
 * (the point curls them into the fist), and the back of the hand and the
 * wrist are outermost in every shape. A grip without a tool is the fist round
 * a handle, its contact the fist's own surface along its facing. A held
 * tool's tip lies beyond the hand in any shape that holds it.
 */
const HUMAN_TOUCH_EFFECTOR_ADMITS: Readonly<
  Record<
    IAutoMovieMotionHumanHand.Surface,
    readonly IAutoMovieMotionHumanHand.Shape[]
  >
> = {
  palm: ["flat"],
  grip: ["fist"],
  fist: ["fist"],
  indexTip: ["flat", "point"],
  indexPad: ["flat", "point"],
  handBack: HUMAN_HAND_SHAPES,
  wrist: HUMAN_HAND_SHAPES,
  thumbTip: ["flat"],
  thumbPad: ["flat"],
  middleTip: ["flat"],
  middlePad: ["flat"],
  ringTip: ["flat"],
  ringPad: ["flat"],
  littleTip: ["flat"],
  littlePad: ["flat"],
};

/**
 * Refuse an effector whose hand shape does not admit its contact (`ADMITS`):
 * a palm curled relaxed has its fingertips past the palm, so the palm cannot
 * lie on the region: a relaxed palm wiping the mouth has its fingertips 52 mm
 * past the palm along its facing. An effector with a tool is admitted in any
 * shape.
 * Parameter effector: The effector.
 * When the shape is not one its surface admits.
 */
function humanTouchEffectorAdmit(
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
): void {
  if (effector.tool !== undefined) return;
  const admitted: readonly IAutoMovieMotionHumanHand.Shape[] =
    HUMAN_TOUCH_EFFECTOR_ADMITS[effector.surface];
  if (admitted.includes(effector.shape)) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "shape",
    value: effector.shape,
    feasible: { kind: "alternatives", values: admitted },
    reason: `a ${effector.surface} contact lies on the hand only in the ${admitted.join(" or ")} shape; ${effector.shape} puts other parts of the hand past it`,
    fix: `lay the ${effector.surface} with the hand ${admitted.join(" or ")}`,
  });
}

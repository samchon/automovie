import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import { SHAPES as HUMAN_HAND_SHAPES } from "../../hand-placement/human-hand/SHAPES";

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
export const HUMAN_TOUCH_EFFECTOR_ADMITS: Readonly<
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

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import type { IHangBracedHold } from "../locomotion/IHangBracedHold";
import type { IHangBracedStance } from "../locomotion/IHangBracedStance";
import type { IHangStaged } from "./IHangStaged";
import { bracedHangHold } from "./bracedHangHold";

/**
 * A braced hang's stances for the closed-form solver: each limb's hold read
 * once at the action's start (a braced frame is fixed), or null when a stance
 * does not hold both hands and both feet.
 */
export function bracedHangStances(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  staged: readonly IHangStaged[],
): IHangBracedStance[] | null {
  const out: IHangBracedStance[] = [];
  for (const stance of props.stances) {
    let leftHand: IHangBracedHold | undefined;
    let rightHand: IHangBracedHold | undefined;
    let leftFoot: IHangBracedHold | undefined;
    let rightFoot: IHangBracedHold | undefined;
    for (const hold of stance.holds) {
      const { effector } = hold;
      if (effector.type !== "hand" && effector.type !== "foot") return null;
      const held: IHangBracedHold = bracedHangHold(context, hold, staged);
      if (effector.type === "hand")
        if (effector.side === "left") leftHand = held;
        else rightHand = held;
      else if (effector.side === "left") leftFoot = held;
      else rightFoot = held;
    }
    if (
      leftHand === undefined ||
      rightHand === undefined ||
      leftFoot === undefined ||
      rightFoot === undefined
    )
      return null;
    out.push({
      time: props.phases.time(stance.time),
      holds: { leftHand, rightHand, leftFoot, rightFoot },
    });
  }
  return out;
}

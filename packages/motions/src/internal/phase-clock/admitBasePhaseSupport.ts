import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { contact as humanSupportFrameContact } from "../carrier-support/human-support-frame/contact";
import type { IBaseFootSupports } from "./IBaseFootSupports";
import { admitBaseFootSupport } from "./admitBaseFootSupport";

/**
 * Admit only supports that can retain world-space plants when time is remapped.
 *
 * Both feet must start planted. The left foot's support is admitted, then the
 * right's unless it is the same support.
 *
 * @param context The action's context.
 * @param end The transition's end, action seconds.
 * @returns The supports under the two feet.
 */
export function admitBasePhaseSupport(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
): IBaseFootSupports {
  const { feet }: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  if (!feet.left.planted || !feet.right.planted)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: "unplanted foot",
      reason: "the transition starts on two foot plants",
      fix: "plant both feet before the transition",
    });
  const left: IAutoMovieMotionHumanContactWindow.ISupport =
    humanSupportFrameContact(context, "leftFoot");
  const right: IAutoMovieMotionHumanContactWindow.ISupport =
    humanSupportFrameContact(context, "rightFoot");
  admitBaseFootSupport(context, end, left);
  if (
    left.kind !== right.kind ||
    (left.kind !== "ground" &&
      right.kind !== "ground" &&
      left.subject !== right.subject)
  )
    admitBaseFootSupport(context, end, right);
  return { left, right };
}

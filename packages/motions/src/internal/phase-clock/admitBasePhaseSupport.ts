import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { contact as humanSupportFrameContact } from "../carrier-support/human-support-frame/contact";

/** Admit only supports that can retain world-space plants when time is remapped. */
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
  admit(left);
  if (
    left.kind !== right.kind ||
    (left.kind !== "ground" &&
      right.kind !== "ground" &&
      left.subject !== right.subject)
  )
    admit(right);
  return { left, right };

  function admit(support: IAutoMovieMotionHumanContactWindow.ISupport): void {
    if (support.kind === "ground") return;
    if (support.kind === "prop") {
      const reader: IAutoMovieMotionHumanPropReader = context.prop(
        support.subject,
      );
      const { motion, point, poseAt, mounted, worn, held } = reader.prop;
      const fixed: boolean =
        reader.restsThrough?.(context.offset + end) ??
        (motion === undefined &&
          point === undefined &&
          poseAt === undefined &&
          mounted === undefined &&
          worn === undefined &&
          held === undefined);
      if (fixed) return;
    }
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "support",
      value: support.subject,
      reason: "the transition maps a prepared stance onto the authored clock",
      fix: "use a stationary support for both feet",
    });
  }
}

/** The supports under the standing entry's two feet. */
interface IBaseFootSupports {
  left: IAutoMovieMotionHumanContactWindow.ISupport;
  right: IAutoMovieMotionHumanContactWindow.ISupport;
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit a foot's support only when it keeps a world-space plant while the
 * transition remaps time: the ground, or a prop that rests through the
 * transition's end.
 *
 * A prop rests when its reader says so, or else when it is neither moved,
 * pointed, posed, mounted, worn nor held.
 *
 * @param context The action's context.
 * @param end The transition's end, action seconds.
 * @param support The foot's support.
 * @throws {AutoMovieMotionHumanRefusal} `affordance` on a support that moves.
 */
export function admitBaseFootSupport(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
  support: IAutoMovieMotionHumanContactWindow.ISupport,
): void {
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

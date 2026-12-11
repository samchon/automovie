import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { ISeatedAnkleCrossChair } from "./ISeatedAnkleCrossChair";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Bind the chair material once when the entered seat belongs to a prop. */
export function readSeatedAnkleCrossChair(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
): ISeatedAnkleCrossChair | undefined {
  const seat = context.entry.supports.find(({ part, kind }) => part === "seat" && kind === "seat")?.support;
  if (seat?.kind !== "prop") return undefined;
  const reader = context.prop(seat.subject);
  const { prop } = reader;
  if (!(reader.restsThrough?.(context.offset + end) ?? (
      prop.motion === undefined && prop.poseAt === undefined && prop.hasArticulations !== true
    )))
    throw createHumanMotionAbort({
      kind: "affordance", axis: "seat", value: seat.subject,
      reason: "the chair must keep its geometry and placement through the complete crossing",
      fix: "complete the cross after the chair is at rest",
    });
  const shapes = prop.shapes;
  return shapes === undefined || shapes.length === 0
    ? undefined : { shapes, frame: reader.frame(context.offset) };
}

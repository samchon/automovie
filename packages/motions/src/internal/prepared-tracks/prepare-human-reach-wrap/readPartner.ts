import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";
import { createHumanMotionAbort, isHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";


/** Resolve the distinct participant through the occurrence's prepared reader. */
export function readPartner(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieMotionHumanPerformerReader {
  if (subject !== context.subject)
    try {
      return context.performer(subject);
    } catch (error) {
      if (isHumanMotionAbort(error) && error.kind !== "participant") throw error;
    }
  throw createHumanMotionAbort({
    kind: "participant",
    axis: "partner",
    value: subject,
    reason: "a rear embrace needs a distinct placed partner",
    fix: "name and stage another performer before preparing the wrap",
  });
}

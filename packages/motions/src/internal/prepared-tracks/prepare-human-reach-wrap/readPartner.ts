import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Resolve the distinct participant through the occurrence's prepared reader. */
export function readPartner(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieMotionHumanPerformerReader {
  if (subject !== context.subject)
    try {
      return context.performer(subject);
    } catch (error) {
      if (error instanceof AutoMovieMotionHumanRefusal && error.kind !== "participant") throw error;
    }
  throw new AutoMovieMotionHumanRefusal({
    kind: "participant",
    axis: "partner",
    value: subject,
    reason: "a rear embrace needs a distinct placed partner",
    fix: "name and stage another performer before preparing the wrap",
  });
}

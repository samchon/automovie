import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Bind a prop for a Frame measure that reports absence as data. */
export function readHumanFrameProp(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  subject: string,
): IAutoMovieMotionHumanPropReader | undefined {
  try {
    return context.prop(subject);
  } catch (error: unknown) {
    if (error instanceof AutoMovieMotionHumanRefusal && error.structural &&
        error.kind === "affordance" && error.value === subject)
      return undefined;
    throw error;
  }
}

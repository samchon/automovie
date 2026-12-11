import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/** Bind a prop for a Frame measure that reports absence as data. */
export function readHumanFrameProp(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  subject: string,
): IAutoMovieMotionHumanPropReader | undefined {
  try {
    return context.prop(subject);
  } catch (error: unknown) {
    if (isHumanMotionAbort(error) && error.structural &&
        error.kind === "affordance" && error.value === subject)
      return undefined;
    throw error;
  }
}

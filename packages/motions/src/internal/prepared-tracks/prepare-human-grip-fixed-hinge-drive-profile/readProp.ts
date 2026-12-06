import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { hingeTarget } from "./hingeTarget";

/** Read only a prop's placed capability. */
export function readProp(context: IAutoMovieMotionHumanActionContext, subject: string): IAutoMovieMotionHumanPropReader {
  try {
    return context.prop(subject);
  } catch {
    throw hingeTarget(subject);
  }
}

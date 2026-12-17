import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";

import { preserveHumanSettlement } from "../../part-composition/preserveHumanSettlement";

/** Bind the real paired leader in the follower's admission context. */
export function withReader(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  reader: IAutoMovieMotionHumanPerformerReader,
): IAutoMovieMotionHumanActionContext {
  return preserveHumanSettlement(context, {
    ...context,
    performer: (name): IAutoMovieMotionHumanPerformerReader =>
      name === subject ? reader : context.performer(name),
  });
}

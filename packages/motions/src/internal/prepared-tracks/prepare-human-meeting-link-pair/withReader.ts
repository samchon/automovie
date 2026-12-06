import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";

/** Bind the real paired leader in the follower's admission context. */
export function withReader(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
  reader: IAutoMovieMotionHumanPerformerReader,
): IAutoMovieMotionHumanActionContext {
  return {
    ...context,
    performer: (name): IAutoMovieMotionHumanPerformerReader =>
      name === subject ? reader : context.performer(name),
  };
}

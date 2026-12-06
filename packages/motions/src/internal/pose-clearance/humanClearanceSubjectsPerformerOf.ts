import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
} from "@automovie/interface";

/**
 * A performer the context reads, or none for an id it does not know as one.
 */
export function humanClearanceSubjectsPerformerOf(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
): IAutoMovieMotionHumanPerformerReader | undefined {
  try {
    return context.performer(id);
  } catch {
    return undefined;
  }
}

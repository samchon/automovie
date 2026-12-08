import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

/**
 * Whether the context knows an id as a performer.
 */
export function humanReachPerforms(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
): boolean {
  try {
    context.performer(id);
    return true;
  } catch {
    return false;
  }
}

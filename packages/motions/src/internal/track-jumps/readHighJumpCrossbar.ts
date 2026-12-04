import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { highJumpBar } from "./highJumpBar";

/** Read the authored crossbar's height in world metres. */
export function readHighJumpCrossbar(
  context: Pick<IAutoMovieMotionHumanActionContext, CrossbarContext>,
  subject: string,
): number {
  return highJumpBar(context, subject).point.y;
}

/**
 * The alternatives of `CrossbarContext`'s site.
 */
type CrossbarContext = "prop" | "offset";

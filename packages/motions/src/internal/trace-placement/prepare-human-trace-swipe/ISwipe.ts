import type { IAutoMovieMotionHumanTrace } from "@automovie/interface";

export interface ISwipe extends Pick<
  IAutoMovieMotionHumanTrace.ISwipe<string>,
  "side" | "screen" | "from" | "to"
> {
  start: number;
  end: number;
  duration: number;
  travel?: readonly [approach: number, withdrawn: number];
}

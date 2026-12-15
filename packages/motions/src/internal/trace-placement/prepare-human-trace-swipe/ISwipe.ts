import type { AutoMovieMotionHumanTrace } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";

export interface ISwipe extends Pick<
  AutoMovieMotionHumanTrace.ISwipe<string>,
  "side" | "screen" | "from" | "to"
> {
  start: number;
  end: number;
  duration: number;
  travel?: readonly [approach: number, withdrawn: number];
}

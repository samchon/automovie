import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartGripOn,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** Take two distinct sites with no custody of the steering or tow prop. */
export function gripPair(
  grips: IAutoMovieMotionHumanBase.IFeet,
  time: string,
  beneath: IAutoMovieMotionHumanPreparedPart,
): readonly IAutoMovieMotionHumanPartGripOn<string>[] {
  return [
    { type: "gripOn", props: { target: grips.left, side: "left", time, take: false, beneath } },
    { type: "gripOn", props: { target: grips.right, side: "right", time, take: false, beneath } },
  ];
}

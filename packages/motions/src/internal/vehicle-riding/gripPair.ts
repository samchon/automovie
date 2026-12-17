import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartGripOn,
} from "@automovie/interface";

/** Take two distinct sites over the riding layer with no custody of the steering or tow prop. */
export function gripPair(
  grips: IAutoMovieMotionHumanBase.IFeet,
  time: string,
): readonly IAutoMovieMotionHumanPartGripOn<string>[] {
  return [
    {
      type: "gripOn",
      beneath: true,
      props: { target: grips.left, side: "left", time, take: false },
    },
    {
      type: "gripOn",
      beneath: true,
      props: { target: grips.right, side: "right", time, take: false },
    },
  ];
}

import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanSabre,
} from "@automovie/interface";

/*
 * The sabre's charge.
 */
/**
 * The charge's cues: `charge` where it starts and `engaged` a transition
 * later, each clamped to the carry; none without a charge.
 * Parameter params: The carry's seconds and the charge's transition.
 * Parameter start: The charge's start, seconds; none for a carry alone.
 * Returns: The cues.
 */
export function humanSabreChargeEvents(
  params: Pick<IAutoMovieMotionHumanSabre, "duration" | "transition">,
  start: number | undefined,
): IAutoMovieMotionEvent[] {
  return start === undefined
    ? []
    : [
        { name: "charge", time: Math.min(params.duration, start) },
        {
          name: "engaged",
          time: Math.min(params.duration, start + params.transition),
        },
      ];
}

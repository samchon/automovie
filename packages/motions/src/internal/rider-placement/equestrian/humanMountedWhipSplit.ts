import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";
import type { IHumanMountedWhipStroke } from "./IHumanMountedWhipStroke";
import { HUMAN_MOUNTED_WHIP_REACH } from "./HUMAN_MOUNTED_WHIP_REACH";

/**
 * The grip windows with each stroke's reach cut out of its hand's rein
 * window: the hand lets go of the rein when it leaves for the stroke and
 * takes it again when it returns.
 * Parameter windows: The performance's contact windows.
 * Parameter strokes: The strokes.
 * Parameter duration: The performance's duration, seconds.
 * Returns: The windows, the striking hands' rein windows split around their
 * strokes.
 */
export function humanMountedWhipSplit(
  windows: readonly IAutoMovieMotionHumanContactWindow[],
  strokes: readonly IHumanMountedWhipStroke[],
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  let out: IAutoMovieMotionHumanContactWindow[] = [...windows];
  for (const stroke of strokes) {
    const leave: number = (stroke.time - HUMAN_MOUNTED_WHIP_REACH) / duration;
    const back: number = (stroke.time + HUMAN_MOUNTED_WHIP_REACH) / duration;
    out = out.flatMap(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow[] =>
        window.part === `${stroke.side}Hand` &&
        window.kind === "grip" &&
        window.start <= leave &&
        window.end >= back
          ? [
              { ...window, end: leave },
              { ...window, start: back },
            ]
          : [window],
    );
  }
  return out;
}

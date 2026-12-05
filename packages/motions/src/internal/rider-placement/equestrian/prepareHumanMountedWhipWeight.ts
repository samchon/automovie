import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type { AutoMovieHumanSide } from "@automovie/interface";
import type { IHumanMountedWhipStroke } from "./IHumanMountedWhipStroke";
import { HUMAN_MOUNTED_WHIP_REACH } from "./HUMAN_MOUNTED_WHIP_REACH";

/**
 * How far a hand is into a stroke at a second: 0 on its rein, 1 at the
 * contact, eased by minimum jerk both ways.
 * Parameter strokes: The strokes.
 * Parameter side: The hand.
 * Returns: A reader of local seconds, giving the weight.
 */
export function prepareHumanMountedWhipWeight(
  strokes: readonly IHumanMountedWhipStroke[],
  side: AutoMovieHumanSide,
): (t: number) => number {
  // Each stroke of the hand holds the hand for `REACH` either side of its contact.
  const own: { start: number; end: number; time: number }[] = strokes
    .filter((stroke: IHumanMountedWhipStroke): boolean => stroke.side === side)
    .map(
      (stroke: IHumanMountedWhipStroke): { start: number; end: number; time: number } => ({
        start: stroke.time - HUMAN_MOUNTED_WHIP_REACH,
        end: stroke.time + HUMAN_MOUNTED_WHIP_REACH,
        time: stroke.time,
      }),
    );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => {
    for (const stroke of own)
      if (stroke.start <= t && t < stroke.end)
        return share(1 - Math.abs(t - stroke.time) / HUMAN_MOUNTED_WHIP_REACH);
    return 0;
  };
}

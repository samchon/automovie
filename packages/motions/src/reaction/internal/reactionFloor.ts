import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/*
 * The height of the floor a fall lands on: the surface under the entry's
 * planted feet, read from the lower planted ankle less the body's ankle
 * height, so a fall on a raised deck or stage rests on that deck rather than
 * on the world's zero plane. With no planted foot it reads both ankles.
 * Parameter entry: The entered state.
 * Parameter body: The body.
 * Returns: The floor's world height, metres.
 */
export function reactionFloor(
  entry: IAutoMovieMotionHumanEntryState,
  body: IAutoMovieMotionHumanBody,
): number {
  const sides: readonly AutoMovieHumanSide[] = (
    ["left", "right"] as const
  ).filter((side: AutoMovieHumanSide): boolean => entry.feet[side].planted);
  const read: readonly AutoMovieHumanSide[] =
    sides.length === 0 ? ["left", "right"] : sides;
  return (
    Math.min(
      ...read.map(
        (side: AutoMovieHumanSide): number => entry.feet[side].ankle.y,
      ),
    ) - body.measure.ankleHeight
  );
}

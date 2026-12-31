import type { preparePlacedPlay } from "../draw-session/preparePlacedPlay";

/**
 * Find the play that the film shows at two seconds and all the time between them.
 *
 * @returns The id of its entry, or `null` where a cut, a gap or a handle lies between.
 */
export function findSharedPlay(
  playAt: ReturnType<typeof preparePlacedPlay>,
  from: number,
  to: number,
): string | null {
  const first: ReturnType<typeof playAt> = playAt(from);
  return first !== null &&
      first.activeStart <= from &&
      to <= first.activeEnd &&
      playAt(to)?.entryId === first.entryId
    ? first.entryId
    : null;
}

import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionClock } from "@automovie/interface";

/**
 * How a touch reads the person it touches: as perceived on the way to them, and
 * as they are while the hand is on them.
 *
 * Before the hand arrives (`ready`) and after it leaves (`relax`), the partner
 * is a tracked person, read where the performer saw them a reaction time
 * earlier (`HumanPerception.REACTION`). Between, the hand lies on the partner's
 * body and rides it, as the hand of a clinch, a carry or a handshake does, so
 * the partner's region and colliders are read where the partner was a held
 * limb's feedback delay before (`HumanPerception.HELD`): the hand follows the
 * partner by touch, not by sight, and two people each with a hand on the other
 * would otherwise each read the posture the other is still solving. Read as
 * perceived, the palm of a shove trailed the chest it pushed by up to 0.2 m as
 * the receiver staggered away; felt, it trails by the chest's travel over the
 * feedback delay. The hold is half open, from `ready` up to, not including,
 * `relax` (`prepareHolding`), so a read at `ready` is felt and one at `relax`
 * is perceived. The plan's own reads of the arrival (`preparePerceived`, the
 * instant a touch plans its clearing trajectory against) are still perceived at
 * its start, so a trajectory planned on the way never reads the partner at a
 * contact still to come.
 */
/**
 * Whether the hand lies on its region at a time.
 * Parameter clock: The touch's clock.
 * Returns: For a time since the action's start, true from `ready` up to,
 * not including, `relax`.
 */
export function prepareHumanTouchHolding(
  clock: IAutoMovieMotionClock,
): (t: number) => boolean {
  const holding = AutoMovieEngineKeyframeSearch.prepareFirstContaining([
    { start: clock.time("ready"), end: clock.time("relax") },
  ]);
  return (t: number): boolean => holding(t) !== undefined;
}

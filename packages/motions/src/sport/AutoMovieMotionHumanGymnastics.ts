import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareHandstand } from "../internal/gymnastics/prepareHandstand";

/**
 * Gymnastics skills on the floor, borne on the hands.
 *
 * Each skill is a sequence of supported stances (`AutoMovieMotionHumanBase.support`):
 * every stance is solved into one static key that keeps each contact on the
 * floor, every joint in its range and the centre of mass over the bearing
 * contacts, and the body moves from key to key with each new contact bearing
 * before an old one lets go.
 */
export namespace AutoMovieMotionHumanGymnastics {
  /**
   * A handstand kicked up from standing, held and stepped down
   * (`IAutoMovieMotionHumanGymnastics.IParams`).
   *
   * Five stances of `AutoMovieMotionHumanBase.support`. Over the first half of
   * the entry (`handstand.entry`, 1.5 s, provisional) the body folds onto both
   * hands, the trunk pitched `handstand.fold` (120 degrees, provisional) over
   * them with the legs straight under the hips and the arms straight under the
   * shoulders. Over the second the feet leave the floor and the body turns
   * over the hands until it stands inverted on them alone, the arms in line
   * with the trunk. The stance's solve keeps each wrist within its range, so
   * the arms lean over the fingers as far as the wrist's extension requires
   * (it stops near 80 degrees, short of the 90 a vertical forearm needs), and
   * keeps the centre of mass over the palms. The hold is the author's. The
   * exit reverses the entry: the feet come down where the fold stands them
   * while the hands still bear, then the body unfolds to standing. The manner
   * times the entry and the exit; the head is left to overlays.
   *
   * Events: `handsDown` at the entry's middle, `inverted` (`ready`) when the
   * body stands on its hands, `relax` as the hold ends, `release` at the
   * exit's middle, when the feet bear again and the hands are about to leave
   * the floor, and `standing` as the body stands.
   *
   * @param context The occurrence, with the hold and manner bound.
   * @returns The prepared handstand with `inverted` decisive.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `hold` when it is
   *   negative; the support plan's refusals, such as a stance no posture
   *   within the joints' ranges balances.
   * @mechanics delegated
   */
  export function handstand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymnastics.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHandstand(context);
  }
}

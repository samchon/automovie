import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareHandstand } from "../internal/gymnastics/prepareHandstand";
import { prepareTumblingCourse } from "../internal/gymnastics/prepareTumblingCourse";

/**
 * Gymnastics skills on the floor, borne on the hands.
 *
 * The handstand balances on successive held stances. The travelling skills
 * turn through the authored palm and sole contacts and carry their posture
 * through the selected flight windows.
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

  /**
   * Travel through the palms and land a cartwheel, round-off or handspring.
   *
   * Cartwheels release the first palm and land one foot at a time. Round-offs
   * take the palms in sequence and release them together into a two-foot
   * landing. Front handsprings take both palms at once and spring to both feet.
   * The vault adds flight from the feet to the paired contacts on the top.
   * The actor's timed posture keys give the shape of each part of the skill.
   *
   * @param context The athlete, named skill, contact frames and posture keys.
   * @returns The fitted course and its hand, flight and landing cues.
   * @throws {AutoMovieMotionHumanRefusal} For a missing entry plant, nonpositive
   *   beat, non-inverted two-palm key or refused support and flight fit.
   * @mechanics delegated
   */
  export function tumble(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymnastics.Tumble>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareTumblingCourse(context);
  }
}

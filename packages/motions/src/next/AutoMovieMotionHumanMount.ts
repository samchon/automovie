import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLeadHorse,
  IAutoMovieMotionHumanLunge,
  IAutoMovieMotionHumanMounted,
  IAutoMovieMotionHumanTendHorse,
  IAutoMovieMotionHumanUnseat,
} from "@automovie/interface";

import { HumanLeadHorse as HumanLeadHorseLaw } from "../lexicon/internal/HumanLeadHorse";
import { HumanLunge as HumanLungeLaw } from "../lexicon/internal/HumanLunge";
import { HumanMounted as HumanMountedLaw } from "../lexicon/internal/HumanMounted";
import { HumanTendHorse as HumanTendHorseLaw } from "../lexicon/internal/HumanTendHorse";
import { HumanUnseat as HumanUnseatLaw } from "../lexicon/internal/HumanUnseat";

/**
 * Living mounts: riding a horse, handling it from the ground and leaving its
 * saddle. The horse prop owns the carrier's contacts and trajectory, and every
 * method here reads them at the film second it acts.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `leadHorse`: Keep one handler's hand on the horse's actual moving lead frame.
 * - `tendHorse`: A handler's hand on a horse's actual moving contact while the
 *   handler stands: brushing, headgear, lead, saddle and a held hoof.
 * - `lunge`: Lunge a horse from the circle's centre
 *   (`IAutoMovieMotionHumanLunge`): the handler turns on the spot to face the
 *   horse's root as it circles, the line hand on the lunge line where the
 *   horse's ride lays it and the whip hand low and aimed at the quarters.
 * - `unseat`: A rider leaving a moving saddle (`IAutoMovieMotionHumanUnseat`):
 *   carried on the saddle until the release, then flying from the saddle's own
 *   velocity with the fall's push built over `HumanUnseatFlight.TAKE` (no jump
 *   in velocity), turning onto the back as the knockdown's fitted lie
 *   (`KnockdownFloor`) with the head along the fall and the falling side's hand
 *   reaching the floor first, and sliding to a stop; or dragged on the floor
 *   behind a foot held in its stirrup until a breakaway stirrup frees it; or
 *   stepping clear onto the feet; or slumping over the neck, held by the saddle
 *   and a hand in the mane, or sliding off.
 * - `mounted`: Plan a mounted performance on a moving carrier
 *   (`IAutoMovieMotionHumanMounted`): seat figures in a carrier contact's
 *   frame, joined by transfers that keep a support held through them, with each
 *   named support acquired, held and released on the figures' clock and the
 *   whole carried by the carrier's moving contact.
 *
 * Use `IAutoMovieMotionHumanRide.IParams` for the ride. Ground handling uses
 * `IAutoMovieMotionHumanLeadHorse`, `IAutoMovieMotionHumanTendHorse`, or
 * `IAutoMovieMotionHumanLunge`. Use `IAutoMovieMotionHumanUnseat` for leaving
 * the saddle and `IAutoMovieMotionHumanMounted` for mounted figures.
 */
export namespace AutoMovieMotionHumanMount {
  /**
   * Keep one handler's hand on the horse's actual moving lead frame.
   *
   * The base action owns steps and the lead remains on the posed horse. The
   * overlay acquires the rope and releases it over equal authored intervals.
   */
  export const leadHorse: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLeadHorse> =
    HumanLeadHorseLaw;

  /**
   * A handler's hand on a horse's actual moving contact while the handler
   * stands: brushing, headgear, lead, saddle and a held hoof.
   *
   * The action is an arm overlay: the carrier under it, a stand, a crouch or a
   * walk, owns the handler's feet and trunk. One hand acquires the named
   * contact over `transition` on a minimum-jerk share, holds it, and releases
   * it over `transition`; the contact is read from the horse prop at each film
   * second, so it follows the horse's own responses, such as a hoof the horse
   * lifts. A brushing hand strokes back and forth along the contact's line, one
   * stroke out and back over the hold. While fully held the displayed hand must
   * lie within 10 mm of the contact's surface, or the action refuses: an
   * unreachable care or tack placement is refused, never clamped.
   */
  export const tendHorse: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTendHorse> =
    HumanTendHorseLaw;

  /**
   * Lunge a horse from the circle's centre (`IAutoMovieMotionHumanLunge`): the
   * handler turns on the spot to face the horse's root as it circles, the line
   * hand on the lunge line where the horse's ride lays it and the whip hand low
   * and aimed at the quarters.
   *
   * The pelvis faces the horse's bearing from the centre between the feet at
   * every second, turning to it from the entry's heading over `transition`; the
   * feet pivot round that centre in steps (`LungePivot`), each foot's ankle and
   * sole turned about the centre on a minimum-jerk share and lifted on a
   * half-sine of `LIFT` of stature while it swings, and the legs reach them
   * through the stance's leg goals (`StrikingStance.legs`). The line hand
   * closes on the horse's line contact as a lead is held (`HumanRideHands`,
   * `Rider.hold`), the palm on the line; the whip hand holds the whip out to
   * its side at hip height, its shaft turned toward the quarters from the
   * bearing and below level (`LungeHands.whip`). At a change of rein the hands
   * change over (`LungeChange`): the whip hand comes to the line and closes
   * beside the line hand, the line hand takes the whip from it, and each goes
   * out to its new side as the horse's ride carries the line over. Both arms
   * are laid on one planned trajectory (`trajectoryArmGoal`). A pivot step takes two of
   * `step.period`'s swings, one per foot.
   */
  export const lunge: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLunge> =
    HumanLungeLaw;

  /**
   * A rider leaving a moving saddle (`IAutoMovieMotionHumanUnseat`): carried on
   * the saddle until the release, then flying from the saddle's own velocity
   * with the fall's push built over `HumanUnseatFlight.TAKE` (no jump in
   * velocity), turning onto the back as the knockdown's fitted lie
   * (`KnockdownFloor`) with the head along the fall and the falling side's hand
   * reaching the floor first, and sliding to a stop; or dragged on the floor
   * behind a foot held in its stirrup until a breakaway stirrup frees it; or
   * stepping clear onto the feet; or slumping over the neck, held by the saddle
   * and a hand in the mane, or sliding off. Register `HumanUnseat` to use it.
   */
  export const unseat: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanUnseat> =
    HumanUnseatLaw;

  /**
   * Plan a mounted performance on a moving carrier
   * (`IAutoMovieMotionHumanMounted`): seat figures in a carrier contact's
   * frame, joined by transfers that keep a support held through them, with each
   * named support acquired, held and released on the figures' clock and the
   * whole carried by the carrier's moving contact. Register `HumanMounted` to
   * use it.
   */
  export const mounted: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanMounted> =
    HumanMountedLaw;
}

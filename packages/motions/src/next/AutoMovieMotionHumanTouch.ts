import { AutoMovieMotionHumanTouchLaws } from "./internal/AutoMovieMotionHumanTouchLaws";
import { AutoMovieMotionHumanTouchRows } from "./internal/AutoMovieMotionHumanTouchRows";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBackToBack,
  IAutoMovieMotionHumanClasp,
  IAutoMovieMotionHumanDrape,
  IAutoMovieMotionHumanEmbraceFromBehind,
  IAutoMovieMotionHumanHeadRest,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanLegTouch,
  IAutoMovieMotionHumanSitOnLap,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

/**
 * Touching a partner: a touch, a high five, a kiss and a leg touch.
 *
 * The family carries its fixed-parameter touches as presets, data on
 * `AutoMovieMotionHumanTouch`: the touch kinds `TAP`, `PAT`, `STROKE`, `RUB`,
 * `PRESS`, `SQUEEZE`, `HOLD` and `SCRATCH`, read by the rows of `Rows`; the
 * emblems `EMBLEM_SALUTE`, `EMBLEM_HAND_ON_HEART`, `EMBLEM_BLOWN_KISS_SEND`,
 * `EMBLEM_COVER_MOUTH` and `EMBLEM_COVER_EARS`, read by the rows of
 * `AutoMovieMotionHumanGesture.Emblem`; the social touches
 * `SOCIAL_SHOULDER_PAT`, `SOCIAL_COMFORT` and `SOCIAL_FIRM_PRESS`, read by the
 * rows of `Social`; and `PARTNER_DANCE_HOLD`, read by the row of `Partner`. A
 * preset adds no method and is spread into the parameters of `touch`; each row
 * and its preset share one value.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `touch`: One or both hands touch a partner's or the performer's own region
 *   with a tap, pat, stroke, rub, press, squeeze, hold or scratch (Jung et al.
 *   2017).
 * - `highFive`: A high five, a low five or a fist bump between two standing
 *   partners: both bring one hand to one shared point between them and meet
 *   there at one shared instant, the mutual goal the handshake uses
 *   (`motionMeeting`).
 * - `kiss`: A kiss while standing: the lips brought to a partner's region (a
 *   cheek, the forehead, the crown, the lips, the back of a hand) by leaning
 *   the body from the hips and flexing the neck, the head turned to one side
 *   for a cheek or the lips so the noses stay clear.
 * - `legTouch`: A touch with the leg while standing (effectors below the hip):
 *   the toes, the heel or the knee of one leg is brought onto a place and held
 *   there, the other leg bearing the body.
 * - `region`: A region of a target as a frame: a person's region or a prop's
 *   point through the context's aim, a trunk or head region of the performer on
 *   the posture, and a limb region of the performer on the entry pose, which a
 *   touch that does not move that limb leaves where it was.
 * - `touchPrimitive`: A touch: the arm and the fingers on one clock.
 * - `share`: How far a touch's arm is from its entry angles to its goal at a
 *   second: the clock's envelope, rising from `start` to `ready` and falling
 *   from `relax` to `end`.
 * - `goal`: The goal a touch's arm is carried toward at each second: the effector
 *   laid on the region, lifted along its normal by `lift sin^2(pi n u)` and
 *   moved along its tangent by the clock's windowed wave of `n` cycles between
 *   `strokeStart` and `strokeEnd`, and stood off along the normal by the share
 *   of the carry still to go.
 * - `headRest`: Rest the head on a partner.
 * - `backToBack`: Lean back against a seated partner's back.
 * - `sitOnLap`: Sit on a seated partner's lap.
 * - `embraceFromBehind`: Embrace a partner from behind.
 * - `hug`: A criss-cross hug between closely staged, facing partners with their
 *   heads offset.
 * - `shoulderClasp`: Two facing partners within arm's reach each rest their right
 *   palm on the other's left shoulder, then return their hands.
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `TIP`: The last share of a carry's progress (`touchEnvelope`) over which a
 *   vessel leaned at the face (`ITouch.lean`) tips toward it, and the first
 *   share of the way back over which it is righted, by the hand's attitude
 *   (provisional: a drinker tips the glass at the lips).
 * - `TAP`: The values the `touchTap` row of `Rows` fixes on `touch`, spread into
 *   its parameters.
 * - `PAT`: The values the `touchPat` row of `Rows` fixes on `touch`, spread into
 *   its parameters.
 * - `STROKE`: The values the `touchStroke` row of `Rows` fixes on `touch`, spread
 *   into its parameters.
 * - `RUB`: The values the `touchRub` row of `Rows` fixes on `touch`, spread into
 *   its parameters.
 * - `PRESS`: The values the `touchPress` row of `Rows` fixes on `touch`, spread
 *   into its parameters.
 * - `SQUEEZE`: The values the `touchSqueeze` row of `Rows` fixes on `touch`,
 *   spread into its parameters.
 * - `HOLD`: The values the `touchHold` row of `Rows` fixes on `touch`, spread
 *   into its parameters.
 * - `SCRATCH`: The values the `touchScratch` row of `Rows` fixes on `touch`,
 *   spread into its parameters.
 * - `EMBLEM_SALUTE`: The values the `salute` row of
 *   `AutoMovieMotionHumanGesture.Emblem` fixes on `touch`, spread into its
 *   parameters.
 * - `EMBLEM_HAND_ON_HEART`: The values the `handOnHeart` row of
 *   `AutoMovieMotionHumanGesture.Emblem` fixes on `touch`, spread into its
 *   parameters.
 * - `EMBLEM_BLOWN_KISS_SEND`: The values the `blownKissSend` row of
 *   `AutoMovieMotionHumanGesture.Emblem` fixes on `touch`, spread into its
 *   parameters.
 * - `EMBLEM_COVER_MOUTH`: The values the `coverMouth` row of
 *   `AutoMovieMotionHumanGesture.Emblem` fixes on `touch`, spread into its
 *   parameters.
 * - `EMBLEM_COVER_EARS`: The values the `coverEars` row of
 *   `AutoMovieMotionHumanGesture.Emblem` fixes on `touch`, spread into its
 *   parameters.
 * - `SOCIAL_SHOULDER_PAT`: The values the `shoulderPat` row of `Social` fixes on
 *   `touch`, spread into its parameters.
 * - `SOCIAL_COMFORT`: The values the `comfort` row of `Social` fixes on `touch`,
 *   spread into its parameters.
 * - `SOCIAL_FIRM_PRESS`: The values the `firmPress` row of `Social` fixes on
 *   `touch`, spread into its parameters.
 * - `PARTNER_DANCE_HOLD`: The values the `danceHold` row of `Partner` fixes on
 *   `touch`, spread into its parameters.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `clasp`: Hold on with the hands (`IAutoMovieMotionHumanClasp`): the entry
 *   posture carried by its own carrier's contact, or standing where it is,
 *   while each named hand reaches its hold over `REACH` and follows it: a
 *   partner's displayed bone or another prop's moving contact.
 * - `drape`: A limp body laid across a saddle (`IAutoMovieMotionHumanDrape`):
 *   face down over the seat, folded at the hips as far as they go, the trunk,
 *   arms and head hanging down one side and the legs down the other, resting
 *   where its centre of mass lies over the seat; laid there from the entry over
 *   `lay` and carried by the contact.
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanTouch} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanTouch {
  /**
   * One or both hands touch a partner's or the performer's own region with a
   * tap, pat, stroke, rub, press, squeeze, hold or scratch (Jung et al. 2017).
   * It is the law behind the chain's `touch`.
   *
   * The hand travels to the region, the kind's stroke repeats `count` times,
   * holds, then returns in the reach's time. The rest of the body holds except
   * for the rise and lean the arm needs, and a standing performer can take one
   * step toward a site beyond reach.
   */
  export const touch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTouch.IParams> =
    AutoMovieMotionHumanTouchLaws.touch;

  /**
   * A high five, a low five or a fist bump between two standing partners: both
   * bring one hand to one shared point and meet there at one shared instant. It
   * is the law behind the chain's `highFive`.
   *
   * The meeting height is the mean of the two crown heights for a high five, of
   * the waists for a low five and of the chests for a fist bump.
   */
  export const highFive: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHighFive.IParams> =
    AutoMovieMotionHumanTouchLaws.highFive;

  /**
   * A kiss while standing: the lips brought to a partner's cheek, forehead,
   * crown, lips or the back of a hand by leaning from the hips and flexing the
   * neck, the head turned aside for a cheek or the lips so the noses stay
   * clear. It is the law behind the chain's `kiss`.
   *
   * The lean is solved against the target where it stands at the kiss's start,
   * as far as the hips let a body on planted feet lean; a target still out of
   * reach is refused.
   *
   * Skill times the free approach and return when the performer acts alone.
   * With a paired hand kiss, both roles use the meeting's contact and parting
   * seconds. Neither changes the touched region.
   */
  export import kiss = AutoMovieMotionHumanTouchLaws.kiss;

  /**
   * A touch with the leg while standing: the toes, the heel or the knee of one
   * leg brought onto a place and held there, the other leg bearing the body.
   * The body first moves over its standing foot, then the moving leg is placed
   * on its goal.
   */
  export const legTouch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLegTouch.IParams> =
    AutoMovieMotionHumanTouchLaws.legTouch;

  /**
   * Rest the head on a partner: the temple on the partner's side (or a named
   * region of the head) is brought to the partner's region by a lean from the
   * hips, a neck flexion and a side bend. The aim is solved at the start and
   * then corrected each second against where the partner is felt, so the head
   * follows the partner's shoulder.
   *
   * `hold` gives the bearing duration in film seconds before applying manner.
   * Skill changes how long the head takes to arrive and return. The hold keeps
   * its target on the displayed partner. Stage the bodies closer if the
   * shoulder or chest lies outside the supported range of the neck.
   */
  export const headRest: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHeadRest> =
    AutoMovieMotionHumanTouchLaws.headRest;

  /**
   * Lean back against a seated partner's back. Each partner leans its trunk
   * back from the hips by the least angle that brings its upper back to the
   * plane halfway between them, so the two backs rest a skin's thickness apart
   * and neither presses into the other; the head stays upright.
   */
  export const backToBack: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBackToBack> =
    AutoMovieMotionHumanTouchLaws.backToBack;

  /**
   * Sit on a seated partner's lap: the sitting law sits the body onto the
   * partner's thighs as onto a seat facing from the partner's hips to knees,
   * bearing half on each thigh. A lap higher than a seat the sitter can reach
   * is got onto as a high seat, the feet hanging; a partner whose thighs are
   * not near level is refused.
   */
  export const sitOnLap: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSitOnLap> =
    AutoMovieMotionHumanTouchLaws.sitOnLap;

  /**
   * Embrace a partner from behind: the chest is laid on the partner's upper
   * back by the least forward lean, then the knees sink, the body leans aside
   * and the head turns and flexes so the chin comes nearest the top of the
   * partner's shoulder.
   */
  export const embraceFromBehind: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanEmbraceFromBehind> =
    AutoMovieMotionHumanTouchLaws.embraceFromBehind;

  /**
   * A criss-cross hug between closely staged, facing partners with their heads
   * offset: each right arm reaches around the partner's shoulder to the upper
   * back and each left arm around the waist to the lower back. Use it with
   * `AutoMovieMotionHumanChain.mutual` and its `one` and `other` chains. The
   * arms are fitted to the staged bodies, and an unreachable or obstructed
   * reach is refused.
   */
  export import hug = AutoMovieMotionHumanTouchLaws.hug;

  /**
   * Two facing partners within arm's reach each rest the right palm on the
   * other's left shoulder, then return their hands. Use it with
   * `AutoMovieMotionHumanChain.mutual` and its `one` and `other` chains. Both
   * reaches start together, each palm stays for the contact and the `hold`
   * seconds, and a shoulder out of reach is refused.
   */
  export import shoulderClasp = AutoMovieMotionHumanTouchLaws.shoulderClasp;

  /**
   * Hold on with the hands (`IAutoMovieMotionHumanClasp`): each named hand
   * reaches its hold and follows it, a partner's bone or another prop's moving
   * contact, while the body keeps its entry posture. Register it in the
   * performance's `laws` to use it; the author gives `seconds`.
   */
  export const clasp: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanClasp> =
    AutoMovieMotionHumanTouchRows.HumanClasp;

  /**
   * A limp body laid face down across a saddle (`IAutoMovieMotionHumanDrape`):
   * folded at the hips over the seat, the trunk, arms and head hanging down one
   * side and the legs down the other, poised with its centre of mass over the
   * seat, reached from the entry over `lay` and then carried by the saddle for
   * `duration`. Register it in the performance's `laws` to use it.
   */
  export const drape: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanDrape> =
    AutoMovieMotionHumanTouchRows.HumanDrape;

  /**
   * The values the `touchTap` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `tap`, 3 taps of 0.3 s then 0.4 s on the
   * place, 1.3 s after the reach; a light, attention-getting touch on a
   * shoulder or an arm. `count` and `hold` given beside them override theirs.
   */
  export const TAP: IAutoMovieMotionHumanTouch.ITouchKindPreset =
    AutoMovieMotionHumanTouchRows.TAP;

  /**
   * The values the `touchPat` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `pat`, 3 pats of 0.4 s then 0.4 s, 1.6 s
   * after the reach; comfort, praise, a friendly pat. `count` and `hold` given
   * beside them override theirs.
   */
  export const PAT: IAutoMovieMotionHumanTouch.ITouchKindPreset =
    AutoMovieMotionHumanTouchRows.PAT;

  /**
   * The values the `touchStroke` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `stroke`, one stroke peaking at 5 cm/s,
   * about 5 s for a 0.2 m hand, then 0.4 s; a caress, soothing. `count` and
   * `hold` given beside them override theirs.
   */
  export const STROKE: IAutoMovieMotionHumanTouch.ITouchKindPreset =
    AutoMovieMotionHumanTouchRows.STROKE;

  /**
   * The values the `touchRub` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `rub`, 3 rubs of 0.5 s then 0.4 s, 1.9 s
   * after the reach; warming or soothing a shoulder or a back. `count` and
   * `hold` given beside them override theirs.
   */
  export const RUB: IAutoMovieMotionHumanTouch.ITouchKindPreset =
    AutoMovieMotionHumanTouchRows.RUB;

  /**
   * The values the `touchPress` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `press`, one press of 0.4 s held 1.2 s,
   * 1.6 s after the reach; a firm, steadying touch. `count` and `hold` given
   * beside them override theirs.
   */
  export const PRESS: IAutoMovieMotionHumanTouch.ITouchKindPreset =
    AutoMovieMotionHumanTouchRows.PRESS;

  /**
   * The values the `touchSqueeze` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `squeeze`, one squeeze of 0.4 s with the
   * fingers curled 20 degrees, held 1.2 s; reassurance, a grip on an arm or a
   * hand. `count` and `hold` given beside them override theirs.
   */
  export const SQUEEZE: IAutoMovieMotionHumanTouch.ITouchKindPreset =
    AutoMovieMotionHumanTouchRows.SQUEEZE;

  /**
   * The values the `touchHold` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `hold`, one placement of 0.4 s held 1.2
   * s, 1.6 s after the reach; a hand laid on a shoulder or an arm. `count` and
   * `hold` given beside them override theirs.
   */
  export const HOLD: IAutoMovieMotionHumanTouch.ITouchKindPreset =
    AutoMovieMotionHumanTouchRows.HOLD;

  /**
   * The values the `touchScratch` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `scratch`, 3 scratches of 0.2 s with
   * curled fingers then 0.4 s, 1.0 s after the reach; scratching an itch on the
   * head or an arm. `count` and `hold` given beside them override theirs.
   */
  export const SCRATCH: IAutoMovieMotionHumanTouch.ITouchKindPreset =
    AutoMovieMotionHumanTouchRows.SCRATCH;

  /**
   * The values the `salute` emblem fixes on `touch`, spread into the chain's
   * `touch` parameters: the military hand salute, the forefinger's end at the
   * right brow, the hand in line with the forearm and the upper arm level (US
   * Army TC 3-21.5).
   */
  export const EMBLEM_SALUTE: IAutoMovieMotionHumanTouch.ITouchTargetEffectorKindHandElbowPreset =
    AutoMovieMotionHumanTouchRows.EMBLEM_SALUTE;

  /**
   * The values the `handOnHeart` emblem fixes on `touch`, spread into the
   * chain's `touch` parameters: the right palm laid on the left chest.
   */
  export const EMBLEM_HAND_ON_HEART: IAutoMovieMotionHumanTouch.ITouchTargetEffectorKindHandPreset =
    AutoMovieMotionHumanTouchRows.EMBLEM_HAND_ON_HEART;

  /**
   * The values the `blownKissSend` emblem fixes on `touch`, spread into the
   * chain's `touch` parameters: the send of a blown kiss, performed after
   * `blownKiss`, the open hand swept forward from the lips palm up and held a
   * moment at shoulder height, scaled to the performer's stature.
   */
  export const EMBLEM_BLOWN_KISS_SEND: IAutoMovieMotionHumanTouch.ITouchTargetEffectorKindHoldPreset =
    AutoMovieMotionHumanTouchRows.EMBLEM_BLOWN_KISS_SEND;

  /**
   * The values the `coverMouth` emblem fixes on `touch`, spread into the
   * chain's `touch` parameters: a hand over the mouth, as at a gasp or a yawn.
   */
  export const EMBLEM_COVER_MOUTH: IAutoMovieMotionHumanTouch.ITouchTargetEffectorKindHandPreset =
    AutoMovieMotionHumanTouchRows.EMBLEM_COVER_MOUTH;

  /**
   * The values the `coverEars` emblem fixes on `touch`, spread into the chain's
   * `touch` parameters: both hands over the ears.
   */
  export const EMBLEM_COVER_EARS: IAutoMovieMotionHumanTouch.ITouchTargetOtherEffectorKindHandPreset =
    AutoMovieMotionHumanTouchRows.EMBLEM_COVER_EARS;

  /**
   * The values the `shoulderPat` social touch fixes, spread into the chain's
   * `touch` parameters with the partner's shoulder as the target: two pats of
   * 0.4 s then 0.4 s, 1.2 s after the reach; encouragement, praise.
   */
  export const SOCIAL_SHOULDER_PAT: IAutoMovieMotionHumanTouch.ITouchEffectorKindCountPreset =
    AutoMovieMotionHumanTouchRows.SOCIAL_SHOULDER_PAT;

  /**
   * The values the `comfort` social touch fixes, spread into the chain's
   * `touch` parameters with the partner's region as the target: a hand held on
   * the partner for 2 s after the reach; condolence, reassurance.
   */
  export const SOCIAL_COMFORT: IAutoMovieMotionHumanTouch.ITouchEffectorKindHoldPreset =
    AutoMovieMotionHumanTouchRows.SOCIAL_COMFORT;

  /**
   * The values the `firmPress` social touch fixes, spread into the chain's
   * `touch` parameters with the partner's region as the target: a firm, slow
   * press of the palm, 0.4 s and held 1.2 s; steadying, emphasis.
   */
  export const SOCIAL_FIRM_PRESS: IAutoMovieMotionHumanTouch.ITouchEffectorKindMannerPreset =
    AutoMovieMotionHumanTouchRows.SOCIAL_FIRM_PRESS;

  /**
   * The values the `danceHold` partner touch fixes, spread into the chain's
   * `touch` parameters: the follower's left palm laid on the leader, once both
   * stand, and held 1.5 s. The composition gives the leader's region, such as
   * the near shoulder in a promenade. A hold kept while both walk is not staged
   * by it.
   */
  export const PARTNER_DANCE_HOLD: IAutoMovieMotionHumanTouch.ITouchEffectorKindHoldHandPreset =
    AutoMovieMotionHumanTouchRows.PARTNER_DANCE_HOLD;
}

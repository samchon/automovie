import { AutoMovieMotionHumanTouchLaws } from "./internal/AutoMovieMotionHumanTouchLaws";
import { AutoMovieMotionHumanTouchRows } from "./internal/AutoMovieMotionHumanTouchRows";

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
 * - `touchEffectors`: The parts of the hand a touch lays on its region
 *   (`touch.With`) and each one's effector (`touch.EFFECTORS`).
 * - `touchSite`: Where on a region a touch lands: a region is a patch of skin,
 *   not one point, so a touch names a place on it.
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
 * - `AutoMovieMotionHumanTouchEffector`: What touches in a touch: a hand surface,
 *   or the tip of a tool the hand holds, stated in the hand's anatomical axes
 *   (where the fingers point, where the palm faces and where the thumb points
 *   at rest) as shares of the hand's length, so a held cup's rim or a spoon's
 *   bowl is placed on the mouth without a prop.
 * - `AutoMovieMotionHumanTouchForm`: The kinds of a touch and how each moves in
 *   the region's surface frame: the social touch gestures of Jung et al. 2017,
 *   each a lift off the surface, a travel along it or neither.
 * - `AutoMovieMotionHumanTouchLaid`: An effector laid on a region at rest, before
 *   any stroke moves it: the arm goal that lays it, what its two directions lie
 *   on by the touch's lay, the elbow's hint for that goal, the arm solved there
 *   as the reference every second of a stroke is held to, and the elbow settled
 *   with a hand that meets its place end on.
 * - `AutoMovieMotionHumanTouchPath`: The direction a hand lies on a surface
 *   region when the arm chooses it (`lay`), and the direction a hand that
 *   continues its forearm points at a place (`reach`).
 * - `AutoMovieMotionHumanTouchStance`: What the body behind the arm does so a
 *   hand reaches a region its arm alone does not: the shoulder girdle lifted
 *   and a rise onto the toes for a region above the shoulder, then a lean from
 *   the hips for what is still beyond the arm.
 * - `AutoMovieMotionHumanTouchUpright`: How a held vessel is turned about its own
 *   upright axis at a region, so the arm that brings it there keeps it upright,
 *   and how far it is leaned.
 * - `AutoMovieMotionHumanTouchDrink`: How far a vessel is leaned toward the face
 *   at the lips, and turned there, so the arm that brings it holds it as a
 *   person drinks: the least lean, in `LEAN_STEP` degrees up to `LEAN`, whose
 *   fitted arm drinks with the vessel where it was asked
 *   (`AutoMovieMotionHumanDrinkingArm.drinks`, its reached axis within a
 *   `LEAN_STEP` of the asked one), with the facing
 *   (`AutoMovieMotionHumanTouchUpright`) whose hand meets the vessel's axis
 *   best, or for a vessel held by the grasp it was taken up by, the lean alone
 *   (`held`).
 * - `SeatedReach`: A seated reach with the trunk below the arm in task priority:
 *   the hand's target first, and when the arm alone falls short, a lean of the
 *   trunk forward, which the seat bears: the hips flex the trunk over the seat
 *   and the spine's three joints flex above them, each within the flexion room
 *   its range leaves.
 * - `clasp`: Hold on with the hands (`IAutoMovieMotionHumanClasp`): the entry
 *   posture carried by its own carrier's contact, or standing where it is,
 *   while each named hand reaches its hold over `REACH` and follows it: a
 *   partner's displayed bone or another prop's moving contact.
 * - `drape`: A limp body laid across a saddle (`IAutoMovieMotionHumanDrape`):
 *   face down over the seat, folded at the hips as far as they go, the trunk,
 *   arms and head hanging down one side and the legs down the other, resting
 *   where its centre of mass lies over the seat; laid there from the entry over
 *   `lay` and carried by the contact.
 * - `Social`: Things two people do together or to each other in company, as rows
 *   of shipped actions and as mutual records over them
 *   (`AutoMovieMotionHumanChain.mutual`).
 * - `Partner`: Things two people do as partners in sport and dance, each a row of
 *   a law whose roles share a stated instant or a meeting.
 * - `Rows`: The contact strokes as rows: each kind of `touch` under a name of its
 *   own, the site, the effector, the side and the target open, so one row
 *   serves every site.
 *
 * A member here is the shipped law, preset or row itself, bound to its owner by
 * `typeof` and never wrapped, so its parameters, units, frames and refusals are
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
  export import touch = AutoMovieMotionHumanTouchLaws.touch;

  /**
   * A high five, a low five or a fist bump between two standing partners: both
   * bring one hand to one shared point and meet there at one shared instant. It
   * is the law behind the chain's `highFive`.
   *
   * The meeting height is the mean of the two crown heights for a high five, of
   * the waists for a low five and of the chests for a fist bump.
   */
  export import highFive = AutoMovieMotionHumanTouchLaws.highFive;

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
  export import legTouch = AutoMovieMotionHumanTouchLaws.legTouch;

  /**
   * A target's region as a frame: the point touched and its outward normal, for
   * a person's region, a prop's point or one of the performer's own regions at
   * a given film second.
   */
  export import region = AutoMovieMotionHumanTouchLaws.region;

  /**
   * A touch planned as one arm trajectory with the fingers on the same clock:
   * the reach from the entry pose, the hold on the region from `ready` to
   * `relax`, and the return, clear of the body all the way. Between
   * `strokeStart` and `strokeEnd` the hand lifts off the surface and travels
   * along it as the touch's kind asks.
   */
  export import touchPrimitive = AutoMovieMotionHumanTouchLaws.touchPrimitive;

  /**
   * How far a touch's arm has come from its entry pose to its goal at a given
   * second, as a share in [0, 1]: it rises from `start` to `ready` and falls
   * from `relax` to `end`.
   */
  export import share = AutoMovieMotionHumanTouchLaws.share;

  /**
   * The share of a carry's progress over which a vessel leaned toward the face
   * tips toward it at the end, and over which it is righted at the start of the
   * way back, as a drinker tips a glass at the lips.
   */
  export import TIP = AutoMovieMotionHumanTouchLaws.TIP;

  /**
   * The goal a touch's arm is carried toward at each second: the effector laid
   * on the region, lifted off it and moved along it by the stroke between
   * `strokeStart` and `strokeEnd`, and held off it by the share of the carry
   * still to go. A second hand on the same held tool reads the same goal. A
   * `count` that is not a positive whole number is refused.
   */
  export import goal = AutoMovieMotionHumanTouchLaws.goal;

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
  export import headRest = AutoMovieMotionHumanTouchLaws.headRest;

  /**
   * Lean back against a seated partner's back. Each partner leans its trunk
   * back from the hips by the least angle that brings its upper back to the
   * plane halfway between them, so the two backs rest a skin's thickness apart
   * and neither presses into the other; the head stays upright.
   */
  export import backToBack = AutoMovieMotionHumanTouchLaws.backToBack;

  /**
   * Sit on a seated partner's lap: the sitting law sits the body onto the
   * partner's thighs as onto a seat facing from the partner's hips to knees,
   * bearing half on each thigh. A lap higher than a seat the sitter can reach
   * is got onto as a high seat, the feet hanging; a partner whose thighs are
   * not near level is refused.
   */
  export import sitOnLap = AutoMovieMotionHumanTouchLaws.sitOnLap;

  /**
   * Embrace a partner from behind: the chest is laid on the partner's upper
   * back by the least forward lean, then the knees sink, the body leans aside
   * and the head turns and flexes so the chin comes nearest the top of the
   * partner's shoulder.
   */
  export import embraceFromBehind = AutoMovieMotionHumanTouchLaws.embraceFromBehind;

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
   * What touches in a touch: a part of the hand, or the tip of a tool the hand
   * holds, stated in the hand's own axes as shares of the hand's length, so a
   * held cup's rim or a spoon's bowl can be placed on the mouth.
   */
  export import AutoMovieMotionHumanTouchEffector = AutoMovieMotionHumanTouchRows.AutoMovieMotionHumanTouchEffector;

  /**
   * The kinds of touch and how each moves on the region's surface (after Jung
   * et al. 2017): a lift off the surface (a tap, a pat), a travel along it (a
   * stroke, a rub, a scratch) or neither (a press, a squeeze, a hold), with
   * each repetition's length and the fingers' curl. A stroke peaks at 5 cm/s,
   * the pleasant-touch speed (Loken et al. 2009).
   */
  export import AutoMovieMotionHumanTouchForm = AutoMovieMotionHumanTouchRows.AutoMovieMotionHumanTouchForm;

  /**
   * An effector laid on a region at rest, before any stroke moves it: the arm
   * goal that lays it, the elbow's direction for that goal and the arm solved
   * there, which every second of a stroke is held to.
   */
  export import AutoMovieMotionHumanTouchLaid = AutoMovieMotionHumanTouchRows.AutoMovieMotionHumanTouchLaid;

  /**
   * The direction a hand lies on a surface region when the arm chooses it
   * (`lay`), and the direction a hand that continues its forearm points at a
   * place (`reach`).
   */
  export import AutoMovieMotionHumanTouchPath = AutoMovieMotionHumanTouchRows.AutoMovieMotionHumanTouchPath;

  /**
   * What the body behind the arm does so the hand reaches a region the arm
   * alone cannot: the shoulder lifts and the heels rise for a region above the
   * shoulder, then the body leans from the hips for what is still beyond reach,
   * each by the least angle that brings the wrist within reach.
   */
  export import AutoMovieMotionHumanTouchStance = AutoMovieMotionHumanTouchRows.AutoMovieMotionHumanTouchStance;

  /**
   * How a held vessel is turned about its own upright axis at a region so the
   * arm that brings it there can keep it upright, and how far it leans when the
   * forearm and wrist cannot. Candidate turns are tried on the posture, and the
   * one whose hand keeps the vessel nearest upright is kept.
   */
  export import AutoMovieMotionHumanTouchUpright = AutoMovieMotionHumanTouchRows.AutoMovieMotionHumanTouchUpright;

  /**
   * How far a vessel is leaned toward the face at the lips, and how it is
   * turned there, so the arm that brings it holds it as a person drinks: the
   * least lean whose fitted arm still drinks with the vessel where it was
   * asked.
   */
  export import AutoMovieMotionHumanTouchDrink = AutoMovieMotionHumanTouchRows.AutoMovieMotionHumanTouchDrink;

  /**
   * The parts of the hand a touch can lay on its region, and each one's
   * effector.
   */
  export import touchEffectors = AutoMovieMotionHumanTouchLaws.touchEffectors;

  /**
   * Where on a region a touch lands. A region is a patch of skin, not one
   * point, so a touch names a place on it: stated by the author, drawn by the
   * seed or chosen by a rule. A place is an offset in the region's surface,
   * `up` toward the head and `out` to the right of someone facing the surface.
   */
  export import touchSite = AutoMovieMotionHumanTouchLaws.touchSite;

  /**
   * A seated reach: the hand's target comes first, and when the arm alone falls
   * short the trunk leans forward over the seat, the hips and the spine's
   * joints sharing the lean within their ranges (Chan and Dubey 1995).
   */
  export import SeatedReach = AutoMovieMotionHumanTouchRows.HumanSeatedReach;

  /**
   * Hold on with the hands (`IAutoMovieMotionHumanClasp`): each named hand
   * reaches its hold and follows it, a partner's bone or another prop's moving
   * contact, while the body keeps its entry posture. Register it in the
   * performance's `laws` to use it; the author gives `seconds`.
   */
  export import clasp = AutoMovieMotionHumanTouchRows.HumanClasp;

  /**
   * A limp body laid face down across a saddle (`IAutoMovieMotionHumanDrape`):
   * folded at the hips over the seat, the trunk, arms and head hanging down one
   * side and the legs down the other, poised with its centre of mass over the
   * seat, reached from the entry over `lay` and then carried by the saddle for
   * `duration`. Register it in the performance's `laws` to use it.
   */
  export import drape = AutoMovieMotionHumanTouchRows.HumanDrape;

  /**
   * Things two people do together or to each other in company, as laws to
   * register in the performance's `laws` and as mutual records for
   * `AutoMovieMotionHumanChain.mutual`.
   */
  export import Social = AutoMovieMotionHumanTouchRows.HumanSocial;

  /**
   * Things two people do as partners in sport and dance, as laws to register in
   * the performance's `laws`; the two roles share a stated instant or a
   * meeting.
   */
  export import Partner = AutoMovieMotionHumanTouchRows.HumanPartner;

  /**
   * The touches under names of their own (`touchTap`, `touchPat` and the
   * others), as laws to register in the performance's `laws`. Each fixes the
   * kind of `touch` and leaves the site, effector, side and target open, so it
   * fits any body and is refused and checked as `touch` is.
   */
  export import Rows = AutoMovieMotionHumanTouchRows.HumanTouchRows;

  /**
   * The values the `touchTap` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `tap`, 3 taps of 0.3 s then 0.4 s on the
   * place, 1.3 s after the reach; a light, attention-getting touch on a
   * shoulder or an arm. `count` and `hold` given beside them override theirs.
   */
  export import TAP = AutoMovieMotionHumanTouchRows.TAP;

  /**
   * The values the `touchPat` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `pat`, 3 pats of 0.4 s then 0.4 s, 1.6 s
   * after the reach; comfort, praise, a friendly pat. `count` and `hold` given
   * beside them override theirs.
   */
  export import PAT = AutoMovieMotionHumanTouchRows.PAT;

  /**
   * The values the `touchStroke` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `stroke`, one stroke peaking at 5 cm/s,
   * about 5 s for a 0.2 m hand, then 0.4 s; a caress, soothing. `count` and
   * `hold` given beside them override theirs.
   */
  export import STROKE = AutoMovieMotionHumanTouchRows.STROKE;

  /**
   * The values the `touchRub` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `rub`, 3 rubs of 0.5 s then 0.4 s, 1.9 s
   * after the reach; warming or soothing a shoulder or a back. `count` and
   * `hold` given beside them override theirs.
   */
  export import RUB = AutoMovieMotionHumanTouchRows.RUB;

  /**
   * The values the `touchPress` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `press`, one press of 0.4 s held 1.2 s,
   * 1.6 s after the reach; a firm, steadying touch. `count` and `hold` given
   * beside them override theirs.
   */
  export import PRESS = AutoMovieMotionHumanTouchRows.PRESS;

  /**
   * The values the `touchSqueeze` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `squeeze`, one squeeze of 0.4 s with the
   * fingers curled 20 degrees, held 1.2 s; reassurance, a grip on an arm or a
   * hand. `count` and `hold` given beside them override theirs.
   */
  export import SQUEEZE = AutoMovieMotionHumanTouchRows.SQUEEZE;

  /**
   * The values the `touchHold` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `hold`, one placement of 0.4 s held 1.2
   * s, 1.6 s after the reach; a hand laid on a shoulder or an arm. `count` and
   * `hold` given beside them override theirs.
   */
  export import HOLD = AutoMovieMotionHumanTouchRows.HOLD;

  /**
   * The values the `touchScratch` touch fixes, spread into the chain's `touch`
   * parameters beside the target: kind `scratch`, 3 scratches of 0.2 s with
   * curled fingers then 0.4 s, 1.0 s after the reach; scratching an itch on the
   * head or an arm. `count` and `hold` given beside them override theirs.
   */
  export import SCRATCH = AutoMovieMotionHumanTouchRows.SCRATCH;

  /**
   * The values the `salute` emblem fixes on `touch`, spread into the chain's
   * `touch` parameters: the military hand salute, the forefinger's end at the
   * right brow, the hand in line with the forearm and the upper arm level (US
   * Army TC 3-21.5).
   */
  export import EMBLEM_SALUTE = AutoMovieMotionHumanTouchRows.EMBLEM_SALUTE;

  /**
   * The values the `handOnHeart` emblem fixes on `touch`, spread into the
   * chain's `touch` parameters: the right palm laid on the left chest.
   */
  export import EMBLEM_HAND_ON_HEART = AutoMovieMotionHumanTouchRows.EMBLEM_HAND_ON_HEART;

  /**
   * The values the `blownKissSend` emblem fixes on `touch`, spread into the
   * chain's `touch` parameters: the send of a blown kiss, performed after
   * `blownKiss`, the open hand swept forward from the lips palm up and held a
   * moment at shoulder height, scaled to the performer's stature.
   */
  export import EMBLEM_BLOWN_KISS_SEND = AutoMovieMotionHumanTouchRows.EMBLEM_BLOWN_KISS_SEND;

  /**
   * The values the `coverMouth` emblem fixes on `touch`, spread into the
   * chain's `touch` parameters: a hand over the mouth, as at a gasp or a yawn.
   */
  export import EMBLEM_COVER_MOUTH = AutoMovieMotionHumanTouchRows.EMBLEM_COVER_MOUTH;

  /**
   * The values the `coverEars` emblem fixes on `touch`, spread into the chain's
   * `touch` parameters: both hands over the ears.
   */
  export import EMBLEM_COVER_EARS = AutoMovieMotionHumanTouchRows.EMBLEM_COVER_EARS;

  /**
   * The values the `shoulderPat` social touch fixes, spread into the chain's
   * `touch` parameters with the partner's shoulder as the target: two pats of
   * 0.4 s then 0.4 s, 1.2 s after the reach; encouragement, praise.
   */
  export import SOCIAL_SHOULDER_PAT = AutoMovieMotionHumanTouchRows.SOCIAL_SHOULDER_PAT;

  /**
   * The values the `comfort` social touch fixes, spread into the chain's
   * `touch` parameters with the partner's region as the target: a hand held on
   * the partner for 2 s after the reach; condolence, reassurance.
   */
  export import SOCIAL_COMFORT = AutoMovieMotionHumanTouchRows.SOCIAL_COMFORT;

  /**
   * The values the `firmPress` social touch fixes, spread into the chain's
   * `touch` parameters with the partner's region as the target: a firm, slow
   * press of the palm, 0.4 s and held 1.2 s; steadying, emphasis.
   */
  export import SOCIAL_FIRM_PRESS = AutoMovieMotionHumanTouchRows.SOCIAL_FIRM_PRESS;

  /**
   * The values the `danceHold` partner touch fixes, spread into the chain's
   * `touch` parameters: the follower's left palm laid on the leader, once both
   * stand, and held 1.5 s. The composition gives the leader's region, such as
   * the near shoulder in a promenade. A hold kept while both walk is not staged
   * by it.
   */
  export import PARTNER_DANCE_HOLD = AutoMovieMotionHumanTouchRows.PARTNER_DANCE_HOLD;
}

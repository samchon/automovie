import { AutoMovieMotionHumanOperateHelpers } from "./internal/AutoMovieMotionHumanOperateHelpers";
import { AutoMovieMotionHumanOperateLaws } from "./internal/AutoMovieMotionHumanOperateLaws";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanButton,
  IAutoMovieMotionHumanHeldWork,
  IAutoMovieMotionHumanHoldHandles,
  IAutoMovieMotionHumanHookSet,
  IAutoMovieMotionHumanLongTool,
  IAutoMovieMotionHumanManipulate,
  IAutoMovieMotionHumanManipulateFacing,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionHumanSwipeTouchscreen,
  IAutoMovieMotionHumanThrowPottery,
  IAutoMovieMotionHumanTypeText,
  IAutoMovieMotionHumanUseTool,
  IAutoMovieMotionHumanWipe,
  IAutoMovieMotionHumanWrite,
  IAutoMovieMotionHumanZip,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Working an object or a device by hand: a control, a pour, a tool, writing or
 * typing, and pushing or pulling a load.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `operate`: Operating an articulated thing with one hand while standing:
 *   pressing a button along its axis, turning a knob about its axis, pulling or
 *   pushing a drawer along its slide, or swinging a hinged door by its handle.
 * - `pour`: A registered, stationary-base pour.
 * - `manipulate`: A keyed contact sequence: digits of one hand or both pressing
 *   sites of a prop one after another, timed by the caller or by skill.
 * - `workHeld`: Work a prop the hand already holds without letting go: the
 *   fingers drive its articulations (scissor blades closed by their rings, a
 *   folding knife's blade swung open on its pivot, a chopstick pinched), the
 *   hand may first carry it to a place in the performer's floor frame (a tray
 *   on the palm at shoulder height, an umbrella over the head, kept level when
 *   asked), and the prop may take another prop onto one of its sockets at the
 *   end (a morsel pinched between chopstick tips).
 * - `useTool`: Working with a one-handed tool held in the hand, in cycles over a
 *   work point while standing: hammering, sawing, stirring or turning a
 *   screwdriver.
 * - `longTool`: Work with a long tool in two hands, standing, in cycles at a work
 *   point (`IAutoMovieMotionHumanLongTool`): the trailing hand holds the tool
 *   rigid near the shaft's end, so the face is a fixed offset in that hand's
 *   frame (`motionHumanHeld`), and each instant of the stroke
 *   (`LongToolStroke`) gives the tool's line, its face's facing and the
 *   trailing grip in the world, the hand turned the least that lays the held
 *   tool on them; the lead hand closes on the tool's line at the stroke's slide
 *   from the trailing grip, palm toward it from the body's side.
 * - `typeText`: Typing a text on a keyboard from the posture the performer is in
 *   (seated at a desk, or standing at a counter), pressing each key with an
 *   index fingertip.
 * - `wipe`: Wiping a table, counter or other level surface with the flat palm in
 *   circles, standing before it: a household task that the composed laws
 *   lacked, the palm's circling stroke on a work surface.
 * - `pushPull`: A heavy load that is not carried moved by its two handles: a
 *   crate, a wardrobe or a car pushed ahead walking forward, pulled toward the
 *   body walking backward, or a sack dragged behind walking forward; or pushed
 *   and pulled at and not moved at all, the scene where force is shown and
 *   nothing moves.
 * - `pushSled`: A pushed load's handles held in both hands through a walk: a sled
 *   push.
 * - `throwPottery`: Draw up a clay wall on a turning wheel with both hands.
 * - `swipeTouchscreen`: One fingertip reaches a named touchscreen, swipes in its
 *   local X direction and withdraws.
 * - `write`: Move the working point of a held tool along an authored planar
 *   stroke.
 * - `button`: Brace a fixed garment's rim with the index finger while the
 *   opposite thumb pushes its button through the opening.
 * - `zip`: Brace a supported pouch and pinch its slider tab through a straight
 *   stroke.
 * - `hookSet`: Set the hook.
 * - `holdHandles`: Keep both of a walker's hands on a moving implement's two
 *   handles, as a ploughman holds a walking plough.
 * - `manipulateFacing`: The rotation one hand keeps through a keyed contact
 *   sequence (`manipulate`): the fingers toward the hand's first site from the
 *   body's root, laid across the site's normal, and the palm against the
 *   normal.
 * - `manipulateFingering`: The digits of a keyed contact sequence (`manipulate`):
 *   each contact's own digit, or the Viterbi path over the five digits of its
 *   hand that minimizes the travel of the limiting part over each stroke,
 *   accounting for the lift and descent of a reused digit.
 * - `manipulateReach`: Where the wrist stands for one press of a keyed contact
 *   sequence (`manipulate`): the hand turned as the act keeps it, the pressing
 *   digit straight, its tip over the site at typing's hover height
 *   (`typeText.HOVER`) and advanced along the digit by as much as its swing
 *   down to the key's bottom shortens its reach.
 * - `manipulateShape`: The hand's shape while one digit presses in a keyed
 *   contact sequence (`manipulate`): that digit straight, as the flat hand
 *   holds it, for its inverse kinematics to take down to its key.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `LongToolStroke`: The path of a long tool through one stroke, as a function
 *   of the stroke's share: the trailing grip, the tool's line from that grip
 *   toward its face, the face's facing, the lead hand's slide along the line
 *   from the trailing grip, and how far the stroke reaches toward the work (for
 *   the trunk's bow).
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanOperate} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanOperate {
  /**
   * Operating an articulated thing with one hand while standing: pressing a
   * button along its axis, turning a knob about its axis, pulling or pushing a
   * drawer along its slide, or swinging a hinged door by its handle. It is the
   * law behind the chain's `operate`.
   *
   * The hand stays on the thing's moving part, and the part moves as its
   * mechanism allows.
   */
  export const operate: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanOperate.IParams> =
    AutoMovieMotionHumanOperateLaws.operate;

  /**
   * Transfers liquid from a held vessel into a fixed recipient while standing.
   *
   * Register this law in the performance's `laws` and append it with
   * `registered(pour.name, params)`. The performer enters on both feet and
   * already holds the upright source in `hand` (the right hand by default).
   * Give the source a `lip` ledge and the recipient a `mouth` socket and a
   * `lip` ledge 5 to 150 mm from the mouth centre. The recipient must be
   * upright and stationary.
   *
   * Author the tilt (35 to 90 degrees from upright), the gap (0.04 to 0.18 m
   * above the mouth), five stage lengths (0.2 to 3 s each, at most 10 s after
   * scaling), and liquid volumes in millilitres. Playback tempo scales all five
   * stages together. Seed and skill leave the authored tilt, gap and transfer
   * volume fixed. The grip is kept from approach to retreat. `flowStart` is
   * decisive and `flowEnd` ends the transfer. Use `pour.liquid` to read the
   * balance at an action-relative second.
   *
   * A `parameter` refusal reports a stage, tilt, gap or transfer amount outside
   * the stated bounds. A `base` refusal means the performer must stand on both
   * feet. An `affordance` refusal on `source` or `target` identifies the vessel
   * or grip to correct. A `reach` refusal means the vessels must be placed
   * nearer or the performer repositioned before pouring.
   */
  export const pour: typeof AutoMovieMotionHumanOperateLaws.pour =
    AutoMovieMotionHumanOperateLaws.pour;

  /**
   * A keyed contact sequence: the digits of one hand or both pressing sites of
   * a prop one after another, timed by the author or by skill. Typing, a
   * piano's keys, a guitar's frets, a phone's keypad and a dial all take this
   * form.
   *
   * Each site is one of the prop's contacts, whose `+Y` is the site's outward
   * normal. A contact names its digit or leaves the choice of finger to the
   * law.
   */
  export const manipulate: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanManipulate.IParams> =
    AutoMovieMotionHumanOperateLaws.manipulate;

  /**
   * Work a prop the hand already holds without letting go: the fingers drive
   * its articulations (scissor blades closed by their rings, a folding knife's
   * blade swung open, a chopstick pinched). The hand may first carry the prop
   * to a place, such as a tray at shoulder height or an umbrella over the head,
   * and the prop may take another prop onto one of its sockets at the end.
   */
  export const workHeld: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHeldWork.IParams> =
    AutoMovieMotionHumanOperateLaws.workHeld;

  /**
   * Working with a one-handed tool in cycles over a work point while standing:
   * hammering, sawing, stirring or turning a screwdriver. It is the law behind
   * the chain's `useTool`.
   *
   * The tool is the prop the hand already holds; its `face` contact is the
   * working point, and its line runs from its `grip` to its `face`. Use
   * `AutoMovieMotionHumanTool.cycles` to plan this work in a new law.
   */
  export const useTool: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanUseTool.IParams> =
    AutoMovieMotionHumanOperateLaws.useTool;

  /**
   * Working with a long tool in two hands, standing, in cycles at a work point
   * (`IAutoMovieMotionHumanLongTool`): the trailing hand holds the tool near
   * the shaft's end and the lead hand closes on the shaft further along, so a
   * swung stroke (a chop, a side swing) or a straight one meets the work. Use
   * `AutoMovieMotionHumanTool.twoHanded` to plan this work in a new law.
   */
  export const longTool: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLongTool.IParams> =
    AutoMovieMotionHumanOperateLaws.longTool;

  /**
   * Typing a text on a keyboard from the posture the performer is in (seated at
   * a desk or standing at a counter), pressing each key with an index
   * fingertip. It is the law behind the chain's `typeText`.
   *
   * The keyboard's `homeRow` contact places the keys, its `keys` contact must
   * span the letter rows, and the typist faces it from its `+Z` side.
   */
  export const typeText: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanTypeText.IParams> =
    AutoMovieMotionHumanOperateLaws.typeText;

  /**
   * Wipes a level surface with the flat palm in circles while standing.
   *
   * Give the patch's centre on the surface as `on`. `hand` defaults to the
   * right. `count` must be a whole number of at least one, defaulting to
   * `wipe.count` (three). The radius starts at `wipe.radiusShare` of the
   * forearm's length (one quarter). Skill and seed vary the radius through
   * `trace.amplitude`, with less scatter at higher skill. The palm stays on the
   * surface from `ready` (`strokeStart`) to `relax` (`strokeEnd`). An optional
   * balance shift uses those same instants unless `balance` names other events
   * of this wipe.
   *
   * A `parameter` refusal on `count` or a balance bound asks for a whole count
   * or an event of this wipe. A `reach` refusal means the surface must be
   * nearer. The preferred working height is 200 to 250 mm below the elbow (Li,
   * Chang and Zhang 2024, Sensors 24:7056).
   */
  export const wipe: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWipe.IParams> =
    AutoMovieMotionHumanOperateLaws.wipe;

  /**
   * Moving a heavy load that is not carried by its two handles: a crate or a
   * wardrobe pushed ahead walking forward, pulled walking backward, or a sack
   * dragged behind; or pushed and pulled without moving it, a scene where force
   * is shown and nothing moves. It is the law behind the chain's `pushPull`.
   */
  export const pushPull: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPushPull.IParams> =
    AutoMovieMotionHumanOperateLaws.pushPull;

  /**
   * A pushed load's handles held in both hands through a walk, as in a sled
   * push: the trunk leans into the load, the hands close on the handles and are
   * carried with the chest at the handles' height, and the body walks to `to`
   * slowly with no arm swing while the load stays on the floor.
   */
  export import pushSled = AutoMovieMotionHumanOperateLaws.pushSled;

  /**
   * Drawing up a clay wall on a turning wheel with both hands: the right palm
   * on the wall's `outside` face and the left on its `inside` face, both rising
   * with the wall as the wheel's `raise` slider lifts by `rise` over `seconds`.
   * Register it in the performance's `laws` as `throwPottery`.
   */
  export const throwPottery: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanThrowPottery.IParams> =
    AutoMovieMotionHumanOperateHelpers.throwPottery;

  /**
   * One fingertip reaches a named touchscreen, swipes along the screen's local
   * X direction and withdraws. `strokeStart` is touch-in and `strokeEnd` (also
   * `relax`) touch-out. The stroke takes 285.1 ms by default, the measured mean
   * of Jeong and Liu (2017).
   */
  export const swipeTouchscreen: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSwipeTouchscreen> =
    AutoMovieMotionHumanOperateHelpers.swipeTouchscreen;

  /**
   * Move the working point of a held tool along an authored planar stroke, such
   * as a pen's tip on a page. Take the tool in its writing orientation first,
   * register the law and append it with `registered("write", params)`. The
   * surface must belong to a fixed rigid prop.
   */
  export const write: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWrite> =
    AutoMovieMotionHumanOperateHelpers.write;

  /**
   * Fastening a button: the index finger braces a fixed garment's edge while
   * the opposite thumb pushes the button through its opening. Register it in
   * the performance's `laws` as `button`. The closure is modelled as a rigid
   * slider, without cloth.
   */
  export const button: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanButton> =
    AutoMovieMotionHumanOperateHelpers.button;

  /**
   * Closing a zip: one hand braces a supported pouch while the other pinches
   * the slider tab and draws it in one straight stroke along the chain.
   */
  export const zip: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanZip> =
    AutoMovieMotionHumanOperateHelpers.zip;

  /**
   * Sets a fishing hook by turning the held rod about the holding arm's elbow.
   * Give an `angle` from 0 to 90 degrees and a `duration` of at least 0.001 s.
   * The authored lift names `set` at its end and `relax` after the 0.3 s hold.
   * Skill and seed do not change the lift. Take the rod first for a `prop`
   * refusal, or reduce the angle for a `reach` refusal.
   */
  export const hookSet: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHookSet> =
    AutoMovieMotionHumanOperateHelpers.hookSet;

  /**
   * Keeping both of a walker's hands on a moving implement's two handles, as a
   * ploughman holds a walking plough. Perform it over a walk: the walk owns the
   * steps, and each hand grips its moving handle over the first `transition`
   * seconds and lets go over the last.
   */
  export const holdHandles: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHoldHandles> =
    AutoMovieMotionHumanOperateHelpers.holdHandles;

  /**
   * The path of a long tool through one stroke, as a function of the stroke's
   * share: the trailing grip, the tool's line, the face's facing, the lead
   * hand's place along the line, and how far the stroke reaches toward the
   * work. A swung stroke turns the line in one plane so the face arrives along
   * the stroke's direction.
   */
  export import LongToolStroke = AutoMovieMotionHumanOperateHelpers.LongToolStroke;

  /**
   * The rotation one hand keeps through a keyed contact sequence: the fingers
   * toward the first site, laid across the site's normal, and the palm against
   * it.
   */
  export const manipulateFacing: (
    hold: IAutoMovieMotionHumanPosture,
    presses: readonly IAutoMovieMotionHumanManipulateFacing.ISite[],
    side: AutoMovieHumanSide,
  ) => IAutoMovieQuaternion =
    AutoMovieMotionHumanOperateHelpers.manipulateFacing;

  /**
   * The digits of a keyed contact sequence: each contact's named digit, or the
   * assignment over the hand's five digits that minimises the wrist's travel
   * between presses.
   */
  export const manipulateFingering: (
    body: IAutoMovieMotionHumanBody,
    contacts: readonly IAutoMovieMotionHumanManipulate.IContactAt[],
    sides: readonly AutoMovieHumanSide[],
    rotation: Readonly<Record<AutoMovieHumanSide, IAutoMovieQuaternion>>,
  ) => IAutoMovieMotionHumanManipulate.Finger[] =
    AutoMovieMotionHumanOperateHelpers.manipulateFingering;

  /**
   * Where the wrist stands for one press of a keyed contact sequence: the hand
   * turned as the sequence keeps it, the pressing digit straight and its tip
   * over the site at typing's hover height, advanced so the digit's swing down
   * reaches the key's bottom.
   */
  export const manipulateReach: (
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    digit: string,
    site: IAutoMovieVector3,
    normal: IAutoMovieVector3,
    depth: number,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieVector3 = AutoMovieMotionHumanOperateHelpers.manipulateReach;

  /**
   * The hand's shape while one digit presses in a keyed contact sequence: the
   * pressing digit straight, and each other digit relaxed where it clears the
   * key plane, or lifted where it does not.
   */
  export import manipulateShape = AutoMovieMotionHumanOperateHelpers.manipulateShape;
}

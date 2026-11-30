import { AutoMovieMotionHumanOperateHelpers } from "./internal/AutoMovieMotionHumanOperateHelpers";
import { AutoMovieMotionHumanOperateLaws } from "./internal/AutoMovieMotionHumanOperateLaws";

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
 * - `pushPullLean`: How far the trunk leans when a load is pushed, pulled or
 *   dragged by its handles, by the load's declared level and the handles'
 *   height.
 * - `operateDrive`: The part an operation moves on a prop that articulates, and
 *   the drive the operation publishes for it: the hand and the part follow one
 *   function of the stroke's progress, the prop posed at the articulation's
 *   travel there.
 * - `operateInsert`: Inserting a held prop along a socket's axis: a rammer down a
 *   bore, a sword into its scabbard, a magazine into its well, an arrow back
 *   into a quiver, a key into a lock.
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
 * - `composeHumanToolWork`: One-handed tool work from a working base composed
 *   from shipped actions: kneeling or crouching at floor level, seated at a
 *   bench, or standing.
 *
 * Lexicon rows and tables, the shipped data the laws and the chain read:
 *
 * - `LongToolStroke`: The path of a long tool through one stroke, as a function
 *   of the stroke's share: the trailing grip, the tool's line from that grip
 *   toward its face, the face's facing, the lead hand's slide along the line
 *   from the trailing grip, and how far the stroke reaches toward the work (for
 *   the trunk's bow).
 * - `Manipulate`: Keyed contact sequences: the digits pressing the sites of a
 *   prop one after another, each a row of `manipulate`.
 * - `ToolRows`: The tool strokes as rows: each tool of `useTool` under a name of
 *   its own, the held prop, the work site, the hand, the cycles and the manner
 *   open.
 *
 * A member here is the shipped law, preset or row itself, bound to its owner by
 * `typeof` and never wrapped, so its parameters, units, frames and refusals are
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
  export import operate = AutoMovieMotionHumanOperateLaws.operate;

  /**
   * A pour from a standing position: the held source is brought above a fixed
   * recipient, tipped about its rim, kept while the liquid flows, righted and
   * withdrawn. Register it in the performance's `laws` and append it with
   * `registered(pour.name, params)`. The `flowStart` and `flowEnd` events bound
   * the transfer.
   */
  export import pour = AutoMovieMotionHumanOperateLaws.pour;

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
  export import manipulate = AutoMovieMotionHumanOperateLaws.manipulate;

  /**
   * Work a prop the hand already holds without letting go: the fingers drive
   * its articulations (scissor blades closed by their rings, a folding knife's
   * blade swung open, a chopstick pinched). The hand may first carry the prop
   * to a place, such as a tray at shoulder height or an umbrella over the head,
   * and the prop may take another prop onto one of its sockets at the end.
   */
  export import workHeld = AutoMovieMotionHumanOperateLaws.workHeld;

  /**
   * Working with a one-handed tool in cycles over a work point while standing:
   * hammering, sawing, stirring or turning a screwdriver. It is the law behind
   * the chain's `useTool`.
   *
   * The tool is the prop the hand already holds; its `face` contact is the
   * working point, and its line runs from its `grip` to its `face`.
   */
  export import useTool = AutoMovieMotionHumanOperateLaws.useTool;

  /**
   * Working with a long tool in two hands, standing, in cycles at a work point
   * (`IAutoMovieMotionHumanLongTool`): the trailing hand holds the tool near
   * the shaft's end and the lead hand closes on the shaft further along, so a
   * swung stroke (a chop, a side swing) or a straight one meets the work.
   */
  export import longTool = AutoMovieMotionHumanOperateLaws.longTool;

  /**
   * Typing a text on a keyboard from the posture the performer is in (seated at
   * a desk or standing at a counter), pressing each key with an index
   * fingertip. It is the law behind the chain's `typeText`.
   *
   * The keyboard's `homeRow` contact places the keys, its `keys` contact must
   * span the letter rows, and the typist faces it from its `+Z` side.
   */
  export import typeText = AutoMovieMotionHumanOperateLaws.typeText;

  /**
   * Wiping a table, counter or other level surface with the flat palm in
   * circles, standing before it. It is the law behind the chain's `wipe`.
   *
   * The palm circles the patch's centre with a radius of a quarter of the
   * forearm, `count` times, flat on the surface throughout.
   */
  export import wipe = AutoMovieMotionHumanOperateLaws.wipe;

  /**
   * Moving a heavy load that is not carried by its two handles: a crate or a
   * wardrobe pushed ahead walking forward, pulled walking backward, or a sack
   * dragged behind; or pushed and pulled without moving it, a scene where force
   * is shown and nothing moves. It is the law behind the chain's `pushPull`.
   */
  export import pushPull = AutoMovieMotionHumanOperateLaws.pushPull;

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
  export import throwPottery = AutoMovieMotionHumanOperateHelpers.throwPottery;

  /**
   * One fingertip reaches a named touchscreen, swipes along the screen's local
   * X direction and withdraws. `strokeStart` is touch-in and `strokeEnd` (also
   * `relax`) touch-out. The stroke takes 285.1 ms by default, the measured mean
   * of Jeong and Liu (2017).
   */
  export import swipeTouchscreen = AutoMovieMotionHumanOperateHelpers.swipeTouchscreen;

  /**
   * Move the working point of a held tool along an authored planar stroke, such
   * as a pen's tip on a page. Take the tool in its writing orientation first,
   * register the law and append it with `registered("write", params)`. The
   * surface must belong to a fixed rigid prop.
   */
  export import write = AutoMovieMotionHumanOperateHelpers.write;

  /**
   * Fastening a button: the index finger braces a fixed garment's edge while
   * the opposite thumb pushes the button through its opening. Register it in
   * the performance's `laws` as `button`. The closure is modelled as a rigid
   * slider, without cloth.
   */
  export import button = AutoMovieMotionHumanOperateHelpers.button;

  /**
   * Closing a zip: one hand braces a supported pouch while the other pinches
   * the slider tab and draws it in one straight stroke along the chain.
   */
  export import zip = AutoMovieMotionHumanOperateHelpers.zip;

  /**
   * Setting a fishing hook: the hand holding the rod turns it about the grip so
   * the tip rises by the authored angle in the authored time, then holds a
   * beat. A rod not held, a lift outside its allowed range or a time of zero
   * length is refused, and a grip the arm cannot keep is a `reach` refusal.
   */
  export import hookSet = AutoMovieMotionHumanOperateHelpers.hookSet;

  /**
   * Keeping both of a walker's hands on a moving implement's two handles, as a
   * ploughman holds a walking plough. Perform it over a walk: the walk owns the
   * steps, and each hand grips its moving handle over the first `transition`
   * seconds and lets go over the last.
   */
  export import holdHandles = AutoMovieMotionHumanOperateHelpers.holdHandles;

  /**
   * How far the trunk leans when a load is pushed, pulled or dragged by its
   * handles, by the load's declared level and the handles' height, after Lett
   * and McGill (2006). The levels `light` and `moderate` are 45.5 N and 222.5 N
   * of resistance.
   */
  export import pushPullLean = AutoMovieMotionHumanOperateHelpers.pushPullLean;

  /**
   * The part an operation moves on an articulated prop, and the drive the
   * operation publishes for it: the hand and the part follow one function of
   * the stroke's progress, whether the operated contact is the articulation
   * itself (a trigger, a button, a knob) or rides one (a door's lever on its
   * latch on its hinge).
   */
  export import operateDrive = AutoMovieMotionHumanOperateHelpers.operateDrive;

  /**
   * Inserting a held prop along a socket's axis: a rammer down a bore, a sword
   * into its scabbard, a magazine into its well, an arrow into a quiver, a key
   * into a lock. The prop's `tip` starts at the socket's mouth and is pushed in
   * along the axis by `depth`.
   */
  export import operateInsert = AutoMovieMotionHumanOperateHelpers.operateInsert;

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
  export import manipulateFacing = AutoMovieMotionHumanOperateHelpers.manipulateFacing;

  /**
   * The digits of a keyed contact sequence: each contact's named digit, or the
   * assignment over the hand's five digits that minimises the wrist's travel
   * between presses.
   */
  export import manipulateFingering = AutoMovieMotionHumanOperateHelpers.manipulateFingering;

  /**
   * Where the wrist stands for one press of a keyed contact sequence: the hand
   * turned as the sequence keeps it, the pressing digit straight and its tip
   * over the site at typing's hover height, advanced so the digit's swing down
   * reaches the key's bottom.
   */
  export import manipulateReach = AutoMovieMotionHumanOperateHelpers.manipulateReach;

  /**
   * The hand's shape while one digit presses in a keyed contact sequence: the
   * pressing digit straight, and each other digit relaxed where it clears the
   * key plane, or lifted where it does not.
   */
  export import manipulateShape = AutoMovieMotionHumanOperateHelpers.manipulateShape;

  /**
   * Keyed contact sequences under names of their own (typing, a piano, a
   * guitar, a keypad, a dial), as laws to register in the performance's `laws`
   * together with `manipulate` itself. Register the separate `write` law to
   * trace a planar stroke with a held tool.
   */
  export import Manipulate = AutoMovieMotionHumanOperateHelpers.HumanManipulate;

  /**
   * The tool strokes under names of their own, as laws to register in the
   * performance's `laws`. Each fixes the tool of `useTool` and leaves the held
   * prop, the work site, the hand, the cycles and the manner open, so it fits
   * any body and is refused and checked as `useTool` is.
   */
  export import ToolRows = AutoMovieMotionHumanOperateHelpers.HumanToolRows;

  /**
   * One-handed tool work from a working base composed of built-in actions:
   * kneeling or crouching at floor level, seated at a bench, or standing. The
   * base comes first, then the pick-up, then `useTool` cycles, and each is
   * checked as its own action. When the author names no base, the work point's
   * height chooses one.
   */
  export import composeHumanToolWork = AutoMovieMotionHumanOperateHelpers.composeHumanToolWork;
}

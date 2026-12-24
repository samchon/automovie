import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetAimed,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHandSequencePose,
  IAutoMovieMotionHumanHandShape,
  IAutoMovieMotionHumanPartHandClose,
  IAutoMovieMotionHumanPartHandDriveHeld,
  IAutoMovieMotionHumanPartHandFasten,
  IAutoMovieMotionHumanPartHandSeparatingZip,
  IAutoMovieMotionHumanPartHandSequence,
  IAutoMovieMotionHumanPartHandShape,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanPartTyping,
  IAutoMovieMotionHumanPartVoice,
} from "@automovie/interface";

import { EMBLEM_DIGIT_CONTACTS } from "../../../../internal/hand/EMBLEM_DIGIT_CONTACTS";
import { EMBLEM_DIGIT_POSES } from "../../../../internal/hand/EMBLEM_DIGIT_POSES";
import { emblemSequence } from "../../../../internal/hand/emblemSequence";

/**
 * Declares what the fingers do: a shape, a closure, a press or a row of
 * contacts.
 *
 * Each function returns one operation. Bind it as an operand of a composition
 * whose clock names the operation's instants. The compiler finds the joint
 * angles and checks the digits against each other and the object.
 *
 * `shape`, `close`, `press`, `chord`, `sequence` and `driveHeld` move the fingers
 * only. Bring the hand with `AutoMovieMotionHumanReach.arm`. `pressSites`, `type`,
 * `voice`, `fasten` and `separatingZip` move the arms too.
 *
 * @example
 *   // Ring a bell with the index fingertip while the arm holds the hand there.
 *   const ring = AutoMovieMotionHumanHand.press<"ring" | "lift" | "end">({
 *     side: "right",
 *     digit: "indexTip",
 *     target: { type: "site", entity: "bell", site: "button" },
 *     travel: 0.004,
 *     start: "ring",
 *     time: "lift",
 *     end: "end",
 *   });
 */
export namespace AutoMovieMotionHumanHand {
  /**
   * The authored digit angles of every emblem: the clinical flexion of each
   * posed digit from the knuckle to the tip and, where the fingers part, its
   * abduction, degrees. A digit that rests on another one is in
   * `EMBLEM_CONTACTS` instead.
   */
  export const EMBLEM_POSES: Readonly<
    Record<IAutoMovieMotionHumanHandShape.Emblem, readonly IAutoMovieMotionHumanHandSequencePose[]>
  > = EMBLEM_DIGIT_POSES;

  /**
   * The emblems in which one digit rests on another of the same hand: which
   * surface of the moving digit lies on which surface of the digit it touches.
   */
  export const EMBLEM_CONTACTS: Readonly<
    Partial<
      Record<
        IAutoMovieMotionHumanHandShape.Emblem,
        readonly {
          readonly digit: IAutoMovieMotionHumanHand.DigitSurface;
          readonly on: IAutoMovieMotionHumanHand.DigitSurface;
        }[]
      >
    >
  > = EMBLEM_DIGIT_CONTACTS;

  /**
   * Take a hand shape that carries a meaning of its own, keep it, and open it
   * again. The shape is formed at `form` and left at `release`. The hand is
   * brought to its place by `AutoMovieMotionHumanReach.arm`.
   *
   * @param props The hand, the emblem, the instants the shape is formed and
   *   released at, and the instants the fingers leave and return to rest.
   * @returns One hand sequence.
   * @todo Waits for digits that close until they touch what the declaration
   *   names. A folded finger then names the palm, and the folded angles of
   *   `EMBLEM_POSES` go. A straight or a parted finger stays an angle.
   */
  export function emblem<Instant extends string>(props: {
    side: AutoMovieHumanSide;
    emblem: IAutoMovieMotionHumanHandShape.Emblem;
    form: Instant;
    release: Instant;
    start?: Instant;
    back?: Instant;
  }): IAutoMovieMotionHumanPartHandSequence<Instant> {
    return emblemSequence(props);
  }

  /**
   * Hold the fingers in a named shape that touches nothing.
   *
   * `curl` bends every joint of the four fingers further, in degrees. Use `close`
   * for fingers on an object.
   *
   * @param props The hand, the shape, the curl and the window. Without `end` the
   *   shape stays to the action's end.
   */
  export function shape<Instant extends string>(
    props: IAutoMovieMotionHumanPartHandShape<Instant>["props"],
  ): IAutoMovieMotionHumanPartHandShape<Instant> {
    return { type: "handShape", props };
  }

  /**
   * Close the fingers on a prop, another performer or the performer's own body,
   * hold, and open them again.
   *
   * The fingers are closed at `start` and begin to open at `end`. `open` spreads
   * them first, as a hand opens on its way to an object. It emits `gripClosed`
   * and `gripOpen`.
   *
   * @param props The hand, the site, the grip and the window. The site's own grip
   *   applies when `grip` is absent.
   */
  export function close<Instant extends string>(
    props: IAutoMovieMotionHumanPartHandClose<Instant>["props"],
  ): IAutoMovieMotionHumanPartHandClose<Instant> {
    return { type: "handClose", props };
  }

  /**
   * Move one hand's fingers through ordered poses and contacts, as in signing,
   * knitting, braiding or turning a coin.
   *
   * A finger a key leaves out keeps its last angles. A contact stays through the
   * next key unless it states `hold: false`.
   *
   * @param props The hand, its keys and the prop it holds meanwhile.
   */
  export function sequence<Instant extends string>(
    props: IAutoMovieMotionHumanPartHandSequence<Instant>["props"],
  ): IAutoMovieMotionHumanPartHandSequence<Instant> {
    return { type: "handSequence", props };
  }

  /**
   * Press one fingertip down on a key, a button or a string and let it back up.
   *
   * `drive` names the articulation of the target's prop that goes down with the
   * finger.
   *
   * @param props The hand, the digit, the target, the travel in metres and the
   *   instants.
   */
  export function press<Instant extends string>(
    { digit, target, travel, drive, ...props }: Omit<
      IAutoMovieMotionHumanHand.IPress<Instant>,
      "phases"
    >,
  ): IAutoMovieMotionHumanPartPressSites<Instant> {
    return declareHumanPress(props, [
      { digit, target, travel, ...(drive === undefined ? {} : { drive }) },
    ]);
  }

  /**
   * Press several fingertips of one hand down together, each on its own key or
   * string.
   *
   * @example
   *   // An E minor shape's two fretted strings, held by middle and ring.
   *   AutoMovieMotionHumanHand.chord({
   *     side: "left",
   *     start: "reach",
   *     time: "stop",
   *     holdEnd: "release",
   *     keys: [
   *       { digit: "middleTip", target: fret2String5, travel: 0.002 },
   *       { digit: "ringTip", target: fret2String4, travel: 0.002 },
   *     ],
   *   });
   *
   * @param props The hand, the keys with one digit each and the instants.
   */
  export function chord<Instant extends string>(
    { keys, ...props }: Omit<
      IAutoMovieMotionHumanHand.IChord<Instant>,
      "phases"
    >,
  ): IAutoMovieMotionHumanPartPressSites<Instant> {
    return declareHumanPress(props, keys);
  }

  /**
   * Press sites in order or together, such as a keypad's buttons or a chord, the
   * arms carrying the hands over them.
   *
   * Give a phase the length of this operation to let the performer's skill pace
   * the row.
   *
   * @param props The contacts, the hand of those that name none and the instants.
   */
  export function pressSites<Instant extends string>(
    props: IAutoMovieMotionHumanPartPressSites.IProps<Instant>,
  ): IAutoMovieMotionHumanPartPressSites<Instant> {
    return { type: "pressSites", props };
  }

  /**
   * Work a hinge or slider of a held prop with one finger of the holding hand,
   * such as a trigger, a brake lever or scissors.
   *
   * The joint reaches its declared travel at `time`, holds to `holdEnd` and is
   * back at `end`.
   *
   * @param props The prop, the hand, the digit on its site and the instants.
   * @todo Waits for digits that keep clear of one another while one of them works.
   *   The thumb can pass through the index finger of the holding hand today.
   */
  export function driveHeld<Instant extends string>(
    props: IAutoMovieMotionHumanPartHandDriveHeld<Instant>["props"],
  ): IAutoMovieMotionHumanPartHandDriveHeld<Instant> {
    return { type: "handDriveHeld", props };
  }

  /**
   * Pass a button through its opening or draw a zip by its pull, to close or to
   * open it.
   *
   * The thumb and the index pinch at `time` and follow the slider to `holdEnd`.
   * `steady` gives the other hand a place to hold the cloth. It emits `pinched`
   * and `fastened`.
   *
   * @param props The hand, the fastener, its direction and the instants.
   * @todo Waits for an arm solve that finds the elbow within the joints' ranges
   *   and clear of the own body whenever one exists. The forearm can pass through
   *   the hips while the hand keeps the pull.
   */
  export function fasten<Instant extends string>(
    props: IAutoMovieMotionHumanPartHandFasten<Instant>["props"],
  ): IAutoMovieMotionHumanPartHandFasten<Instant> {
    return { type: "handFasten", props };
  }

  /**
   * Join or part a separating zipper, one hand on the pin and one on the pull.
   *
   * Closing seats the pin before the pull rises. Opening docks the pull before the
   * pin leaves.
   *
   * @param props The two sliders, the retainer's sites and the instants.
   * @todo Waits for the same arm solve as `fasten`, for both arms at once.
   */
  export function separatingZip<Instant extends string>(
    props: IAutoMovieMotionHumanPartHandSeparatingZip<Instant>["props"],
  ): IAutoMovieMotionHumanPartHandSeparatingZip<Instant> {
    return { type: "handSeparatingZip", props };
  }

  /**
   * Type a text on a keyboard prop.
   *
   * Each key takes its touch-typing hand and finger. When `hands` names one hand,
   * that hand presses every key. Give a phase the length of this operation to let
   * the performer's skill pace the keystrokes.
   *
   * @param props The keyboard, the text, the hands and the start.
   */
  export function type<Instant extends string>(
    props: IAutoMovieMotionHumanPartTyping<Instant>["props"],
  ): IAutoMovieMotionHumanPartTyping<Instant> {
    return { type: "typing", props };
  }

  /**
   * Play a score on an instrument's keys or strings.
   *
   * The notes' seconds count from `time`. The compiler chooses the hand, the digit
   * and the string a note leaves open. Strum a chord by drawing the other hand
   * across the strings with `AutoMovieMotionHumanTrace.along`.
   *
   * @param props The instrument, the notes, the hands and the instants.
   */
  export function voice<Instant extends string>(
    props: IAutoMovieMotionHumanPartVoice<Instant>["props"],
  ): IAutoMovieMotionHumanPartVoice<Instant> {
    return { type: "voice", props };
  }

  /**
   * Declare the frame a palm presses on a site: its +Y out of the site and its +Z
   * along the performer's heading.
   *
   * Give it as the target of a palm's `contact` goal in
   * `AutoMovieMotionHumanReach.arm`, which lays the palm on the site with the
   * fingers along the heading. A `frame` goal turns the palm away from the site.
   *
   * @param props The site and the performer.
   * @returns The frame, read live.
   */
  export function pressFacing(
    { target, subject }: IAutoMovieMotionHumanHand.IPressFacing,
  ): IAutoMovieMotionFrameTargetAimed {
    return {
      type: "aimed",
      at: target,
      toward: {
        type: "offset",
        of: target,
        transform: {
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      roll: {
        type: "root",
        ...(subject === undefined ? {} : { entity: subject }),
      },
    };
  }

  /** Press one or several digits of a hand down together, the arm kept. */
  function declareHumanPress<Instant extends string>(
    { side, start, time, holdEnd, end }: Omit<
      IAutoMovieMotionHumanHand.IChord<Instant>,
      "phases" | "keys"
    >,
    keys: readonly Pick<
      IAutoMovieMotionHumanPartPressSites.IContact<Instant>,
      "digit" | "target" | "travel" | "drive"
    >[],
  ): IAutoMovieMotionHumanPartPressSites<Instant> {
    return {
      type: "pressSites",
      props: {
        side,
        arms: "kept",
        start,
        contacts: keys.map((
          key: typeof keys[number],
        ): IAutoMovieMotionHumanPartPressSites.IContact<Instant> => ({
          ...key,
          touch: start,
          time,
          ...(holdEnd === undefined ? {} : { hold: holdEnd }),
          ...(end === undefined ? {} : { rest: end }),
        })),
      },
    };
  }
}

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanSeated,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import { CARRIAGE_FACES } from "../../../internal/carriage/CARRIAGE_FACES";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import { besides } from "../../../internal/gesture/besides";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanGait as Gait } from "../../locomotion/walking/AutoMovieMotionHumanGait";

type Posture = Exclude<IAutoMovieMotionHumanBase.ISupportKey["posture"], "entered">;
type Contact = IAutoMovieMotionHumanBase.ISupportContact<string>;
type Key = IAutoMovieMotionHumanBase.ISupportKey<string>;
type Phase = IAutoMovieMotionHumanPhases.IPhase<string>;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Declares movements that tell an age: the careful seat changes of the old, the play
 * of children and the first steps of a toddler.
 *
 * Give the performer a body of that age. The walks of the old are
 * `AutoMovieMotionHumanGait.elderlyWalk`, and the skip of a child is
 * `AutoMovieMotionHumanGait.joyfulSkip`.
 *
 * @example
 *   // Rise from the armchair with both hands on its arms.
 *   AutoMovieMotionHumanAgeState.elderlyCarefulTransitions({
 *     ...AutoMovieMotionHumanAgeState.CAREFUL.rise,
 *     hands: {
 *       left: { type: "site", entity: "armchair", site: "leftArm" },
 *       right: { type: "site", entity: "armchair", site: "rightArm" },
 *     },
 *   });
 */
export namespace AutoMovieMotionHumanAgeState {
  /** The parameters of {@link elderlyCarefulTransitions}. */
  export type ICareful = ICarefulRise | ICarefulSit;

  /** Both palms on the performer's own thighs. */
  export interface IThighs {
    /**
     * Hand lengths above the knee where each palm rests.
     *
     * @minimum 0
     */
    readonly thighs: number;
  }

  /** A rise in stages. */
  export interface ICarefulRise extends ICarefulChange {
    /** From the seat onto the feet. */
    readonly mode: "carefulRise";

    /** The bends ahead and back that gather way before the seat is left. */
    readonly rocks: IRocks;

    /** The posture as the feet bear the body and the hands still steady it. */
    readonly risen: Posture;
  }

  /** Bends of a seated trunk to and fro. */
  export interface IRocks {
    /**
     * How many.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** The posture at the front of each. */
    readonly ahead: Posture;

    /** The posture at the back of each. */
    readonly back: Posture;

    /**
     * Seconds from one end to the other.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;
  }

  /** A descent held back all the way. */
  export interface ICarefulSit extends ICarefulChange {
    /** From the feet onto the seat behind them. */
    readonly mode: "carefulSit";

    /** The seat. */
    readonly seat: IAutoMovieMotionHumanSeated.ISeat;

    /** The posture as the hands meet their places, the hips still high. */
    readonly reaching: Posture;

    /** The posture at rest on the seat. */
    readonly seated: Posture;

    /**
     * Seconds the trunk straightens after the seat bears.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;
  }

  /**
   * Rise from a seat or sit down on it with both hands bearing throughout.
   *
   * A rise publishes `braced`, `rock1` and on, `seatOff`, `standing` and `released`,
   * and a descent `braced`, `seatContact`, `seated` and `released`. The hands bear
   * from `braced` to `released`.
   *
   * @param props The direction, the hands, the postures and the seconds. For a
   *   descent stand the performer with their back to the seat.
   * @returns The play, which ends standing or seated.
   */
  export function elderlyCarefulTransitions(
    props: ICareful,
  ): IAutoMovieMotionHumanPlay {
    const { hands, brace, bent, travel, balancePause, recover, manner } = props;
    const phases: Phase[] = [{ name: "reach", length: brace, event: false }];
    const keys: Key[] = [{ time: "start", posture: "entered", stop: true }];
    const contacts: Contact[] = SIDES.map((side) => ({
      effector: { type: "foot", side },
    }));
    if (props.mode === "carefulRise") {
      const { rocks, risen } = props;
      contacts.push({ effector: { type: "pelvis" }, end: "seatOff" });
      phases.push({ name: "braced", length: rocks.seconds });
      keys.push({ time: "braced", posture: rocks.back, stop: true });
      for (let i = 1; i <= rocks.count; ++i) {
        phases.push(
          { name: `rock${i}`, length: rocks.seconds },
          { name: `rock${i}Back`, length: rocks.seconds },
        );
        keys.push(
          { time: `rock${i}`, posture: rocks.ahead, stop: true },
          { time: `rock${i}Back`, posture: rocks.back, stop: true },
        );
      }
      phases.push(
        { name: "seatOff", length: travel },
        { name: "standing", length: balancePause, still: true },
        { name: "released", length: recover },
      );
      keys.push(
        { time: "seatOff", posture: bent },
        { time: "standing", posture: risen, stop: true },
        { time: "released", posture: risen, stop: true },
        { time: "end", posture: { pitch: 0, joints: {} }, stop: true },
      );
    } else {
      const { seat, reaching, seated, settle } = props;
      contacts.push({
        effector: { type: "pelvis" },
        target: { type: "seat", seat },
        start: "seatContact",
      });
      phases.push(
        { name: "braced", length: travel },
        { name: "seatContact", length: settle },
        { name: "seated", length: balancePause, still: true },
        { name: "released", length: recover },
      );
      keys.push(
        { time: "braced", posture: reaching, stop: true },
        { time: "seatContact", posture: bent, stop: true },
        { time: "seated", posture: seated, stop: true },
        { time: "end", posture: seated, stop: true },
      );
    }
    const bearing = { start: "braced", end: "released" } as const;
    if (!("thighs" in hands))
      for (const side of SIDES)
        contacts.push({ effector: { type: "hand", side }, target: hands[side], ...bearing });
    return supportedPlay({
      name: props.mode,
      phases,
      base: AutoMovieMotionHumanBase.support<string>({
        contacts, keys, balance: "static", ends: props.mode === "carefulRise" ? "standing" : "seated",
        ...("thighs" in hands ? {
          selfContacts: SIDES.map((side) => ({
            effector: { type: "hand" as const, side },
            on: {
              type: "place" as const, name: "segmentSkin" as const, bone: `${side}UpperLeg` as const,
              child: `${side}LowerLeg` as const, inset: hands.thighs, outward: { x: 0, y: 0, z: 1 },
            },
            ...bearing,
          })),
        } : {}),
      }),
      work: [],
      decisive: props.mode === "carefulRise" ? "standing" : "seatContact",
      ...(manner === undefined ? {} : { manner }),
    });
  }

  /** What both ways between the seat and the feet state. */
  interface ICarefulChange extends IAutoMovieMotionHumanTemplateParams {
    /**
     * The place each hand bears on, +Y out of the surface, such as an armrest. A
     * place on the performer's own thigh belongs to `thighs`.
     */
    readonly hands: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>> | IThighs;

    /**
     * Seconds until both hands bear.
     *
     * @exclusiveMinimum 0
     */
    readonly brace: number;

    /** The posture as the seat is left or met, the trunk bent over the feet. */
    readonly bent: Posture;

    /**
     * Seconds the hips travel between the seat and the stance.
     *
     * @exclusiveMinimum 0
     */
    readonly travel: number;

    /**
     * Seconds the body steadies itself on its new support before the hands let go.
     *
     * @exclusiveMinimum 0
     */
    readonly balancePause: number;

    /**
     * Seconds from the release of the hands to the end.
     *
     * @exclusiveMinimum 0
     */
    readonly recover: number;
  }

  /** Old age between the seat and the feet. The numbers are authored choices. */
  export const CAREFUL = {
    rise: {
      mode: "carefulRise",
      brace: 0.9,
      travel: 1.8,
      balancePause: 1,
      recover: 0.9,
      rocks: {
        count: 2,
        seconds: 0.5,
        ahead: { pitch: 26, joints: {} },
        back: { pitch: 10, joints: {} },
      },
      bent: { pitch: 42, joints: {} },
      risen: { pitch: 22, joints: {} },
    },
    sit: {
      mode: "carefulSit",
      brace: 1.1,
      travel: 1.9,
      settle: 0.8,
      balancePause: 0.6,
      recover: 0.6,
      reaching: { pitch: 28, joints: {} },
      bent: { pitch: 34, joints: {} },
      seated: { pitch: 2, joints: {} },
    },
  } as const satisfies {
    rise: Omit<ICarefulRise, "hands">;
    sit: Omit<ICarefulSit, "hands" | "seat">;
  };

  /** The parameters of {@link childPlayfulLocomotion}. */
  export type IPlayful = IHop | ITwirl | ITugSleeve;

  /** Hops on one foot. */
  export interface IHop extends IAutoMovieMotionHumanTemplateParams {
    readonly mode: "hop";

    /** The foot hopped on. */
    readonly foot: AutoMovieHumanSide;

    /**
     * Where that foot lands after each hop, in order, +Y up and +Z the way it points.
     *
     * @minItems 1
     */
    readonly marks: readonly IAutoMovieMotionFrameTarget[];

    /**
     * Seconds the weight takes to come over the foot.
     *
     * @exclusiveMinimum 0
     */
    readonly gather: number;

    /**
     * Seconds from the lift of the other foot until the leg is bent for the first hop.
     *
     * @exclusiveMinimum 0
     */
    readonly tuck: number;

    /**
     * Seconds of each push, from the bent leg to the air.
     *
     * @exclusiveMinimum 0
     */
    readonly push: number;

    /**
     * Seconds from each landing until the leg is bent under the body again.
     *
     * @exclusiveMinimum 0
     */
    readonly absorb: number;

    /**
     * Seconds in the air of each hop, which decide how high it goes.
     *
     * @exclusiveMinimum 0
     */
    readonly flight: number;

    /**
     * Seconds from the bent leg after the last landing until both feet stand.
     *
     * @exclusiveMinimum 0
     */
    readonly recover: number;

    /** The posture in the air of a hop on the right foot; one on the left is its reflection. */
    readonly posture: Posture;

    /**
     * The posture on the bent leg before and after a hop on the right foot, lower than
     * `posture`. State its knee and leave out its hip and ankle, which follow over the
     * planted foot on a leg of any length.
     */
    readonly bent: Posture;

    /**
     * Metres the tucked foot clears the floor on its way back down.
     *
     * @minimum 0
     */
    readonly lift: number;
  }

  /** A spin on both feet, step by step. */
  export interface ITwirl
    extends IAutoMovieMotionHumanTemplateParams, Pick<besides.IBody, "face"> {
    readonly mode: "twirl";

    /**
     * The steps in order.
     *
     * @minItems 1
     */
    readonly steps: readonly ITwirlStep[];

    /**
     * Seconds from the last step until the arms are down.
     *
     * @exclusiveMinimum 0
     */
    readonly recover: number;

    /**
     * Metres each foot clears the floor.
     *
     * @minimum 0
     */
    readonly lift: number;

    /** The outstretched arms, clinical degrees added at each joint. */
    readonly arms: IAutoMovieMotionHumanPose.Angles;
  }

  /** One step of a twirl. */
  export interface ITwirlStep {
    /** The foot. */
    readonly side: AutoMovieHumanSide;

    /**
     * Seconds of the step.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /** Degrees from the entered stance to where the foot lands, positive to the left. */
    readonly degrees: number;
  }

  /** A pull at somebody's sleeve. */
  export interface ITugSleeve
    extends IAutoMovieMotionHumanTemplateParams, ITugs {
    readonly mode: "tugSleeve";

    /** The hand that pulls. */
    readonly side: AutoMovieHumanSide;

    /** The place taken between finger and thumb, on the other's wrist, forearm or cuff. */
    readonly cuff: IAutoMovieMotionFrameTarget;

    /** The face looked up to. */
    readonly face: IAutoMovieMotionFrameTarget;

    /**
     * Seconds to reach the sleeve; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly approach?: number;
  }

  /** Pulls that two people share. */
  export interface ITugs {
    /**
     * The number of pulls.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly tugs: number;

    /**
     * Seconds of one pull, down and back.
     *
     * @exclusiveMinimum 0
     */
    readonly cycle: number;
  }

  /**
   * Hop, twirl or tug at a sleeve as a child does.
   *
   * A hop publishes `leave1`, `land1` and on, a twirl `step1` and on. The fingers hold
   * the sleeve from `tug` to `tugEnd`, while the adult plays {@link sleeveTugged} from
   * the same instant and carries the sleeve down.
   *
   * @param props The game and its numbers, such as those of {@link PLAYFUL}.
   * @returns The play, which ends standing.
   */
  export function childPlayfulLocomotion(
    props: IPlayful,
  ): IAutoMovieMotionHumanPlay {
    switch (props.mode) {
      case "hop":
        return hop(props);
      case "twirl":
        return twirl(props);
      case "tugSleeve":
        return tugSleeve(props);
    }
  }

  /** The parameters of {@link sleeveTugged}. */
  export interface ISleeveTugged
    extends IAutoMovieMotionHumanTemplateParams, ITugs {
    /** What each pull adds at the joints of the arm whose sleeve is pulled, clinical degrees. */
    readonly give: IAutoMovieMotionHumanPose.Angles;

    /**
     * Seconds after the last pull.
     *
     * @exclusiveMinimum 0
     */
    readonly recover: number;
  }

  /**
   * Let an arm be pulled at the sleeve.
   *
   * Start it at the `tug` of the child's {@link childPlayfulLocomotion}, with the same
   * `tugs` and `cycle`.
   *
   * @param props What gives and the pulls.
   * @returns The play, over whatever bears the body.
   */
  export function sleeveTugged(
    props: ISleeveTugged,
  ): IAutoMovieMotionHumanPlay {
    const { tugs, cycle, give, recover, manner } = props;
    const pulled: IAutoMovieMotionHumanOperand<string> = AutoMovieMotionHumanPose.add<string>(
      {
        start: "start",
        end: "tugged",
        angles: give,
        repeat: { count: tugs },
      },
    );
    return gesturePlay(
      "sleeveTugged",
      {
        clock: {
          phases: [
            {
              name: "pulled",
              length: {
                type: "paced",
                amount: tugs,
                pace: { amount: 1, seconds: cycle },
              },
              fixed: true,
              event: false,
            },
            { name: "tugged", length: recover },
          ],
          ...(manner === undefined ? {} : { manner }),
        },
        operations: [pulled],
      },
      "tugged",
      [],
    );
  }

  function hop(props: IHop): IAutoMovieMotionHumanPlay {
    const { foot, marks, gather, tuck, push, absorb, flight, recover, posture, bent, lift, manner } = props;
    const effector = { type: "foot", side: foot } as const;
    const other = {
      type: "foot",
      side: foot === "left" ? "right" : "left",
    } as const;
    const mirrored: Pick<Key, "mirrored"> = foot === "left"
      ? { mirrored: true }
      : {};
    const phases: Phase[] = [
      { name: "gather", length: gather, event: false },
      { name: "tuck", length: tuck },
      { name: "bent0", length: push, fixed: true, event: false },
    ];
    const contacts: Contact[] = [
      { effector: other, end: "tuck" },
      { effector, end: "leave1" },
    ];
    const low = (index: number): Key => ({
      time: `bent${index}`,
      posture: bent,
      ...mirrored,
    });
    const keys: Key[] = [
      { time: "start", posture: "entered", stop: true },
      low(0),
    ];
    const flights: IAutoMovieMotionHumanBase.ISupportFlight<string>[] = [];
    for (const [i, target] of marks.entries()) {
      const leave: string = `leave${i + 1}`;
      const land: string = `land${i + 1}`;
      const last: boolean = i === marks.length - 1;
      phases.push(
        { name: leave, length: flight, fixed: true },
        { name: land, length: absorb, fixed: true },
        {
          name: `bent${i + 1}`,
          length: last ? recover : push,
          fixed: !last,
          event: false,
        },
      );
      flights.push({ start: leave, end: land });
      contacts.push({
        effector,
        target,
        start: land,
        ...(last ? {} : { end: `leave${i + 2}` }),
      });
      keys.push(
        { time: leave, posture, ...mirrored },
        { time: land, posture, ...mirrored },
        low(i + 1),
      );
    }
    contacts.push({ effector: other, start: "end", lift });
    keys.push({ time: "end", posture: { pitch: 0, joints: {} }, stop: true });
    return supportedPlay({
      name: "childHop",
      phases,
      base: AutoMovieMotionHumanBase.support<string>({
        contacts,
        keys,
        flights,
        balance: "free",
        ends: "standing",
      }),
      work: [],
      decisive: "leave1",
      ...(manner === undefined ? {} : { manner }),
    });
  }

  function twirl(props: ITwirl): IAutoMovieMotionHumanPlay {
    const { steps, recover, lift, arms, face, manner } = props;
    const middle: IAutoMovieMotionFrameTarget = {
      type: "between",
      a: { type: "site", site: "soleLeft" },
      b: { type: "site", site: "soleRight" },
    };
    const last: string = `step${steps.length}`;
    return supportedPlay({
      name: "childTwirl",
      phases: [
        ...steps.map(({ seconds }, i): Phase => (
          i === 0 ? { name: "prepare", length: seconds, event: false } : { name: `step${i}`, length: seconds }
        )),
        { name: last, length: recover },
      ],
      base: AutoMovieMotionHumanBase.footwork<string>({
        start: "start", end: "end", lift,
        steps: steps.map(({ side, degrees }, i) => ({
          side, time: `step${i + 1}`,
          target: {
            type: "turn", degrees,
            of: { type: "proportional", of: { type: "site", site: sided("sole", side) }, axes: "heading" },
            from: middle,
            to: { type: "proportional", of: middle, axes: "world", y: { metres: 1 } },
          },
        })),
      }),
      work: besides({ angles: arms, reached: "step1", leave: last, ...(face === undefined ? {} : { face }) }),
      decisive: "step1",
      ...(manner === undefined ? {} : { manner }),
    });
  }

  function tugSleeve(props: ITugSleeve): IAutoMovieMotionHumanPlay {
    const { side, cuff, face, approach, tugs, cycle, manner } = props;
    const phrase = handPhrase({
      beats: [{
        name: "tug",
        // The thumb closes on the forefinger with the sleeve between them.
        hands: [{ side, surface: "indexPad", fingers: "moneyRub", at: cuff, touch: true }],
        ...(approach === undefined ? {} : { approach }),
        repeat: { count: tugs, cycle },
      }],
      ...(manner === undefined ? {} : { manner }),
    });
    return gesturePlay(
      "tugSleeve",
      phrase,
      "tug",
      besides({
        reached: "tug",
        leave: "tugEnd",
        gaze: { target: face, recruit: "head" },
        face: GESTURE_FACES.imploring,
      }),
    );
  }

  /** Children at play. The numbers are authored choices. */
  export const PLAYFUL = {
    /** One leg folded behind, both arms out for balance. */
    hop: {
      mode: "hop", gather: 0.3, tuck: 0.25, push: 0.14, absorb: 0.12, flight: 0.24, recover: 0.4, lift: 0.04,
      posture: {
        pitch: 6,
        joints: {
          leftUpperLeg: [5, 0, 0], leftLowerLeg: [80, 0, 0], leftUpperArm: [0, 70, 0], rightUpperArm: [0, 70, 0],
        },
      },
      bent: {
        pitch: 6,
        joints: {
          leftUpperLeg: [5, 0, 0], leftLowerLeg: [80, 0, 0], leftUpperArm: [0, 60, 0], rightUpperArm: [0, 60, 0],
          // The hip and the ankle follow over the planted foot.
          rightLowerLeg: { flexion: 52 },
        },
      },
    },

    /** Once round to the left in quick steps, the arms spread. */
    twirl: {
      mode: "twirl", recover: 0.6, lift: 0.04, face: GESTURE_FACES.grin,
      arms: { leftUpperArm: [0, 75, 0], rightUpperArm: [0, 75, 0] },
      steps: [
        { side: "left", seconds: 0.35, degrees: 90 }, { side: "right", seconds: 0.3, degrees: 180 },
        { side: "left", seconds: 0.3, degrees: 270 }, { side: "right", seconds: 0.3, degrees: 360 },
        { side: "left", seconds: 0.35, degrees: 360 },
      ],
    },

    /** Three small pulls. */
    tugSleeve: { mode: "tugSleeve", tugs: 3, cycle: 0.45 },
  } as const satisfies {
    hop: Omit<IHop, "foot" | "marks">;
    twirl: ITwirl;
    tugSleeve: Omit<ITugSleeve, "side" | "cuff" | "face">;
  };

  /**
   * Walk as somebody who has just learned to: the feet wide and flat, the hands up.
   *
   * @param props The route and the style, such as {@link TODDLER}. Chain
   *   {@link plopDown} for a sudden end on the seat.
   * @returns The play.
   */
  export function toddlerWalk(
    props: Gait.IStyledWalk,
  ): IAutoMovieMotionHumanPlay {
    return { ...Gait.timidWalk(props), name: "toddlerWalk" };
  }

  /**
   * First steps with the hands beside the ears, the trunk rolling from side to side and one
   * near fall. The numbers are authored choices. The width, the stride and the lift are
   * shares of the performer's own legs.
   */
  export const TODDLER = {
    pace: AutoMovieMotionHumanPace.SLOW, stride: 0.6, armSwing: 0, width: 0.15, unevenness: 0.35,
    gait: { swing: 0.65, lift: 0.03, toeClearance: 0.012, turn: 0.4, arms: { shoulder: 0, elbow: 0, swing: 0 } },
    carriage: {
      settle: 0.3, release: 0.3, face: CARRIAGE_FACES.alert,
      hands: [
        { side: "left", fingers: "eased", at: { out: 1.5, up: 0.2, ahead: 0.4, fingers: { x: 0.2, y: 1, z: 0.2 }, palm: { x: 0, y: 0, z: 1 } } },
        { side: "right", fingers: "eased", at: { out: 1.5, up: 0.2, ahead: 0.4, fingers: { x: 0.2, y: 1, z: 0.2 }, palm: { x: 0, y: 0, z: 1 } } },
      ],
      // @todo Waits for the walk service to play `gait.list`. Then a `list` of 5 degrees over
      // each leg replaces these rolls, which count over the route and not with the steps.
      swings: [{ angles: { spine: [0, 5, 0] }, repeat: { count: 3, opposite: true } }],
      moments: [
        { name: "totter", after: 0.5, rise: 0.2, hold: 0.1, fall: 0.3, angles: { spine: [9, 0, 0], head: [-6, 0, 0] } },
      ],
    },
  } as const satisfies Omit<Gait.IStyledWalk, "to">;

  /** The parameters of {@link plopDown}. */
  export interface IPlop extends IAutoMovieMotionHumanTemplateParams {
    /**
     * Seconds until the seat meets the floor.
     *
     * @exclusiveMinimum 0
     */
    readonly drop: number;

    /**
     * Seconds until the body rests.
     *
     * @exclusiveMinimum 0
     */
    readonly settle: number;

    /** The posture as the seat lands. The soles stay flat, so the hips and the ankles it leaves out follow. */
    readonly landed: Posture;

    /** The posture at rest. */
    readonly rested: Posture;
  }

  /**
   * Sit down on the floor all at once.
   *
   * @param props The postures and the seconds, such as {@link PLOP}.
   * @returns The play, which ends seated on the floor over both feet.
   */
  export function plopDown(props: IPlop): IAutoMovieMotionHumanPlay {
    const { drop, settle, landed, rested, manner } = props;
    return supportedPlay({
      name: "plopDown",
      phases: [
        { name: "drop", length: drop, event: false },
        { name: "seatContact", length: settle },
      ],
      base: AutoMovieMotionHumanBase.support<string>({
        contacts: [
          ...SIDES.map((side): Contact => ({ effector: { type: "foot", side } })),
          { effector: { type: "pelvis" }, start: "seatContact" },
        ],
        keys: [
          { time: "start", posture: "entered", stop: true },
          { time: "seatContact", posture: landed, stop: true },
          { time: "end", posture: rested, stop: true },
        ],
        // It is a fall: the centre is behind the feet until the seat bears.
        balance: "free", ends: "seated",
      }),
      work: [],
      decisive: "seatContact",
      ...(manner === undefined ? {} : { manner }),
    });
  }

  /** The legs give way and the padded seat takes the fall. The numbers are authored choices. */
  export const PLOP = {
    drop: 0.45, settle: 0.4,
    // The soles and the seat bear on the floor, so the hips and the ankles follow from the
    // knees on legs of any length.
    landed: { trunk: { pitch: -15, spine: [25, 0, 0], neck: 8 }, both: { knee: 80 } },
    rested: { trunk: { pitch: -12, spine: [12, 0, 0] }, both: { knee: 80 } },
  } as const satisfies IPlop;
}

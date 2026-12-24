import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDriveKey,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { CARRIAGE_FACES } from "../../../internal/carriage/CARRIAGE_FACES";
import { pacedCount } from "../../../internal/carriage/pacedCount";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IIdle as Idle } from "../../../internal/idle/IIdle";
import { idlePlay } from "../../../internal/idle/idlePlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanMechanism } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCarriage } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanCarriage";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanFidget } from "../../../primitives/human/authoring/state/AutoMovieMotionHumanFidget";
import { AutoMovieMotionHumanLounge } from "../../../primitives/human/authoring/support/AutoMovieMotionHumanLounge";

const { HANDS } = AutoMovieMotionHumanCarriage;
const { STANDING: HABITS } = AutoMovieMotionHumanFidget;

/**
 * Declares how somebody passes the time where they are: on their feet, on a seat,
 * against a wall, lying down or curled up.
 *
 * Each mood is an exported value spread into the parameters, and every number of it
 * can be replaced. A mood needs a `hold` long enough for its habits, about six
 * seconds. The bearing is there from `carried` to `carriedEnd`. Blinks, breath and
 * sway belong to the performer: give them the value of `LAYERS` with the same name.
 *
 * @example
 *   // Uneasy on the platform for eight seconds.
 *   AutoMovieMotionHumanIdle.standing({ ...AutoMovieMotionHumanIdle.STANDING.nervous, hold: 8 });
 */
export namespace AutoMovieMotionHumanIdle {
  /** A bearing with its habits, and how long it lasts. */
  export type IIdle = Idle;

  /** The parameters of {@link standing}. */
  export interface IStanding extends IIdle {
    /** The prop stood on; the one under the entered feet when absent. */
    readonly on?: string;

    /**
     * RMS of the postural sway in metres; the performer's own when absent.
     *
     * @minimum 0
     */
    readonly sway?: number;

    /** Knees kept bent over flat feet, and the trunk ahead over them; straight when absent. */
    readonly knees?: IKnees;
  }

  /** A stance on bent knees. */
  export interface IKnees {
    /**
     * Flexion of each knee in degrees.
     *
     * @exclusiveMinimum 0
     */
    readonly degrees: number;

    /**
     * Degrees the trunk inclines ahead.
     *
     * @minimum 0
     */
    readonly pitch: number;
  }

  /**
   * Pass the time on both feet, which stay where they are.
   *
   * @param props The mood, such as one of {@link STANDING}, and the seconds.
   * @returns The play. A gesture or speech may be laid over it.
   */
  export function standing(props: IStanding): IAutoMovieMotionHumanPlay {
    return onFeet("idleStanding", props);
  }

  /** A mood without the time it lasts. */
  type Mood<Props extends IIdle> = Omit<Props, "hold">;

  /** Breaths a minute of somebody spent, in the shoulders as in {@link LAYERS}. An authored choice. */
  const BREATHLESS = 26;

  /** Moods on the feet. The numbers are authored choices. */
  export const STANDING = {
    /** At rest. */
    neutral: { settle: 0.5, release: 0.5 },

    /** Turned to somebody who speaks, nodding now and then. State who with `gaze`. */
    listening: {
      settle: 0.5, release: 0.5, lean: 4, angles: { head: [0, 5, 0] }, face: CARRIAGE_FACES.attentive,
      habits: [
        { name: "nod", after: { minimum: 0.6, maximum: 1.4 }, rise: 0.2, hold: 0.05, fall: 0.3, angles: { head: [7, 0, 0] } },
        { name: "nodAgain", after: { minimum: 0.8, maximum: 1.8 }, rise: 0.2, hold: 0.05, fall: 0.3, angles: { head: [7, 0, 0] } },
      ],
    },

    /** Waiting for something late: the weight over, then a look at the left wrist. */
    waiting: {
      settle: 0.5, release: 0.5,
      habits: [
        { ...HABITS.weightShift, name: "shift", after: { minimum: 0.3, maximum: 0.7 }, rise: 0.5, hold: 0.6, fall: 0.5 },
        {
          name: "watch", after: { minimum: 0.3, maximum: 0.7 }, rise: 0.5, hold: 0.7, fall: 0.5,
          angles: { neck: [8, 0, 5], head: [10, 0, 8] },
          hands: [{
            side: "left",
            at: { from: { region: "sternum" }, out: 0.2, up: -0.3, ahead: 0.9, fingers: { x: -1, y: 0, z: 0.2 }, palm: { x: 0, y: -1, z: 0 } },
          }],
        },
      ],
    },

    /** Ill at ease: the hands clasped, the thumb never still, quick looks aside. */
    nervous: {
      settle: 0.4, release: 0.4, face: CARRIAGE_FACES.worried, hands: HANDS.claspedFront,
      angles: { chest: [4, 0, 0], leftShoulder: [6, 6, 0], rightShoulder: [6, 6, 0] },
      swings: [{ angles: { rightThumbProximal: [14, 0, 0] }, repeat: { perMinute: 105 } }],
      habits: [
        { name: "dartLeft", after: { minimum: 0.3, maximum: 0.9 }, rise: 0.2, hold: 0.3, fall: 0.2, angles: { neck: [0, 0, 10], head: [0, 0, 16] } },
        { name: "dartRight", after: { minimum: 0.3, maximum: 0.9 }, rise: 0.2, hold: 0.3, fall: 0.2, angles: { neck: [0, 0, -10], head: [0, 0, -16] } },
        { ...HABITS.weightShift, name: "shift", after: { minimum: 0.2, maximum: 0.6 }, rise: 0.4, hold: 0.3, fall: 0.4 },
      ],
    },

    /** The weight on the left hip, a slow look around and a sigh. */
    bored: {
      settle: 0.7, release: 0.6, face: CARRIAGE_FACES.bored, shift: { hipHalfWidths: 0.55, azimuth: 90 },
      angles: { chest: [6, 0, 0], neck: [4, 0, 0], head: [0, -6, 0] },
      habits: [
        { name: "wander", after: { minimum: 0.2, maximum: 0.6 }, rise: 0.8, hold: 0.4, fall: 0.8, angles: { neck: [0, 0, -10], head: [-4, 0, -14] } },
        { ...HABITS.sigh, name: "sigh", after: { minimum: 0.1, maximum: 0.3 } },
      ],
    },

    /** Upright and open, the chest up, the gaze calm. */
    confident: {
      settle: 0.5, release: 0.5, face: CARRIAGE_FACES.content,
      angles: { chest: [-6, 0, 0], head: [-3, 0, 0], leftShoulder: [-8, 0, 0], rightShoulder: [-8, 0, 0] },
    },

    /** Spent: the shoulders and the head hang, the breath heaves. */
    exhausted: {
      settle: 0.7, release: 0.6, face: CARRIAGE_FACES.panting,
      angles: {
        chest: [16, 0, 0], neck: [10, 0, 0], head: [8, 0, 0], leftShoulder: [12, -5, 0], rightShoulder: [12, -5, 0],
      },
      swings: [{
        angles: { chest: [-5, 0, 0], leftShoulder: [0, 5, 0], rightShoulder: [0, 5, 0] }, repeat: { perMinute: BREATHLESS },
      }],
    },

    /** Drawn in with the arms crossed, shivering in fits. */
    cold: {
      settle: 0.5, release: 0.5, face: CARRIAGE_FACES.freezing, hands: HANDS.crossed,
      angles: { chest: [10, 0, 0], neck: [6, 0, 0], head: [6, 0, 0], leftShoulder: [6, 12, 0], rightShoulder: [6, 12, 0] },
      habits: [
        {
          name: "shiver", after: { minimum: 0.3, maximum: 0.8 }, rise: 0.15, hold: { minimum: 0.75, maximum: 1.5 }, fall: 0.15,
          swings: [{ angles: { chest: [1.5, 0, 0], leftShoulder: [0, 2, 0], rightShoulder: [0, 2, 0] }, repeat: { count: 9 } }],
        },
      ],
    },

    /** Ready to spring: the knees bent, the hands open, sharp looks to both sides. */
    alert: {
      settle: 0.4, release: 0.4, face: CARRIAGE_FACES.alert, hands: HANDS.ready, knees: { degrees: 22, pitch: 8 },
      habits: [
        { name: "scanLeft", after: { minimum: 0.3, maximum: 0.8 }, rise: 0.2, hold: 0.6, fall: 0.25, angles: { neck: [0, 0, 16], head: [0, 0, 22] } },
        { name: "scanRight", after: { minimum: 0.3, maximum: 0.8 }, rise: 0.2, hold: 0.6, fall: 0.25, angles: { neck: [0, 0, -16], head: [0, 0, -22] } },
      ],
    },
  } as const satisfies Record<string, Mood<IStanding>>;

  /**
   * Shiver on the feet, the arms drawn in.
   *
   * @param props The severity, such as one of {@link COLD}, and the seconds.
   * @returns The play. Each fit is there from `<name>Held` to `<name>Leave`.
   */
  export function coldShiver(
    props: IStanding & Required<Pick<IIdle, "hands" | "habits">>,
  ): IAutoMovieMotionHumanPlay {
    return onFeet("coldShiver", props);
  }

  const HUDDLED = {
    chest: [10, 0, 0],
    neck: [6, 0, 0],
    head: [8, 0, 0],
    leftShoulder: [6, 12, 0],
    rightShoulder: [6, 12, 0],
  } as const;

  /**
   * How hard the cold bites. The numbers are authored choices. A fit of 9 tremors in
   * 0.75 to 1.5 seconds shakes 6 to 12 times a second.
   */
  export const COLD = {
    /** The hands in the pockets, one short fit. */
    chilly: {
      settle: 0.5, release: 0.5, face: CARRIAGE_FACES.freezing, hands: HANDS.pockets,
      angles: { chest: [6, 0, 0], neck: [4, 0, 0], leftShoulder: [4, 9, 0], rightShoulder: [4, 9, 0] },
      habits: [
        {
          name: "shiver", after: { minimum: 1.5, maximum: 2.5 }, rise: 0.15, hold: { minimum: 0.75, maximum: 1.5 }, fall: 0.15,
          swings: [{ angles: { chest: [1, 0, 0], leftShoulder: [0, 1.5, 0], rightShoulder: [0, 1.5, 0] }, repeat: { count: 9 } }],
        },
      ],
    },

    /** The arms wrapped round the trunk, two fits. */
    shivering: {
      settle: 0.5, release: 0.5, face: CARRIAGE_FACES.freezing, hands: HANDS.crossed, angles: HUDDLED,
      habits: [
        {
          name: "shiver", after: { minimum: 0.2, maximum: 0.5 }, rise: 0.15, hold: { minimum: 0.75, maximum: 1.3 }, fall: 0.15,
          swings: [{ angles: { chest: [1.5, 0, 0], leftShoulder: [0, 2, 0], rightShoulder: [0, 2, 0] }, repeat: { count: 9 } }],
        },
        {
          name: "shiverAgain", after: { minimum: 0.5, maximum: 1.2 }, rise: 0.15, hold: { minimum: 0.75, maximum: 1.3 }, fall: 0.15,
          swings: [{ angles: { chest: [1.5, 0, 0], leftShoulder: [0, 2, 0], rightShoulder: [0, 2, 0] }, repeat: { count: 9 } }],
        },
      ],
    },

    /** The palms rub the upper arms between two hard fits. */
    freezing: {
      settle: 0.4, release: 0.4, face: CARRIAGE_FACES.freezing, hands: HANDS.crossed, angles: HUDDLED,
      habits: [
        {
          name: "shiver", after: { minimum: 0.1, maximum: 0.3 }, rise: 0.15, hold: { minimum: 0.75, maximum: 1 }, fall: 0.15,
          swings: [{ angles: { chest: [2, 0, 0], leftShoulder: [0, 3, 0], rightShoulder: [0, 3, 0] }, repeat: { count: 9 } }],
        },
        {
          name: "rub", after: { minimum: 0.1, maximum: 0.3 }, rise: 0.2, hold: 1.2, fall: 0.2, strokes: 3,
          hands: [
            { side: "left", at: { type: "site", site: "upperArmRight" }, touch: true, to: { type: "site", site: "elbowRight" }, touchTo: true },
            { side: "right", at: { type: "site", site: "upperArmLeft" }, touch: true, to: { type: "site", site: "elbowLeft" }, touchTo: true },
          ],
        },
        {
          name: "shiverAgain", after: { minimum: 0.1, maximum: 0.2 }, rise: 0.15, hold: { minimum: 0.75, maximum: 1 }, fall: 0.15,
          swings: [{ angles: { chest: [2, 0, 0], leftShoulder: [0, 3, 0], rightShoulder: [0, 3, 0] }, repeat: { count: 9 } }],
        },
      ],
    },
  } as const satisfies Record<string, Mood<Parameters<typeof coldShiver>[0]>>;

  /** The parameters of {@link seated}. */
  export interface ISeated extends IIdle {
    /**
     * What the body bears on besides its seat and its feet, such as a backrest or a
     * table, and its posture there. It stays upright as entered when absent.
     */
    readonly bearing?: Bearing;

    /** A heel that bounces about its planted ball; both feet are still when absent. */
    readonly heel?: IHeel;
  }

  /** What a body at rest bears on, and its posture there. */
  export type Bearing = Omit<AutoMovieMotionHumanLounge.IBearing, "base">;

  /** A restless heel. */
  export interface IHeel {
    /** The foot. */
    readonly side: AutoMovieHumanSide;

    /**
     * Bounces a minute, as many as come nearest to it while the bearing lasts.
     *
     * @exclusiveMinimum 0
     */
    readonly perMinute: number;

    /**
     * Degrees the heel lifts about the ball.
     *
     * @exclusiveMinimum 0
     */
    readonly degrees: number;
  }

  /**
   * Pass the time on a seat that stays put.
   *
   * @param props The mood, such as one of {@link SEATED}, and the seconds.
   * @returns The play, which stays seated.
   */
  export function seated(props: ISeated): IAutoMovieMotionHumanPlay {
    const { bearing, heel, ...idle } = props;
    const besides: readonly IAutoMovieMotionHumanOperand<string>[] = heel === undefined
      ? []
      : [
          AutoMovieMotionHumanFoot.bounce<string>({
            side: heel.side,
            start: "carried",
            end: "carriedEnd",
            angle: heel.degrees,
            count: pacedCount(
              heel.perMinute,
              idle.hold - idle.settle - idle.release,
            ),
          }),
        ];
    return bearing === undefined
      ? idlePlay({
          name: "idleSeated",
          idle,
          base: AutoMovieMotionHumanBase.requireStationarySeatAndFeet(),
          besides,
        })
      : borne("idleSeated", idle, { ...bearing, base: "seated" }, besides);
  }

  /** Moods on a seat. The numbers are authored choices. */
  export const SEATED = {
    /** At rest, a palm on each thigh. */
    neutral: { settle: 0.6, release: 0.6, hands: HANDS.thighs },

    /** Bent ahead to somebody. State who with `gaze`. */
    attentive: {
      settle: 0.6, release: 0.6, face: CARRIAGE_FACES.attentive, hands: HANDS.thighs,
      angles: { spine: [14, 0, 0], chest: [8, 0, 0], neck: [-8, 0, 0], head: [-6, 0, 0] },
      habits: [
        { name: "nod", after: { minimum: 0.6, maximum: 1.4 }, rise: 0.2, hold: 0.05, fall: 0.3, angles: { head: [7, 0, 0] } },
      ],
    },

    /** The hands clasped, a heel that will not stop, looks aside. */
    nervous: {
      settle: 0.5, release: 0.5, face: CARRIAGE_FACES.worried, hands: HANDS.claspedFront,
      angles: { chest: [6, 0, 0], leftShoulder: [6, 6, 0], rightShoulder: [6, 6, 0] },
      heel: { side: "right", perMinute: 215, degrees: 12 },
      habits: [
        { name: "dartLeft", after: { minimum: 0.4, maximum: 1 }, rise: 0.2, hold: 0.3, fall: 0.2, angles: { neck: [0, 0, 10], head: [0, 0, 16] } },
        { name: "dartRight", after: { minimum: 0.4, maximum: 1 }, rise: 0.2, hold: 0.3, fall: 0.2, angles: { neck: [0, 0, -10], head: [0, 0, -16] } },
      ],
    },

    /** Slumped, the chin in the right palm, a sigh. */
    bored: {
      settle: 0.8, release: 0.6, face: CARRIAGE_FACES.bored,
      angles: { spine: [14, 0, 0], chest: [10, 0, 0], neck: [4, 0, 0] },
      hands: [{ side: "right", fingers: "eased", at: { type: "site", site: "chin" }, touch: true }, HANDS.thighs[0]],
      habits: [{ ...AutoMovieMotionHumanFidget.SEATED.sigh, name: "sigh", after: { minimum: 0.5, maximum: 1.5 } }],
    },

    /** Upright, the hands folded in the lap. */
    formal: {
      settle: 0.6, release: 0.6, hands: HANDS.claspedFront,
      angles: { chest: [-4, 0, 0], leftShoulder: [-5, 0, 0], rightShoulder: [-5, 0, 0] },
    },

    /** Sunk into oneself, the head hanging, the breath heavy. */
    exhausted: {
      settle: 0.8, release: 0.7, face: CARRIAGE_FACES.panting, hands: HANDS.thighs,
      angles: { spine: [12, 0, 0], chest: [14, 0, 0], neck: [12, 0, 0], head: [10, 0, 0] },
      swings: [{
        angles: { chest: [-5, 0, 0], leftShoulder: [0, 5, 0], rightShoulder: [0, 5, 0] }, repeat: { perMinute: BREATHLESS },
      }],
    },
  } as const satisfies Record<string, Mood<ISeated>>;

  /** The parameters of {@link leaning}. */
  export interface ILeaning extends IIdle {
    /** What the body leans on, and its posture there. */
    readonly bearing: Bearing & Required<Pick<Bearing, "against">>;
  }

  /**
   * Lean on a wall or a counter from both feet.
   *
   * Stand the performer as far from it as the feet are to stay. A foot that crosses
   * the other or goes up on the wall is one of `bearing.feet`.
   *
   * @param props What bears the lean, the mood and the seconds.
   * @returns The play, which stands upright again at its end.
   */
  export function leaning(props: ILeaning): IAutoMovieMotionHumanPlay {
    const { bearing, ...idle } = props;
    return borne("idleLeaning", idle, { ...bearing, base: "standing" });
  }

  /** The bearing of a lean against each kind of support. The numbers are authored choices. */
  export const LEANING = {
    /** The upper back to a wall, the arms crossed. */
    backAgainstWall: { posture: { pitch: -9, joints: {} }, hands: HANDS.crossed },

    /** The left shoulder to a wall, the right hand in its pocket. */
    leftShoulder: { posture: { pitch: 0, roll: -8, joints: {} }, hands: [HANDS.pockets[1]] },

    /** Both forearms on a counter; they are its supports, so the hands stay free. */
    forearms: { posture: { pitch: 32, joints: {} }, hands: [] },
  } as const satisfies Record<string, Pick<Bearing, "posture"> & Required<Pick<IIdle, "hands">>>;

  /** The parameters of {@link lying}. */
  export interface ILying extends IIdle {
    /** The leg that lies over the other ankle; the legs stay as entered when absent. */
    readonly cross?: AutoMovieHumanSide;
  }

  /**
   * Stay lying as entered, asleep or awake.
   *
   * @param props The state, such as one of {@link LYING}, and the seconds.
   * @returns The play, which stays lying.
   */
  export function lying(props: ILying): IAutoMovieMotionHumanPlay {
    const { cross, ...idle } = props;
    return idlePlay({
      name: "idleLying", idle, base: AutoMovieMotionHumanBase.lie(),
      ...(cross === undefined ? {} : { besides: [AutoMovieMotionHumanReach.leg<string>({
        side: cross, back: "end",
        stages: [{
          type: "goal", start: "carried", end: "carriedEnd",
          goal: {
            effector: { type: "shin", side: cross, at: 1 },
            target: cross === "left"
              ? { type: "place", name: "segmentSkin", bone: "rightLowerLeg", child: "rightFoot", inset: 0.9, outward: UPWARD }
              : { type: "place", name: "segmentSkin", bone: "leftLowerLeg", child: "leftFoot", inset: 0.9, outward: UPWARD },
            align: "contact",
          },
        }],
      })] }),
    });
  }

  /** Out of the front of a shin. */
  const UPWARD = { x: 0, y: 0, z: 1 } as const;

  /** States of somebody lying on the back. The numbers are authored choices. */
  export const LYING = {
    /** Asleep; the head rolls over once. */
    asleep: {
      settle: 0.8, release: 0.8, face: CARRIAGE_FACES.asleep,
      habits: [
        { name: "stir", after: { minimum: 0.8, maximum: 2 }, rise: 0.8, hold: 0.4, fall: 0.8, angles: { neck: [0, 0, 8], head: [0, 0, 10] } },
      ],
    },

    /** Awake and at peace. */
    awakeCalm: { settle: 0.6, release: 0.6, face: CARRIAGE_FACES.content },

    /** Awake against one's will: the head turns from side to side, then a sigh. */
    awakeRestless: {
      settle: 0.4, release: 0.4, face: CARRIAGE_FACES.strained,
      habits: [
        { name: "turnLeft", after: { minimum: 0.1, maximum: 0.4 }, rise: 0.5, hold: 0.2, fall: 0.4, angles: { neck: [0, 0, 14], head: [0, 0, 18] } },
        { name: "turnRight", after: { minimum: 0.1, maximum: 0.3 }, rise: 0.5, hold: 0.2, fall: 0.4, angles: { neck: [0, 0, -14], head: [0, 0, -18] } },
        { ...HABITS.sigh, name: "sigh", after: { minimum: 0.1, maximum: 0.3 }, rise: 0.6, fall: 0.6 },
      ],
    },

    /** At leisure, the hands behind the head, the left ankle over the right. */
    lounging: { settle: 0.9, release: 0.8, face: CARRIAGE_FACES.content, hands: HANDS.behindHead, cross: "left" },
  } as const satisfies Record<string, Mood<ILying>>;

  /** The parameters of {@link sofaLoungeSprawl}. */
  export interface ISprawl extends IIdle {
    /** The sofa or armchair sat on. Its `back` bears the body and its `backTopDrape` the arm. */
    readonly seat: string;

    /** The arm along the top of the backrest. */
    readonly arm: AutoMovieHumanSide;

    /** The pitch, negative back, and the joints the supports do not decide. */
    readonly posture: Bearing["posture"];

    /** Where the legs go, such as one of {@link LEGS}. */
    readonly legs: NonNullable<Bearing["feet"]>;
  }

  /**
   * Sprawl in a sofa, one arm along the top of its back.
   *
   * @param props The sofa, the arm, the legs, the mood and the seconds.
   * @returns The play, which sits as entered again at its end.
   */
  export function sofaLoungeSprawl(props: ISprawl): IAutoMovieMotionHumanPlay {
    const { seat, arm, posture, legs, hands = [], ...idle } = props;
    return borne(
      "sofaLoungeSprawl",
      {
        ...idle,
        hands: [
          ...hands,
          {
            side: arm,
            fingers: "eased",
            at: { type: "site", entity: seat, site: "backTopDrape" },
            touch: true,
          },
        ],
      },
      {
        base: "seated",
        posture,
        against: [
          {
            effector: { type: "back" },
            on: { type: "site", entity: seat, site: "back" },
          },
        ],
        feet: legs,
      },
    );
  }

  /** Where the legs of a seated body go from the entered soles. The places are authored choices. */
  export const LEGS = {
    /** Both feet out ahead. */
    stretched: {
      left: { on: { type: "proportional", of: { type: "site", site: "soleLeft" }, axes: "heading", z: { shares: { shank: 0.6 } } }, lift: 0.04 },
      right: { on: { type: "proportional", of: { type: "site", site: "soleRight" }, axes: "heading", z: { shares: { shank: 0.6 } } }, lift: 0.04 },
    },

    /** The left foot out ahead and the right one past it on the other side. */
    crossed: {
      left: { on: { type: "proportional", of: { type: "site", site: "soleLeft" }, axes: "heading", z: { shares: { shank: 0.5 } } }, lift: 0.04 },
      right: {
        on: {
          type: "proportional", of: { type: "site", site: "soleLeft" }, axes: "heading",
          x: { shares: { footBreadth: 1.2 } }, z: { shares: { shank: 0.5, footLength: 0.5 } },
        },
        lift: 0.12,
      },
    },

    /** Both feet in toward the seat of somebody on the floor, flat at its height, the knees up. */
    drawnUp: {
      left: {
        on: {
          type: "proportional", of: { type: "site", site: "soleLeft" }, axes: "heading",
          y: { from: { type: "site", site: "seat" } }, z: { shares: { thigh: -0.7 } },
        },
        lift: 0.03,
      },
      right: {
        on: {
          type: "proportional", of: { type: "site", site: "soleRight" }, axes: "heading",
          y: { from: { type: "site", site: "seat" } }, z: { shares: { thigh: -0.7 } },
        },
        lift: 0.03,
      },
    },
  } as const satisfies Record<string, NonNullable<Bearing["feet"]>>;

  /** The parameters of {@link curlUpWithPillow}. */
  export interface ICurl extends Omit<IIdle, "hands"> {
    /** The posture, the place of each drawn-up foot on the seat and what the side leans on. */
    readonly bearing: Bearing & Required<Pick<Bearing, "feet">>;

    /** The pillow and where it is hugged. */
    readonly pillow: IPillow;
  }

  /** A pillow in the arms. */
  export interface IPillow
    extends
      Pick<IAutoMovieMotionHumanCustody.IMove<string>, "prop" | "lead">,
      Pick<IAutoMovieMotionHumanCustody.IKey<string>, "pose" | "against"> {
    /** The other hand on the pillow, from `carried` to `carriedEnd`; none when absent. */
    readonly support?: Omit<IAutoMovieMotionHumanCustody.ISupport<string>, "start" | "end">;
  }

  /**
   * Curl up on a sofa with the legs drawn in and a pillow hugged to the chest.
   *
   * @param props The seat's bearing, the pillow, the mood and the seconds. The pillow's
   *   pose is in the frame of the performer's own sternum, and `lead` holds it as the
   *   action is entered.
   * @returns The play. The pillow is still held at its end.
   */
  export function curlUpWithPillow(props: ICurl): IAutoMovieMotionHumanPlay {
    const { bearing, pillow: { prop, lead, support, ...hugged }, ...idle } = props;
    return borne("curlUpWithPillow", idle, { ...bearing, base: "seated" }, [
      AutoMovieMotionHumanCustody.move<string>({
        prop,
        lead,
        frame: { type: "site", site: "sternum" },
        recourse: [],
        path: [
          { time: "carried", ...hugged },
          { time: "carriedEnd", ...hugged },
        ],
        ...(support === undefined ? {} : { support: { ...support, start: "carried", end: "carriedEnd" } }),
      }),
    ]);
  }

  /** The parameters of {@link floorHugKnees}. */
  export interface IHugKnees extends Omit<IIdle, "hands"> {
    /** The posture and the feet, such as {@link LEGS} `drawnUp`. */
    readonly bearing: Omit<Bearing, "wraps"> & Required<Pick<Bearing, "feet">>;

    /** The knee the chin rests on; the head stays up when absent. */
    readonly chin?: AutoMovieHumanSide;
  }

  /**
   * Hug the knees on the floor, each hand on the other shin.
   *
   * @param props The bearing, the chin, the mood and the seconds. Sit the performer
   *   on the floor before it.
   * @returns The play, which sits as entered again at its end.
   */
  export function floorHugKnees(props: IHugKnees): IAutoMovieMotionHumanPlay {
    const { bearing, chin, ...idle } = props;
    return borne(
      "floorHugKnees",
      idle,
      {
        ...bearing,
        base: "seated",
        wraps: [
          { side: "left", on: { type: "site", site: "shinRight" } },
          { side: "right", on: { type: "site", site: "shinLeft" } },
        ],
      },
      chin === undefined
        ? []
        : [
            AutoMovieMotionHumanTrunk.head<string>({
              goal: {
                effector: { type: "head", point: "chin" },
                target: {
                  type: "site",
                  site: chin === "left" ? "kneeLeft" : "kneeRight",
                },
                align: "contact",
              },
              start: "start",
              time: "carried",
              holdEnd: "carriedEnd",
              end: "end",
            }),
          ],
    );
  }

  /** The parameters of {@link officeChairSwivelLean}. */
  export interface ISwivel extends Omit<IIdle, "habits"> {
    /** The chair sat on, with the hinges `swivel` and `recline` and the site `seat`. */
    readonly chair: string;

    /** Degrees the backrest goes back; it stays when absent. */
    readonly recline?: number;

    /**
     * The turns of the chair, in order.
     *
     * @minItems 1
     */
    readonly turns: readonly ITurn[];

    /**
     * What each sole rests on while the chair turns, such as its own footrest; the
     * floor where it was entered when absent.
     */
    readonly feet?: IAutoMovieMotionHumanBase.IRide<string>["feet"];
  }

  /** One turn of a chair: out over `rise`, there for `hold`, on over `fall`. */
  export interface ITurn extends Pick<
    AutoMovieMotionHumanFidget.IHabit,
    "name" | "after" | "rise" | "hold" | "fall"
  > {
    /** Degrees from the chair's entered heading, positive to the left, held at `<name>Held`. */
    readonly degrees: number;

    /** Degrees from the entered heading that it is at from `<name>End` on. */
    readonly settled: number;
  }

  /**
   * Lean back in an office chair and let it turn.
   *
   * @param props The chair, its turns, the bearing and the seconds.
   * @returns The play, which stays on the chair wherever the last turn leaves it.
   */
  export function officeChairSwivelLean(
    props: ISwivel,
  ): IAutoMovieMotionHumanPlay {
    const { chair, recline, turns, feet, ...idle } = props;
    const swivel: IAutoMovieMotionHumanDriveKey<string>[] = [
      { time: "start", travel: 0 },
    ];
    let heading: number = 0;
    for (const { name, degrees, settled } of turns) {
      swivel.push(
        { time: name, travel: heading, stop: true },
        { time: `${name}Held`, travel: degrees, stop: true },
        { time: `${name}Leave`, travel: degrees, stop: true },
        { time: `${name}End`, travel: settled, stop: true },
      );
      heading = settled;
    }
    return idlePlay({
      name: "officeChairSwivelLean",
      idle: { ...idle, habits: turns.map(({ name, after, rise, hold, fall }) => ({ name, after, rise, hold, fall })) },
      base: AutoMovieMotionHumanBase.ride<string>({
        site: { type: "site", entity: chair, site: "seat" }, posture: "seat", ...(feet === undefined ? {} : { feet }),
      }),
      besides: [
        AutoMovieMotionHumanMechanism.drive<string>({ prop: chair, articulation: "swivel", keys: swivel }),
        ...(recline === undefined ? [] : [AutoMovieMotionHumanMechanism.drive<string>({
          prop: chair, articulation: "recline",
          keys: [
            { time: "start", travel: 0 },
            { time: "carried", travel: recline, stop: true },
            { time: "carriedEnd", travel: recline, stop: true },
            { time: "end", travel: 0, stop: true },
          ],
        })]),
      ],
    });
  }

  /** Ways to sit in an office chair. The numbers are authored choices. */
  export const SWIVEL = {
    /** Leaned back with the hands behind the head, a little to the left and to the right. */
    idle: {
      settle: 0.8, release: 0.8, recline: 15, hands: HANDS.behindHead, face: GESTURE_FACES.thoughtful,
      angles: { spine: [-9, 0, 0], chest: [-6, 0, 0] },
      turns: [
        { name: "left", after: { minimum: 0.1, maximum: 0.3 }, rise: 0.8, hold: 0.1, fall: 0.8, degrees: 25, settled: 0 },
        { name: "right", after: { minimum: 0.05, maximum: 0.1 }, rise: 0.8, hold: 0.1, fall: 0.8, degrees: -25, settled: 0 },
      ],
    },
  } as const satisfies Record<string, Omit<ISwivel, "hold" | "chair">>;

  /** What the performer of each mood does over all their actions. */
  type Layers = NonNullable<IAutoMovieMotionPerformance.IPerformer["layers"]>;

  /**
   * Breath, blinks and sway of each mood, for `layers` of the performer. The rates
   * are a minute's and are authored choices.
   */
  export const LAYERS: Readonly<Record<keyof typeof STANDING | "asleep", Layers>> = {
    neutral: [
      { type: "breath" },
      { type: "eyes", blinkRate: 15, fixationScan: "environment" },
      {
        type: "idle",
        sway: { rate: 8, forward: 0.008, sideways: 0.006 },
        headDrift: { rate: 8, amplitude: 2 },
      },
    ],
    listening: [
      { type: "breath" },
      { type: "eyes", blinkRate: 12, fixationScan: "faceTriangle" },
      { type: "idle", sway: { rate: 6, forward: 0.006, sideways: 0.005 } },
    ],
    waiting: [
      { type: "breath" },
      { type: "eyes", blinkRate: 15, fixationScan: "environment" },
      {
        type: "idle",
        sway: { rate: 9, forward: 0.012, sideways: 0.012 },
        headDrift: { rate: 10, amplitude: 4 },
        allowGazeDrift: 14,
      },
    ],
    nervous: [
      { type: "breath", rate: 20 },
      {
        type: "eyes",
        blinkRate: 32,
        doubleBlinks: 0.2,
        fixationScan: "environment",
      },
      {
        type: "idle",
        sway: { rate: 20, forward: 0.012, sideways: 0.012 },
        headDrift: { rate: 24, amplitude: 3 },
        allowGazeDrift: 16,
      },
    ],
    bored: [
      { type: "breath", rate: 11 },
      { type: "eyes", blinkRate: 9, fixationScan: "environment" },
      {
        type: "idle",
        sway: { rate: 5, forward: 0.012, sideways: 0.015 },
        headDrift: { rate: 5, amplitude: 5 },
        allowGazeDrift: 18,
      },
    ],
    confident: [
      { type: "breath", rate: 12 },
      { type: "eyes", blinkRate: 9, fixationScan: "still" },
      { type: "idle", sway: { rate: 5, forward: 0.004, sideways: 0.004 } },
    ],
    exhausted: [
      { type: "breath", rate: BREATHLESS },
      { type: "eyes", blinkRate: 8, fixationScan: "still" },
      {
        type: "idle",
        sway: { rate: 9, forward: 0.018, sideways: 0.012 },
        headDrift: { rate: 6, amplitude: 3 },
      },
    ],
    cold: [
      { type: "breath", rate: 20 },
      { type: "eyes", blinkRate: 20, fixationScan: "still" },
      { type: "idle", sway: { rate: 14, forward: 0.008, sideways: 0.01 } },
    ],
    alert: [
      { type: "breath", rate: 16 },
      {
        type: "eyes",
        blinkRate: 7,
        fixationScan: "environment",
        saccadeBlinkCoupling: true,
      },
      {
        type: "idle",
        sway: { rate: 10, forward: 0.006, sideways: 0.006 },
        allowGazeDrift: 12,
      },
    ],
    asleep: [{ type: "breath", rate: 10 }],
  };

  /** Pass the time over both planted feet. */
  function onFeet(name: string, props: IStanding): IAutoMovieMotionHumanPlay {
    const { on, sway, knees, ...idle } = props;
    return idlePlay({
      name, idle,
      base: AutoMovieMotionHumanBase.stand<string>({
        ...(on === undefined ? {} : { on }), ...(sway === undefined ? {} : { sway }),
      }),
      ...(knees === undefined ? {} : { besides: [AutoMovieMotionHumanTrunk.crouch<string>({
        start: "start", end: "end", rise: { start: "start", end: "carried" }, fall: { start: "carriedEnd", end: "end" },
        depth: { type: "knee", degrees: knees.degrees }, pitch: knees.pitch,
      })] }),
    });
  }

  /** Pass the time on further supports, which bear from `carried` to `carriedEnd`. */
  function borne(
    name: string,
    idle: IIdle,
    bearing: AutoMovieMotionHumanLounge.IBearing,
    besides: readonly IAutoMovieMotionHumanOperand<string>[] = [],
  ): IAutoMovieMotionHumanPlay {
    return idlePlay({
      name,
      idle,
      base: AutoMovieMotionHumanLounge.bear(bearing),
      besides,
      names: { carried: "lounging", carriedEnd: "leaving" },
    });
  }
}

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieVector3,
  IAutoMovieMotionHumanStep as Step,
} from "@automovie/interface";

import { CARRIAGE_FACES } from "../../../internal/carriage/CARRIAGE_FACES";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import { readPlace } from "../../../internal/gesture/readPlace";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanCarriage as Carriage } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanCarriage";
import { AutoMovieMotionHumanPace as Pace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanProxemics as Proxemics } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanProxemics";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";

/**
 * Routes whose clock runs from the same travel operation that places the feet.
 *
 * A styled gait takes its steps and its carriage from the author. Named styles are
 * exported values spread into the parameters, and every number of theirs can be
 * replaced.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanGait.trudge({ ...AutoMovieMotionHumanGait.TRUDGE, to: home });
 *   ```
 */
export namespace AutoMovieMotionHumanGait {
  /** A route with the gait and the carriage it is walked in. */
  export interface IRoute
    extends
      Omit<IAutoMovieMotionHumanWalkParams, "pace">,
      Pick<IAutoMovieMotionHumanBase.IRoute, "gait" | "within"> {
    /**
     * The bearing, the face, the resting hands and what happens in passing, reached
     * at `carried` and left at `carriedEnd`. The body walks as its gait has it when
     * absent.
     */
    carriage?: Carriage.ICarriage;
  }

  export type IStrideRow = IRoute & Required<Pick<IRoute, "stride" | "armSwing">>;
  export type ICarriageRow = IRoute & Required<Pick<IRoute, "elbows" | "armSwing">>;
  export type IRunRow = Omit<IAutoMovieMotionHumanRun.IParams, "pace">;

  /** The person and the walk; the act states the side and whether their pace is kept. */
  export interface IPursuit extends Omit<
    IAutoMovieMotionHumanApproach.IParams,
    "from" | "at" | "track"
  > {
    /**
     * Metres from the walker's chest to the target. Each act names its own when absent.
     *
     * @minimum 0
     */
    at?: number;
  }

  /** A walk whose pace belongs to its style. */
  export interface IStyledWalk
    extends IRoute, Required<Pick<IAutoMovieMotionHumanWalkParams, "pace">> {
    carriage: Carriage.ICarriage;
  }

  /** A look at the height of the eyes, these metres to the left of the hips and ahead of them, wherever the walk goes. */
  const toward = <X extends number, Z extends number>(x: X, z: Z) => ({
    type: "proportional",
    of: { type: "link", link: "hips" },
    axes: "heading",
    x: { metres: x },
    y: { shares: { eyeHeight: 1, hipHeight: -1 } },
    z: { metres: z },
  } as const);

  /** The numbers of a style, without the place it is walked to. */
  type Style<Props extends { to: IAutoMovieVector3 }> = Omit<Props, "to">;

  /** Keep the authored heel elevation and swing throughout the approach. */
  export function tiptoe(
    props: IRoute & Pick<IAutoMovieMotionHumanWalkParams, "pace"> & {
      gait: NonNullable<IAutoMovieMotionHumanBase.IRoute["gait"]> & { heels: number };
    },
  ): IAutoMovieMotionHumanPlay {
    return styled("tiptoe", props);
  }

  /** Up on the balls of the feet, the arms a little out. The numbers are authored choices. */
  export const TIPTOE = {
    pace: Pace.SLOW,
    stride: 0.8,
    armSwing: 0.3,
    elbows: 12,
    gait: { heels: 28 },
    carriage: {
      settle: 0.4,
      release: 0.4,
      angles: { neck: [4, 0, 0] },
      face: CARRIAGE_FACES.alert,
    },
  } as const satisfies Style<Parameters<typeof tiptoe>[0]>;

  /** Walk at `Pace.SLOW` with the performer's authored stride and swing. */
  export function stroll(props: IStrideRow): IAutoMovieMotionHumanPlay {
    return styled("stroll", { ...props, pace: Pace.SLOW });
  }

  /**
   * At leisure, looking about once to each side. The numbers are authored choices.
   *
   * Put the hands of `AutoMovieMotionHumanCarriage.HANDS.pockets` or `.behindBack`
   * into the carriage for the other two ways to stroll.
   */
  export const STROLL = {
    stride: 0.95,
    armSwing: 0.95,
    carriage: {
      settle: 0.6,
      release: 0.6,
      angles: { chest: [-2, 0, 0] },
      face: CARRIAGE_FACES.content,
      swings: [
        {
          angles: { neck: [0, 0, 10], head: [0, 0, 10] },
          repeat: { count: 1, opposite: true },
        },
      ],
    },
  } as const satisfies Style<IStrideRow>;

  /** Walk at `Pace.FAST`, which keeps a walking support pattern. */
  export function hurry(props: IStrideRow): IAutoMovieMotionHumanPlay {
    return styled("hurry", { ...props, pace: Pace.FAST });
  }

  /** Late, and showing it. The numbers are authored choices. */
  export const HURRY = {
    stride: 1.08,
    armSwing: 1.2,
    gait: { lean: 5, arms: { shoulder: 18, elbow: 55, swing: 10 } },
    carriage: {
      settle: 0.4,
      release: 0.4,
      angles: { neck: [4, 0, 0] },
      face: CARRIAGE_FACES.strained,
    },
  } as const satisfies Style<IStrideRow>;

  /** Walk at `Pace.SLOW` on the shortened step and reduced swing stated. */
  export function trudge(props: IStrideRow): IAutoMovieMotionHumanPlay {
    return styled("trudge", { ...props, pace: Pace.SLOW });
  }

  /**
   * Worn out: short low steps, both feet long on the floor, the back round and the
   * head down. The numbers are authored choices.
   */
  export const TRUDGE = {
    stride: 0.78,
    armSwing: 0.25,
    gait: {
      swing: 0.7,
      lift: 0.02,
      toeClearance: 0.015,
      arms: { shoulder: 15, elbow: 8, swing: 0 },
    },
    carriage: {
      settle: 0.6,
      release: 0.6,
      face: GESTURE_FACES.defeated,
      angles: {
        chest: [14, 0, 0],
        neck: [8, 0, 0],
        head: [8, 0, 0],
        leftShoulder: [10, -4, 0],
        rightShoulder: [10, -4, 0],
      },
    },
  } as const satisfies Style<IStrideRow>;

  /** Walk at `Pace.NORMAL` with the authored elbow bend and arm swing. */
  export function swagger(props: ICarriageRow): IAutoMovieMotionHumanPlay {
    return styled("swagger", { ...props, pace: Pace.NORMAL });
  }

  /** The chest out, the shoulders back and the chin up. The numbers are authored choices. */
  export const SWAGGER = {
    stride: 1.08,
    armSwing: 1.3,
    elbows: 10,
    width: 0.115,
    carriage: {
      settle: 0.5,
      release: 0.5,
      face: CARRIAGE_FACES.smirk,
      angles: {
        chest: [-6, 0, 0],
        head: [-5, 0, 0],
        leftShoulder: [-8, 0, 0],
        rightShoulder: [-8, 0, 0],
      },
    },
  } as const satisfies Style<ICarriageRow>;

  /**
   * Walk where one would rather not be: small steps, the arms kept close.
   *
   * @param props The route and the style, such as {@link TIMID}.
   * @returns The play.
   */
  export function timidWalk(props: IStyledWalk): IAutoMovieMotionHumanPlay {
    return styled("timidWalk", props);
  }

  /** Small and drawn in, with two quick looks aside. The numbers are authored choices. */
  export const TIMID = {
    pace: Pace.SLOW,
    stride: 0.73,
    armSwing: 0.2,
    width: 0.06,
    carriage: {
      settle: 0.5,
      release: 0.5,
      face: CARRIAGE_FACES.worried,
      angles: {
        chest: [8, 0, 0],
        neck: [6, 0, 0],
        leftShoulder: [12, 8, 0],
        rightShoulder: [12, 8, 0],
      },
      moments: [
        {
          name: "dartLeft",
          after: 0.4,
          rise: 0.2,
          hold: 0.25,
          fall: 0.25,
          gaze: { target: toward(3, 3), recruit: "head" },
        },
        {
          name: "dartRight",
          after: 0.5,
          rise: 0.2,
          hold: 0.25,
          fall: 0.25,
          gaze: { target: toward(-3, 3), recruit: "head" },
        },
      ],
    },
  } as const satisfies Style<IStyledWalk>;

  /**
   * Creep along unheard: the forefoot down first, the hips low.
   *
   * @param props The route and the style, such as one of {@link SNEAKS}. A walk
   *   with the back to a wall states `facing` too.
   * @returns The play.
   */
  export function sneak(props: ISneak): IAutoMovieMotionHumanPlay {
    return styled("sneak", props);
  }

  /** The parameters of {@link sneak}. */
  export interface ISneak extends IStyledWalk {
    /** The heels off the floor, and the hips `bob.mean` below their walking height. */
    gait: NonNullable<IRoute["gait"]> & Required<Pick<NonNullable<IRoute["gait"]>, "heels" | "bob">>;
  }

  /** Ways to go unheard. The numbers are authored choices. */
  export const SNEAKS = {
    /** Low, the open hands ready before the body. */
    crouchCreep: {
      pace: Pace.SLOW, stride: 0.7, armSwing: 0,
      gait: { heels: 15, swing: 0.7, lift: 0.08, lean: 14, bob: { mean: -0.12, amplitude: 0 }, arms: { shoulder: 0, elbow: 0, swing: 0 } },
      carriage: {
        settle: 0.6, release: 0.6, face: CARRIAGE_FACES.alert, angles: { neck: [-6, 0, 0], head: [-6, 0, 0] },
        hands: Carriage.HANDS.ready,
        swings: [{ angles: { neck: [0, 0, 12], head: [0, 0, 14] }, repeat: { count: 1, opposite: true } }],
      },
    },

    /** Sideways with the back to a wall, the palms turned to it. */
    wallHug: {
      pace: Pace.SLOW, stride: 0.6, armSwing: 0,
      gait: { heels: 10, swing: 0.7, bob: { mean: -0.05, amplitude: 0 } },
      carriage: {
        settle: 0.6, release: 0.6, face: CARRIAGE_FACES.alert, angles: { chest: [-3, 0, 0] },
        hands: [
          { side: "left", at: { out: 1.7, up: -1.1, ahead: -0.2, fingers: { x: 0.5, y: -1, z: 0 }, palm: { x: 0, y: 0, z: -1 } } },
          { side: "right", at: { out: 1.7, up: -1.1, ahead: -0.2, fingers: { x: 0.5, y: -1, z: 0 }, palm: { x: 0, y: 0, z: -1 } } },
        ],
      },
    },
  } as const satisfies Record<string, Style<ISneak>>;

  /**
   * Walk as fast as a walk goes, driven by bent arms.
   *
   * @param props The route and the style, such as {@link POWER_WALK}.
   * @returns The play. One foot is always on the ground.
   */
  export function powerWalk(props: IStyledWalk): IAutoMovieMotionHumanPlay {
    return styled("powerWalk", props);
  }

  /** On a mission. The numbers are authored choices. */
  export const POWER_WALK = {
    pace: Pace.FAST,
    stride: 1.12,
    armSwing: 1.35,
    gait: { lean: 7, arms: { shoulder: 18, elbow: 85, swing: 10 } },
    carriage: { settle: 0.4, release: 0.4, face: GESTURE_FACES.determined },
  } as const satisfies Style<IStyledWalk>;

  /**
   * Run for one's life.
   *
   * @param props The route and the style, such as {@link PANIC}.
   * @returns The play. Each look back is there from `<name>Held` to `<name>Leave`.
   */
  export function panickedRun(props: IPanickedRun): IAutoMovieMotionHumanPlay {
    return styled("panickedRun", props, "run");
  }

  /** The parameters of {@link panickedRun}. */
  export interface IPanickedRun extends IStyledWalk {
    /** A pace with a flight in it. */
    pace: IAutoMovieMotionHumanRun.IParams["pace"];
  }

  /**
   * The shoulders up, the arms out, the steps uneven and one look over the left
   * shoulder. The numbers are authored choices.
   *
   * @todo The compiler refuses `gait.scatter`, steps whose length, width and time differ by
   *   stated shares. The numbers here then play as they stand.
   */
  export const PANIC = {
    pace: Pace.RUN,
    stride: 0.88,
    armSwing: 1.3,
    elbows: 24,
    gait: {
      lean: 10,
      arms: { shoulder: 35, elbow: 80, swing: 19 },
      scatter: { length: 0.1, width: 0.03, period: 0.06 },
    },
    carriage: {
      settle: 0.3,
      release: 0.3,
      face: CARRIAGE_FACES.terrified,
      angles: {
        leftShoulder: [0, 12, 0],
        rightShoulder: [0, 12, 0],
        neck: [-5, 0, 0],
      },
      moments: [
        {
          name: "lookBack",
          after: 0.4,
          rise: 0.25,
          hold: 0.3,
          fall: 0.25,
          gaze: { target: toward(5, -3), recruit: "trunk" },
        },
      ],
    },
  } as const satisfies Style<IPanickedRun>;

  /**
   * March at somebody in a rage, the fists clenched.
   *
   * @param props The route and the style, such as {@link ANGRY}.
   * @returns The play.
   */
  export function angryMarch(props: IStyledWalk): IAutoMovieMotionHumanPlay {
    return styled("angryMarch", props);
  }

  /** Straight at them. The numbers are authored choices. */
  export const ANGRY = {
    pace: Pace.FAST,
    stride: 1.05,
    armSwing: 1.2,
    elbows: 8,
    gait: { lean: 8, arms: { shoulder: 18, elbow: 40, swing: 12 } },
    carriage: {
      settle: 0.3,
      release: 0.4,
      face: CARRIAGE_FACES.scowling,
      digits: { left: "fist", right: "fist" },
      angles: {
        neck: [6, 0, 0],
        leftShoulder: [6, 6, 0],
        rightShoulder: [6, 6, 0],
      },
    },
  } as const satisfies Style<IStyledWalk>;

  /**
   * March on parade, every step called.
   *
   * @param props The route and the style, such as {@link PARADE}. A `cadence` locks
   *   the steps to a drum.
   * @returns The play.
   */
  export function formalParadeMarch(props: IParade): IAutoMovieMotionHumanPlay {
    return styled("formalParadeMarch", props);
  }

  /** The parameters of {@link formalParadeMarch}. */
  export interface IParade extends IStyledWalk {
    gait: NonNullable<IRoute["gait"]> & { called: true };
  }

  /** Erect, straight arms to the height of the waist. The numbers are authored choices. */
  export const PARADE = {
    pace: Pace.NORMAL,
    armSwing: 1,
    gait: {
      called: true,
      unevenness: 0,
      lean: 0,
      arms: { shoulder: 38, elbow: 0, swing: 0 },
    },
    carriage: {
      settle: 0.3,
      release: 0.3,
      angles: { chest: [-3, 0, 0], neck: [-2, 0, 0] },
      face: GESTURE_FACES.stern,
    },
  } as const satisfies Style<IParade>;

  /**
   * Stagger on at the end of one's strength.
   *
   * @param props The route and the style, such as {@link EXHAUSTED}.
   * @returns The play. The trunk pitches ahead in each moment and is caught again.
   */
  export function exhaustedStumble(
    props: IStyledWalk,
  ): IAutoMovieMotionHumanPlay {
    return styled("exhaustedStumble", props);
  }

  /**
   * Spent, the feet dragging, the body pitching ahead once. The numbers are authored choices.
   *
   * @todo The compiler refuses `gait.drift`, a body that wanders about its route, and
   *   `gait.scatter`, steps that differ. The numbers here then play as they stand.
   */
  export const EXHAUSTED = {
    pace: Pace.SLOW,
    stride: 0.7,
    armSwing: 0.15,
    unevenness: 2,
    gait: {
      swing: 0.65,
      lift: 0.016,
      toeClearance: 0.015,
      bob: { mean: -0.03, amplitude: 0 },
      drift: { across: 0.08, strides: 4 },
      scatter: { length: 0.1, width: 0.03, period: 0.08 },
    },
    carriage: {
      settle: 0.6,
      release: 0.6,
      face: CARRIAGE_FACES.panting,
      angles: {
        chest: [20, 0, 0],
        neck: [12, 0, 0],
        head: [10, 0, 0],
        leftShoulder: [12, -5, 0],
        rightShoulder: [12, -5, 0],
      },
      moments: [
        {
          name: "stumble",
          after: 0.8,
          rise: 0.2,
          hold: 0.15,
          fall: 0.5,
          angles: {
            spine: [14, 0, 0],
            leftUpperArm: [35, 20, 0],
            rightUpperArm: [30, 20, 0],
          },
        },
      ],
    },
  } as const satisfies Style<IStyledWalk>;

  /**
   * Walk drunk or dizzy, off the line and back.
   *
   * @param props The route and the style, such as {@link DRUNK}. A hand that steadies
   *   itself along a wall is a hand of the carriage at the wall's frame.
   * @returns The play. The weave is drawn from the performer's seed.
   */
  export function intoxicatedStagger(
    props: IIntoxicatedStagger,
  ): IAutoMovieMotionHumanPlay {
    return styled("intoxicatedStagger", props);
  }

  /** The parameters of {@link intoxicatedStagger}. */
  export interface IIntoxicatedStagger extends IStyledWalk {
    /** The breadth of the weave and how far the steps differ. */
    gait: NonNullable<IRoute["gait"]> & Required<Pick<NonNullable<IRoute["gait"]>, "drift" | "scatter">>;
  }

  /**
   * Far gone, the arms out for balance, the trunk swaying. The numbers are authored choices.
   *
   * @todo The compiler refuses `gait.drift` and `gait.scatter`, which {@link intoxicatedStagger}
   *   requires. The weave and the steps here then play as they stand.
   */
  export const DRUNK = {
    pace: Pace.SLOW,
    stride: 0.85,
    armSwing: 0.6,
    elbows: 22,
    width: 0.15,
    unevenness: 2.5,
    gait: {
      drift: { across: 0.3, strides: 3 },
      scatter: { length: 0.15, width: 0.05, period: 0.12 },
    },
    carriage: {
      settle: 0.6,
      release: 0.6,
      face: CARRIAGE_FACES.bleary,
      angles: { neck: [6, 0, 0], head: [4, 0, 0] },
      swings: [
        {
          angles: { spine: [0, 7, 0], head: [0, -5, 0] },
          repeat: { count: 2, opposite: true },
        },
      ],
    },
  } as const satisfies Style<IIntoxicatedStagger>;

  /**
   * Walk on a hurt leg, or hold a hurt side.
   *
   * @param props The route, the injured side and the style, such as one of
   *   {@link INJURIES}.
   * @returns The play. The injured leg bears for less of each stride.
   */
  export function limp(props: ILimp): IAutoMovieMotionHumanPlay {
    const { injured, share, stiffKnee, lurchDegrees, guard, gait, carriage, ...route } = props;
    const hands: readonly Carriage.Hand[] = [
      ...(carriage.hands ?? []),
      ...(guard === undefined ? [] : [{
        side: injured, fingers: "eased", at: { type: "site", site: sided(guard, injured) }, touch: true,
      } as const]),
    ];
    return styled("limp", {
      ...route,
      gait: {
        ...gait,
        limp: { side: injured, share },
        ...(stiffKnee === undefined ? {} : { stiff: injured }),
        ...(lurchDegrees === undefined ? {} : {
          list: { left: 0, right: 0, ...gait?.list, [injured]: lurchDegrees },
        }),
      },
      carriage: { ...carriage, hands },
    });
  }

  /** The parameters of {@link limp}. */
  export interface ILimp extends Omit<IStyledWalk, "limp" | "gait"> {
    /**
     * The rest of the gait. The spared leg is `injured` with its `share`. A `list` of the
     * sound leg stays beside `lurchDegrees`.
     */
    gait?: Omit<NonNullable<IRoute["gait"]>, "limp" | "stiff">;

    /** The side that hurts. */
    injured: AutoMovieHumanSide;

    /**
     * The share of the injured leg's stance moved to the other leg.
     *
     * @exclusiveMinimum 0
     * @maximum 0.2
     */
    share: number;

    /**
     * Whether the injured knee stays straight; it folds when absent.
     *
     * @todo The compiler passes over `gait.stiff`, a leg kept straight in its swing. The
     *   knee then folds like the sound one.
     */
    stiffKnee?: true;

    /**
     * Degrees the trunk leans over the injured leg as it bears; upright when absent.
     *
     * @todo The compiler refuses `gait.list`, a lean of the trunk over the leg that bears.
     *   These degrees then play as they stand.
     */
    lurchDegrees?: number;

    /** Where the injured side's own hand holds on; it swings when absent. */
    guard?: "hip" | "ribs";
  }

  /** A stab of pain in passing. The numbers are authored choices. */
  const WINCE = {
    name: "wince",
    after: 0.8,
    rise: 0.12,
    hold: 0.25,
    fall: 0.4,
    face: CARRIAGE_FACES.wincing,
  } as const satisfies Carriage.IMoment;

  const HURTING = {
    settle: 0.5,
    release: 0.5,
    face: CARRIAGE_FACES.strained,
    moments: [WINCE],
  } as const;

  /** Where it hurts. The numbers are authored choices. */
  export const INJURIES = {
    ankle: { pace: Pace.SLOW, stride: 0.85, share: 0.15, carriage: HURTING },
    knee: {
      pace: Pace.SLOW,
      stride: 0.8,
      share: 0.12,
      stiffKnee: true,
      carriage: HURTING,
    },
    hip: {
      pace: Pace.SLOW,
      stride: 0.8,
      share: 0.15,
      lurchDegrees: 8,
      guard: "hip",
      carriage: HURTING,
    },
    ribs: {
      pace: Pace.SLOW,
      stride: 0.8,
      share: 0.05,
      armSwing: 0.5,
      guard: "ribs",
      carriage: { ...HURTING, angles: { chest: [10, 0, 0] } },
    },
  } as const satisfies Record<string, Omit<Style<ILimp>, "injured">>;

  /**
   * Walk leaning back under a heavy belly or an aching back.
   *
   * @param props The route, the hands and the style, such as {@link LUMBAR}.
   * @returns The play. A supporting palm stays on the small of the back.
   */
  export function lumbarSupportWalk(
    props: ILumbarSupportWalk,
  ): IAutoMovieMotionHumanPlay {
    const { support, carriage, ...route } = props;
    return styled("lumbarSupportWalk", {
      ...route,
      carriage: {
        ...carriage,
        hands: [
          ...(carriage.hands ?? []),
          ...support.map((side) => ({
            side, fingers: "eased", at: { type: "site", site: sided("kidney", side) }, touch: true,
          } as const)),
        ],
      },
    });
  }

  /** The parameters of {@link lumbarSupportWalk}. */
  export interface ILumbarSupportWalk extends IStyledWalk {
    /** The hands braced on the back beside those of the carriage; none for an empty list. */
    support: readonly AutoMovieHumanSide[];
  }

  /**
   * A short waddle, the toes out, the back hollow. The numbers are authored choices.
   *
   * @todo The compiler refuses `gait.toeOut`, feet turned out from the way, and `gait.list`,
   *   a lean of the trunk over the leg that bears. The numbers here then play as they stand.
   */
  export const LUMBAR = {
    pace: Pace.SLOW,
    stride: 0.8,
    armSwing: 0.7,
    width: 0.16,
    gait: { toeOut: 14, list: { left: 4, right: 4 } },
    carriage: {
      settle: 0.6,
      release: 0.6,
      angles: { spine: [-10, 0, 0] },
      face: CARRIAGE_FACES.strained,
    },
  } as const satisfies Omit<Style<ILumbarSupportWalk>, "support">;

  /**
   * Walk as the very old do.
   *
   * @param props The route and the style, such as one of {@link ELDERLY}.
   * @returns The play. A cane belongs to `AutoMovieMotionHumanLocomotion.aidWalk`.
   */
  export function elderlyWalk(props: IStyledWalk): IAutoMovieMotionHumanPlay {
    return styled("elderlyWalk", props);
  }

  const BENT = {
    settle: 0.6, release: 0.6,
    angles: { chest: [18, 0, 0], leftShoulder: [8, 0, 0], rightShoulder: [8, 0, 0] },
    // Over the round back the eyes look where the walk goes, as far up as that takes the head.
    gaze: { target: toward(0, 5), recruit: "head" },
  } as const satisfies Carriage.ICarriage;

  /** Old age by its steps. The numbers are authored choices. */
  export const ELDERLY = {
    walk: {
      pace: Pace.SLOW, stride: 0.72, armSwing: 0.3, width: 0.13,
      gait: { swing: 0.67, lift: 0.03, turn: 0.6, bob: { mean: -0.025, amplitude: 0 }, arms: { shoulder: 15, elbow: 25, swing: 0 } },
      carriage: BENT,
    },

    /** The feet hardly leave the floor. */
    cautiousShuffle: {
      pace: Pace.SLOW, stride: 0.6, armSwing: 0.15, width: 0.13,
      gait: {
        swing: 0.6, lift: 0.01, toeClearance: 0.006, turn: 0.45, bob: { mean: -0.035, amplitude: 0 },
        arms: { shoulder: 15, elbow: 30, swing: 0 },
      },
      carriage: { ...BENT, face: CARRIAGE_FACES.worried },
    },
  } as const satisfies Record<string, Style<IStyledWalk>>;

  /**
   * Skip along, a step and a hop on each foot in turn, or walk with a spring.
   *
   * @param props The route and the style, such as one of {@link JOYFUL}.
   * @returns The play. The skip lasts the stated seconds.
   */
  export function joyfulSkip(props: IJoyfulSkip): IAutoMovieMotionHumanPlay {
    if (props.style === "bouncyWalk") {
      const { style: _, ...walk } = props;
      return styled("joyfulSkip", walk);
    }
    const { path, seconds, speed, armSwing, stride, carriage } = props;
    const operation = AutoMovieMotionHumanStep.locomote<string>({
      mode: "skip",
      path,
      start: "start",
      end: "end",
      ...(speed === undefined ? {} : { speed }),
      ...(armSwing === undefined ? {} : { armSwing }),
      ...(stride === undefined ? {} : { stride }),
    });
    const { clock, operations } = Carriage.over({
      ...carriage,
      length: seconds,
    });
    return {
      name: "joyfulSkip",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "stepLocomote", name: "route" },
        parts: [{ type: "inputs", name: "carriage", over: ["base"] }],
        policy: { family: "walk", decisive: "carried", yields: YIELDED },
      },
      binding: {
        timing: clock,
        operands: { route: operation },
        groups: { carriage: operations },
      },
    };
  }

  /** The parameters of {@link joyfulSkip}. */
  export type IJoyfulSkip =
    | (IStyledWalk & {
        /** A walk without a flight, the hips rising high. */
        style: "bouncyWalk";
      })
    | (Pick<Step.IMeasureLocomote, "speed" | "stride" | "armSwing"> & {
        /** A step and a hop on one foot, then on the other. */
        style: "skip";

        /** Ground points after the entry in order, world metres. */
        path: readonly [IAutoMovieVector3, ...IAutoMovieVector3[]];

        /**
         * Seconds of the whole way.
         *
         * @exclusiveMinimum 0
         */
        seconds: number;

        carriage: Carriage.ICarriage;
      });

  /** High spirits. The numbers are authored choices. */
  export const JOYFUL = {
    skip: {
      style: "skip",
      armSwing: 1.6,
      carriage: {
        settle: 0.3,
        release: 0.3,
        angles: { chest: [-4, 0, 0], head: [-3, 0, 0] },
        face: GESTURE_FACES.grin,
      },
    },
    bouncyWalk: {
      style: "bouncyWalk",
      pace: Pace.NORMAL,
      stride: 1.02,
      armSwing: 1.5,
      elbows: 6,
      gait: {
        bob: { mean: 0, amplitude: 0.027 },
        lift: 0.12,
        arms: { shoulder: 18, elbow: 20, swing: 10 },
      },
      carriage: {
        settle: 0.3,
        release: 0.3,
        angles: { chest: [-4, 0, 0] },
        face: GESTURE_FACES.smile,
      },
    },
  } as const satisfies {
    skip: Omit<Extract<IJoyfulSkip, { style: "skip" }>, "path" | "seconds">;
    bouncyWalk: Style<Extract<IJoyfulSkip, { style: "bouncyWalk" }>>;
  };

  /**
   * Walk a runway, one foot before the other on a line.
   *
   * @param props The route and the style, such as {@link RUNWAY}. Give the
   *   carriage a `gaze` for the lens.
   * @returns The play.
   */
  export function runwayStrut(props: IStyledWalk): IAutoMovieMotionHumanPlay {
    return styled("runwayStrut", props);
  }

  /** The head still over long steps on one line. The numbers are authored choices. */
  export const RUNWAY = {
    pace: Pace.NORMAL,
    stride: 1.15,
    armSwing: 1.1,
    width: 0,
    carriage: {
      settle: 0.4,
      release: 0.4,
      angles: {
        chest: [-4, 0, 0],
        leftShoulder: [-6, -2, 0],
        rightShoulder: [-6, -2, 0],
      },
      face: CARRIAGE_FACES.smirk,
    },
  } as const satisfies Style<IStyledWalk>;

  /**
   * Back away from something without taking the eyes off it.
   *
   * @param props The route, the point faced, the target watched and the style, such
   *   as {@link RETREAT}.
   * @returns The play. The feet go backward, the hands stay up and the eyes stay on the
   *   target from the start to `carriedEnd`.
   */
  export function cautiousRetreatWalk(
    { watched, carriage, ...route }: IRetreat,
  ): IAutoMovieMotionHumanPlay {
    return styled("cautiousRetreatWalk", {
      ...route,
      carriage: { ...carriage, gaze: { target: watched, recruit: "head" } },
    });
  }

  /** The parameters of {@link cautiousRetreatWalk}. */
  export interface IRetreat extends Omit<IStyledWalk, "carriage"> {
    /** What the eyes stay on, such as the face of a person or the head of an animal. */
    watched: IAutoMovieMotionFrameTarget;

    /** The bearing without a gaze, which is {@link watched}. */
    carriage: Omit<Carriage.ICarriage, "gaze">;

    /** What the body faces while it goes away from it. */
    facing: NonNullable<IRoute["facing"]>;

    /** The heading on arrival, degrees about +Y, so the walker does not turn round there. */
    face: number;
  }

  /** The open hands between oneself and the threat. The numbers are authored choices. */
  export const RETREAT = {
    pace: Pace.SLOW,
    stride: 0.65,
    armSwing: 0,
    width: 0.14,
    carriage: {
      settle: 0.5,
      release: 0.6,
      face: CARRIAGE_FACES.worried,
      angles: {
        chest: [4, 0, 0],
        leftShoulder: [0, 6, 0],
        rightShoulder: [0, 6, 0],
      },
      hands: [
        {
          side: "left",
          fingers: "eased",
          at: {
            out: 1.1,
            up: 0.1,
            ahead: 1.1,
            fingers: { x: 0.1, y: 1, z: 0.2 },
            palm: { x: 0, y: 0, z: 1 },
          },
        },
        {
          side: "right",
          fingers: "eased",
          at: {
            out: 1.1,
            up: 0.1,
            ahead: 1.1,
            fingers: { x: 0.1, y: 1, z: 0.2 },
            palm: { x: 0, y: 0, z: 1 },
          },
        },
      ],
    },
  } as const satisfies Omit<Style<IRetreat>, "facing" | "face" | "watched">;

  /**
   * Pace up and down in worry, one play for each length of the floor.
   *
   * @param props The two ends, the pace and what is done on each length, such as
   *   {@link NERVOUS_PACING}.
   * @returns The plays in order. Each walks to the other end and turns round there.
   */
  export function paceNervously(
    props: IPacing,
  ): readonly IAutoMovieMotionHumanPlay[] {
    return pacing("paceNervously", props);
  }

  /**
   * Pace up and down deep in thought, one play for each length of the floor.
   *
   * @param props The two ends, the pace and the carriage on each length, such as
   *   {@link THOUGHTFUL_PACING}.
   * @returns The plays in order, with a stand after each length when a `pause` is
   *   stated.
   */
  export function paceInThought(
    props: IPacing,
  ): readonly IAutoMovieMotionHumanPlay[] {
    return pacing("paceInThought", props);
  }

  /** The parameters of {@link paceNervously} and {@link paceInThought}. */
  export interface IPacing extends Omit<
    IStyledWalk,
    "to" | "via" | "face" | "carriage"
  > {
    /** The end walked to first and the one walked back to, each with the heading to turn to there. */
    ends: readonly [IPacing.IEnd, IPacing.IEnd];

    /**
     * How the walker carries themself on each length, one entry a length.
     *
     * @minItems 1
     */
    lengths: readonly Carriage.ICarriage[];

    /**
     * Seconds of standing after each turn; none when absent.
     *
     * @exclusiveMinimum 0
     */
    pause?: number;
  }
  export namespace IPacing {
    /** One end of the floor. */
    export interface IEnd {
      /** The floor point, world metres. */
      readonly at: IAutoMovieVector3;

      /** The heading after the turn there, degrees about +Y. */
      readonly face: number;
    }
  }

  const NERVOUS = {
    settle: 0.3,
    release: 0.3,
    face: CARRIAGE_FACES.worried,
    angles: {
      chest: [6, 0, 0],
      leftShoulder: [8, 6, 0],
      rightShoulder: [8, 6, 0],
    },
  } as const satisfies Carriage.ICarriage;

  /**
   * Four short lengths: a look at the wrist, wrung hands, a hand to the cheek and a
   * sigh. The numbers are authored choices for a floor of 3 m.
   */
  export const NERVOUS_PACING = {
    pace: Pace.FAST,
    stride: 0.85,
    armSwing: 0.6,
    lengths: [
      {
        ...NERVOUS,
        moments: [
          {
            name: "checkWatch",
            after: 0.2,
            rise: 0.35,
            hold: 0.4,
            fall: 0.35,
            gaze: {
              target: { type: "site", site: "wristLeft" },
              recruit: "head",
            },
            hands: [
              {
                side: "left",
                surface: "handBack",
                fingers: "eased",
                at: readPlace("left", {
                  out: 0.1,
                  up: 0.05,
                  ahead: 0.95,
                  fingers: { x: -1, y: 0.05, z: 0.1 },
                }),
              },
            ],
          },
        ],
      },
      { ...NERVOUS, hands: Carriage.HANDS.claspedFront },
      {
        ...NERVOUS,
        moments: [
          {
            name: "touchFace",
            after: 0.2,
            rise: 0.35,
            hold: 0.4,
            fall: 0.35,
            hands: [
              {
                side: "right",
                surface: "indexPad",
                fingers: "eased",
                at: { type: "site", site: "cheekRight" },
                touch: true,
              },
            ],
          },
        ],
      },
      {
        ...NERVOUS,
        moments: [
          {
            name: "sigh",
            after: 0.2,
            rise: 0.6,
            hold: 0.1,
            fall: 0.6,
            angles: {
              chest: [-5, 0, 0],
              leftShoulder: [0, 5, 0],
              rightShoulder: [0, 5, 0],
            },
          },
        ],
      },
    ],
  } as const satisfies Omit<IPacing, "ends">;

  const PONDERING = {
    settle: 0.5,
    release: 0.5,
    face: GESTURE_FACES.thoughtful,
    angles: { neck: [7, 0, 0], head: [6, 0, 0] },
  } as const satisfies Carriage.ICarriage;

  /**
   * Two lengths, the hands behind the back and then one at the chin. The numbers are
   * authored choices.
   */
  export const THOUGHTFUL_PACING = {
    pace: Pace.SLOW,
    stride: 0.95,
    armSwing: 0.4,
    pause: 0.8,
    lengths: [
      { ...PONDERING, hands: Carriage.HANDS.behindBack },
      {
        ...PONDERING,
        hands: [
          {
            side: "right",
            surface: "indexPad",
            fingers: "eased",
            at: { type: "site", site: "chin" },
            touch: true,
          },
        ],
      },
    ],
  } as const satisfies Omit<IPacing, "ends">;

  /** Take the route at `Pace.JOG`. */
  export function jog(props: IRunRow): IAutoMovieMotionHumanPlay {
    return styled("jog", { ...props, pace: Pace.JOG }, "run");
  }

  /** Take the route at `Pace.SPRINT`. */
  export function sprint(props: IRunRow): IAutoMovieMotionHumanPlay {
    return styled("sprint", { ...props, pace: Pace.SPRINT }, "run");
  }

  /** Run to the destination, respecting any intermediate floor points. */
  export function run(
    props: IAutoMovieMotionHumanRun.IParams,
  ): IAutoMovieMotionHumanPlay {
    return styled("run", props, "run");
  }

  /** Close the requested distance to the named target. */
  export function approach(
    props: IAutoMovieMotionHumanApproach.IParams,
  ): IAutoMovieMotionHumanPlay {
    return travel(
      "approach",
      AutoMovieMotionHumanStep.approach(props).operation,
    );
  }

  /** Match pace from behind, `Proxemics.SOCIAL` away unless `at` states another distance. */
  export function follow(
    { at = Proxemics.SOCIAL, ...props }: IPursuit,
  ): IAutoMovieMotionHumanPlay {
    return travel(
      "follow",
      AutoMovieMotionHumanStep.approach({ ...props, from: "behind", at, track: "pace" }).operation,
    );
  }

  /** The parameters of {@link escort}. */
  export interface IEscort extends IPursuit {
    /** The side of the person to walk on, as they see it; the left when absent. */
    side?: AutoMovieHumanSide;
  }

  /** Match pace at the person's side, `Proxemics.PERSONAL` away unless `at` states another distance. */
  export function escort(
    { at = Proxemics.PERSONAL, side = "left", ...props }: IEscort,
  ): IAutoMovieMotionHumanPlay {
    return travel(
      "escort",
      AutoMovieMotionHumanStep.approach({ ...props, from: side, at, track: "pace" }).operation,
    );
  }

  /** Stop in front of the target, `Proxemics.FACE_TO_FACE` away unless `at` states another distance. */
  export function confront(
    { at = Proxemics.FACE_TO_FACE, ...props }: IPursuit,
  ): IAutoMovieMotionHumanPlay {
    return travel(
      "confront",
      AutoMovieMotionHumanStep.approach({ ...props, from: "front", at }).operation,
    );
  }

  /** Walk to the requested floor position and turn to the arrival heading. */
  export function walk(
    props: IAutoMovieMotionHumanWalkParams,
  ): IAutoMovieMotionHumanPlay {
    return styled("walk", props);
  }

  function pacing(
    name: string,
    props: IPacing,
  ): readonly IAutoMovieMotionHumanPlay[] {
    const { ends, lengths, pause, ...walk } = props;
    return lengths.flatMap((carriage, i) => {
      const { at, face } = ends[i % 2]!;
      return [
        styled(name, { ...walk, to: at, face, carriage }),
        ...(pause === undefined ? [] : [AutoMovieMotionHumanEveryday.stand({ hold: pause })]),
      ];
    });
  }

  /** What an overlay may take from a gait. */
  const YIELDED = [
    "head",
    "leftHand",
    "rightHand",
    "leftArm",
    "rightArm",
  ] as const;

  function styled(
    name: string,
    props: IRoute & Pick<IAutoMovieMotionHumanWalkParams, "pace">,
    family: "run" | "walk" = "walk",
  ): IAutoMovieMotionHumanPlay {
    const { carriage, ...route } = props;
    return travel(
      name,
      AutoMovieMotionHumanStep.prepareWalk(route).operation,
      family,
      carriage,
    );
  }

  function travel(
    name: string,
    operation: IAutoMovieMotionHumanPartTravel<"start" | "end">,
    family: "run" | "walk" = "walk",
    carriage?: Carriage.ICarriage,
  ): IAutoMovieMotionHumanPlay {
    // Any action may take over at any instant, from the pose, the feet and the speed the
    // gait has then. A cut leaves the carriage as well, in the seconds its author gives that.
    const cut: IAutoMovieMotionHumanInterruptRow = {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      ...(carriage === undefined ? {} : { blend: carriage.release }),
    };
    const length: IAutoMovieMotionHumanPhases.Length = {
      type: "operation",
      operation: { type: "input", name: "route" },
    };
    const staged = carriage === undefined
      ? undefined
      : Carriage.over({ ...carriage, length });
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "travel", name: "route" },
        parts: staged === undefined ? [] : [{ type: "inputs", name: "carriage", over: ["base"] }],
        policy: {
          family,
          yields: YIELDED,
          interrupts: { any: [cut] },
        },
      },
      binding: {
        timing: staged?.clock ?? {
          phases: [{ name: "travel", length, fixed: true, event: false }],
        },
        operands: { route: operation },
        ...(staged === undefined ? {} : { groups: { carriage: staged.operations } }),
      },
    };
  }
}

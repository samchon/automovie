import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTrunk,
} from "@automovie/interface";

import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { handGesture } from "../../../internal/gesture/handGesture";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { handPlace } from "../../../internal/gesture/handPlace";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

const { other } = AutoMovieMotionHumanSide;

type Hand = IHandPhrase.IHand;
type Gesture = handGesture.IGesture;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Applause, cheers and hands rubbed together.
 *
 * Each plays with free hands over whatever stand, walk or seat the performer
 * entered on, except a cheer that dips or hops, which stands. Each gesture has places
 * of its own for the hands, which the author changes in part or as a whole. Named
 * manners are exported values spread into the parameters.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanGestureApplause.clap({
 *     ...AutoMovieMotionHumanGestureApplause.CLAPS.polite, striking: "right", approach: 0.4,
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanGestureApplause {
  /**
   * Clap: one hand strikes across the palm of the other and both open again.
   *
   * @param props The striking hand, where and how often it claps and the times.
   * @returns The play. The palms meet at `clap1`, `clap2` and so on.
   */
  export function clap(props: IClap): IAutoMovieMotionHumanPlay {
    return struck("clap", props, CLAPPED[props.form]);
  }

  /** The parameters of {@link clap}. */
  export interface IClap extends ISlowClap {
    /** `low` before the chest, `high` before the chin. */
    readonly form: keyof typeof CLAPPED;
  }

  /**
   * Clap slowly from wide arms, with nothing kind in it.
   *
   * @param props The striking hand, the claps and the times.
   * @returns The play. The palms meet at `clap1`, `clap2` and so on.
   */
  export function slowClap(props: ISlowClap): IAutoMovieMotionHumanPlay {
    return struck("slowClap", props, WIDE);
  }

  /** The parameters of {@link slowClap}. */
  export interface ISlowClap extends Gesture {
    /** The hand that strikes the palm of the other. */
    readonly striking: AutoMovieHumanSide;

    /** The number of claps and the seconds of one, closed and open again. */
    readonly repeat: IHandPhrase.IRepeat;

    /** What differs from the clap's own places; nothing when absent. */
    readonly places?: {
      /** Where the struck palm waits. */
      readonly waits?: Partial<IHandPlace>;

      /** Where it is struck. The other hand lands on it there. */
      readonly struck?: Partial<IHandPlace>;

      /** Where the striking hand opens to. */
      readonly opens?: Partial<IHandPlace>;
    };
  }

  /** Ways to clap. The numbers are authored choices. */
  export const CLAPS = {
    polite: { form: "low", repeat: { count: 5, cycle: 0.45 }, body: { face: GESTURE_FACES.smile } },
    enthusiastic: { form: "high", repeat: { count: 8, cycle: 0.31 }, body: { face: GESTURE_FACES.grin } },

    /** One clap for attention. */
    single: { form: "high", repeat: { count: 1, cycle: 0.35 }, body: { face: GESTURE_FACES.stern } },
  } as const satisfies Record<string, Omit<IClap, "striking">>;

  /** A sarcastic slow clap. The numbers are authored choices. */
  export const SLOW_CLAP = {
    repeat: { count: 3, cycle: 1.2 },
    body: { face: GESTURE_FACES.sly },
  } as const satisfies Omit<ISlowClap, "striking">;

  /** Where the struck palm waits and is struck, and where the striking one opens to. */
  interface IStruck {
    readonly waits: IHandPlace;
    readonly struck: IHandPlace;
    readonly opens: IHandPlace;
  }

  const CLAPPED = {
    low: {
      waits: {
        out: 0.45,
        up: -0.1,
        ahead: 0.95,
        fingers: { x: -0.3, y: 0.7, z: 1 },
        palm: { x: -1, y: 0.4, z: 0 },
      },
      struck: {
        out: 0.05,
        up: -0.05,
        ahead: 0.95,
        fingers: { x: -0.3, y: 0.7, z: 1 },
        palm: { x: -1, y: 0.4, z: 0 },
      },
      opens: {
        out: 0.45,
        up: 0.1,
        ahead: 0.95,
        fingers: { x: -0.4, y: 1, z: 0.7 },
        palm: { x: -1, y: -0.3, z: 0 },
      },
    },
    high: {
      waits: {
        out: 0.55,
        up: 0.35,
        ahead: 0.95,
        fingers: { x: -0.3, y: 1, z: 0.7 },
        palm: { x: -1, y: 0.4, z: 0 },
      },
      struck: {
        out: 0.05,
        up: 0.4,
        ahead: 0.95,
        fingers: { x: -0.3, y: 1, z: 0.7 },
        palm: { x: -1, y: 0.4, z: 0 },
      },
      opens: {
        out: 0.55,
        up: 0.55,
        ahead: 0.95,
        fingers: { x: -0.4, y: 1, z: 0.5 },
        palm: { x: -1, y: -0.3, z: 0 },
      },
    },
  } as const satisfies Record<string, IStruck>;

  const WIDE: IStruck = {
    waits: {
      out: 1.1,
      up: 0.05,
      ahead: 1,
      fingers: { x: -0.1, y: 0.7, z: 1 },
      palm: { x: -1, y: 0.4, z: 0 },
    },
    struck: {
      out: 0.05,
      up: 0.1,
      ahead: 1,
      fingers: { x: -0.3, y: 0.7, z: 1 },
      palm: { x: -1, y: 0.4, z: 0 },
    },
    opens: {
      out: 1.1,
      up: 0.3,
      ahead: 1,
      fingers: { x: -0.1, y: 1, z: 0.7 },
      palm: { x: -1, y: -0.3, z: 0 },
    },
  };

  /**
   * Cheer: both fists go up and pump, with a bounce of the hips or a hop if asked.
   *
   * @param props The pumps, the bounce, the hop and the times.
   * @returns The play. The fists are up at `raised`, lowest at `drop1`, `drop2`
   *   and so on and up again at `pump1`, `pump2` and so on, and stay up to
   *   `cheered`. With a hop the feet leave at `pump1` and are down at `landed`.
   */
  export function cheer(props: ICheer): IAutoMovieMotionHumanPlay {
    const { count, drop, drive, dip, hop, approach, hold, retract, body, manner } = props;
    const fists = (
      own: IHandPlace,
      change?: Partial<IHandPlace>,
    ): readonly Hand[] => SIDES.map(
      (side): Hand => ({
        side,
        surface: "fist",
        fingers: "fist",
        at: { ...own, ...change },
      }),
    );
    const up: readonly Hand[] = fists(RAISED_FIST, props.up);
    const down: readonly Hand[] = fists(LOWERED_FIST, props.down);
    const launch = hop === undefined
      ? undefined
      : { type: "course", apex: hop.apex } as const;
    const flight = launch === undefined
      ? undefined
      : AutoMovieMotionHumanFlight.arc<string>({
          start: "pump1",
          end: "landed",
          launch,
          landing: "feet",
        });
    const pumps: readonly IHandPhrase.IBeat[] = Array.from({ length: count }, (
      _,
      i,
    ): readonly IHandPhrase.IBeat[] => [
      { name: `drop${i + 1}`, hands: down, approach: drop },
      { name: `pump${i + 1}`, hands: up, approach: drive },
      ...(i > 0 || flight === undefined || hop === undefined ? [] : [{
        name: "landed", hands: [], hold: hop.recover,
        approach: { type: "operation", operation: flight } satisfies IAutoMovieMotionHumanPhases.Length,
      }]),
    ]).flat();
    const { clock, operations } = handPhrase({
      beats: [
        { name: "raised", hands: up, ...(approach === undefined ? {} : { approach }) },
        ...pumps,
        // The fists stay up for the hold.
        { name: "cheered", hands: [], approach: hold },
      ],
      ...(retract === undefined ? {} : { retract }),
    });
    return supportedPlay({
      name: "cheer",
      ...(manner === undefined ? {} : { manner }),
      phases: clock.phases,
      base: launch !== undefined
        ? AutoMovieMotionHumanFlight.takeoff<string>({
            start: "start", time: "pump1", feet: "both", launch, arms: false,
          })
        : dip === undefined
        ? AutoMovieMotionHumanBase.entered()
        : AutoMovieMotionHumanBase.footwork<string>({
            start: "start", end: "end", steps: [],
            sink: [
              { time: "raised", depth: 0 },
              ...pumps.map(({ name, hands }) => ({ time: name, depth: hands === down ? dip : 0 })),
            ],
          }),
      work: [
        ...(flight === undefined ? [] : [
          flight,
          AutoMovieMotionHumanFlight.land<string>({ time: "landed", end: "landedLeave", feet: "both" }),
          // The first drop is the crouch the hop jumps from. The body dips again with each one after.
          ...(dip === undefined ? [] : Array.from({ length: count - 1 }, (
            _,
            i,
          ) => {
            const start: string = i === 0 ? "landedLeave" : `pump${i + 1}`;
            const lowest: string = `drop${i + 2}`;
            const end: string = `pump${i + 2}`;
            return AutoMovieMotionHumanTrunk.crouch<string>({
              start, end, rise: { start, end: lowest }, fall: { start: lowest, end }, depth: dip, pitch: 0,
            });
          })),
        ]),
        ...operations,
        ...besides({ ...body, reached: "raised", leave: "cheered" }),
      ],
      decisive: "pump1",
    });
  }

  /** The parameters of {@link cheer}. */
  export interface ICheer extends Gesture {
    /**
     * Seconds the fists stay up after the last pump.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * The number of pumps.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /**
     * Seconds the fists come down.
     *
     * @exclusiveMinimum 0
     */
    readonly drop: number;

    /**
     * Seconds the fists drive up again.
     *
     * @exclusiveMinimum 0
     */
    readonly drive: number;

    /**
     * How far the hips sink with each drop. The body stays on the supports it
     * enters with when absent. With a `hop` the first drop is the crouch of the
     * jump, as deep as its height asks for, and this is the depth of the others.
     */
    readonly dip?: IAutoMovieMotionHumanTrunk.Depth;

    /** A hop on the first pump; the feet stay down when absent. */
    readonly hop?: {
      /** How high the body rises. */
      readonly apex: NonNullable<IAutoMovieMotionHumanFlightCourse["apex"]>;

      /**
       * Seconds from the touch of the feet to a stand.
       *
       * @exclusiveMinimum 0
       */
      readonly recover: number;
    };

    /** What differs from the place of the raised fists; nothing when absent. */
    readonly up?: Partial<IHandPlace>;

    /** What differs from the place they come down to; nothing when absent. */
    readonly down?: Partial<IHandPlace>;
  }

  function struck(
    name: string,
    props: ISlowClap,
    own: IStruck,
  ): IAutoMovieMotionHumanPlay {
    const { striking, repeat } = props;
    const places: IStruck = {
      waits: { ...own.waits, ...props.places?.waits },
      struck: { ...own.struck, ...props.places?.struck },
      opens: { ...own.opens, ...props.places?.opens },
    };
    const under: AutoMovieHumanSide = other(striking);
    return handGesture(name, props, [
      { side: under, fingers: "saluteFlat", at: places.waits, to: places.struck },
      {
        side: striking, fingers: "saluteFlat", at: places.opens, touchTo: true, events: "clap",
        // The place the struck palm is brought to, which neither hand moves. The striking
        // fingers lie slantwise over the struck ones, forward of them.
        to: {
          type: "proportional", of: handPlace(under, places.struck), axes: "of",
          facing: { y: { x: 0, y: 1, z: 0 }, z: { x: under === "left" ? -0.35 : 0.35, y: 0, z: 1 } },
        },
      },
    ], repeat);
  }

  /** Cheers with the chest out and the chin up. The numbers are authored choices. */
  export const CHEERS = {
    bouncing: {
      count: 2,
      drop: 0.2,
      drive: 0.18,
      dip: 0.05,
      hold: 0.5,
      body: {
        face: GESTURE_FACES.grin,
        angles: { chest: [-6, 0, 0], head: [-8, 0, 0] },
      },
    },
    hopping: {
      count: 2,
      drop: 0.25,
      drive: 0.2,
      dip: 0.05,
      hop: { apex: 0.08, recover: 0.35 },
      hold: 0.5,
      body: {
        face: GESTURE_FACES.grin,
        angles: { chest: [-6, 0, 0], head: [-8, 0, 0] },
      },
    },
  } as const satisfies Record<string, ICheer>;

  const RAISED_FIST: IHandPlace = {
    out: 1.35,
    up: 1.95,
    ahead: 0.25,
    fingers: { x: 0, y: 1, z: 0 },
    palm: { x: -0.5, y: 0, z: 1 },
  };
  const LOWERED_FIST: IHandPlace = {
    out: 1.5,
    up: 1.15,
    ahead: 0.45,
    fingers: { x: 0, y: 1, z: 0 },
    palm: { x: -0.5, y: 0, z: 1 },
  };

  /**
   * Pull a raised fist down in triumph and drive it up again.
   *
   * @param props The hand, the pumps and the times.
   * @returns The play. The fist is lowest at `pulled1`, `pulled2` and so on.
   */
  export function fistPump(props: IFistPump): IAutoMovieMotionHumanPlay {
    return handGesture(
      "fistPump",
      props,
      [
        {
          side: props.side,
          surface: "fist",
          fingers: "fist",
          events: "pulled",
          at: {
            out: 1.05,
            up: 0.65,
            ahead: 0.75,
            fingers: { x: 0, y: 1, z: 0.15 },
            palm: { x: -0.3, y: 0, z: -1 },
            ...props.at,
          },
          to: {
            out: 1.15,
            up: 0,
            ahead: 0.7,
            fingers: { x: 0, y: 1, z: 0.35 },
            palm: { x: -0.3, y: 0, z: -1 },
            ...props.to,
          },
        },
      ],
      props.repeat,
    );
  }

  /** The parameters of {@link fistPump}. */
  export interface IFistPump extends Gesture {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** The number of pumps and the seconds of one, down and up. */
    readonly repeat: IHandPhrase.IRepeat;

    /** What differs from the place of the raised fist; nothing when absent. */
    readonly at?: Partial<IHandPlace>;

    /** What differs from the place it is pulled down to; nothing when absent. */
    readonly to?: Partial<IHandPlace>;
  }

  /** A triumph. The numbers are authored choices. */
  export const FIST_PUMP = {
    repeat: { count: 1, cycle: 0.45 },
    hold: 0.3,
    body: { face: GESTURE_FACES.grin, lean: 4 },
  } as const satisfies Omit<IFistPump, "side">;

  /**
   * Rub the palms together: each hand slides against the other along its fingers.
   *
   * @param props Where the hands are, the slide, the strokes and the times.
   * @returns The play. The palms touch from `stroke` to `strokeEnd`.
   */
  export function rubHands(props: IRubHands): IAutoMovieMotionHumanPlay {
    const { form, over, slide, repeat } = props;
    const under: AutoMovieHumanSide = other(over);
    const middle: IAutoMovieMotionFrameTarget = handPlace(under, {
      ...RUBBED[form],
      ...props.at,
    });
    // Each hand goes half of the slide to either side of the middle, one against the other.
    return handGesture(
      "rubHands",
      props,
      [
        {
          side: under,
          fingers: "saluteFlat",
          at: along(middle, slide / 2),
          to: along(middle, -slide / 2),
        },
        {
          side: over,
          fingers: "saluteFlat",
          touch: true,
          touchTo: true,
          at: along(middle, -slide / 2),
          to: along(middle, slide / 2),
        },
      ],
      repeat,
    );
  }

  /** The parameters of {@link rubHands}. */
  export interface IRubHands extends Gesture {
    /** `chest` well ahead of it, `chin` drawn in below it, `mouth` to be breathed on. */
    readonly form: keyof typeof RUBBED;

    /** The hand that slides on the palm of the other. */
    readonly over: AutoMovieHumanSide;

    /**
     * Metres one hand slides to either side of the middle of the other's palm.
     *
     * @exclusiveMinimum 0
     */
    readonly slide: number;

    /** The number and the seconds of the rubs, there and back. */
    readonly repeat: IHandPhrase.IRepeat;

    /** What differs from the middle of the rubs, stated for the lower hand; nothing when absent. */
    readonly at?: Partial<IHandPlace>;
  }

  /** Ways to rub the hands. The numbers are authored choices. */
  export const RUBS = {
    /** Against the cold, the shoulders up and a breath blown on the hands. */
    warmth: {
      form: "mouth", slide: 0.035, repeat: { count: 6, cycle: 0.33 },
      body: {
        angles: { leftShoulder: [6, 12, 0], rightShoulder: [6, 12, 0] },
        face: { name: "gestureWarmBreath", bases: [], channels: { mouthFunnel: 0.5, mouthPucker: 0.3, cheekPuff: 0.3 } },
      },
    },

    /** Eager to begin. */
    anticipation: {
      form: "chest", slide: 0.035, repeat: { count: 4, cycle: 0.45 }, body: { face: GESTURE_FACES.grin },
    },

    /** Slow and sly. */
    scheming: {
      form: "chin", slide: 0.035, repeat: { count: 3, cycle: 0.9 },
      body: {
        angles: { leftShoulder: [8, 8, 0], rightShoulder: [8, 8, 0], head: [8, 0, 0] }, face: GESTURE_FACES.sly,
      },
    },
  } as const satisfies Record<string, Omit<IRubHands, "over">>;

  const RUBBED = {
    chest: {
      out: 0.02,
      up: 0,
      ahead: 0.85,
      fingers: { x: -0.25, y: 0.5, z: 1 },
      palm: { x: -1, y: 0, z: 0 },
    },
    chin: {
      out: 0.02,
      up: 0.25,
      ahead: 0.7,
      fingers: { x: -0.25, y: 1, z: 0.7 },
      palm: { x: -1, y: 0, z: 0 },
    },
    mouth: {
      from: { region: "mouth" },
      out: 0.02,
      up: -0.3,
      ahead: 0.45,
      fingers: { x: -0.25, y: 1, z: 0.4 },
      palm: { x: -1, y: 0, z: 0 },
    },
  } as const satisfies Record<string, IHandPlace>;

  /** A frame moved along the fingers of the hand it faces. */
  function along(
    of: IAutoMovieMotionFrameTarget,
    metres: number,
  ): IAutoMovieMotionFrameTarget {
    return {
      type: "offset",
      of,
      transform: {
        position: { x: 0, y: 0, z: metres },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
  }
}

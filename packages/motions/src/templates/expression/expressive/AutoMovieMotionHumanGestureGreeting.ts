import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { BOW_HANDS } from "../../../internal/gesture/BOW_HANDS";
import type { DistributedOmit } from "../../../internal/gesture/DistributedOmit";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { bodyGesture } from "../../../internal/gesture/bodyGesture";
import { digitBend } from "../../../internal/gesture/digitBend";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handGesture } from "../../../internal/gesture/handGesture";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { twoStepGesture } from "../../../internal/gesture/twoStepGesture";
import type { handDigits } from "../../../internal/hand/handDigits";
import { materialGrip } from "../../../internal/play/materialGrip";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanSecondary } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanSecondary";

type Hand = IHandPhrase.IHand;
type Gesture = handGesture.IGesture;
type Shown = Pick<Hand, "fingers"> & { readonly at: IHandPlace };

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Greetings, partings and signals of the raised hand.
 *
 * Each plays over whatever stand, walk or seat the performer entered on, except
 * the parting, which walks away, and the curtsy, which steps. A shown hand has a
 * place of its own, which the author changes in part or as a whole. Named manners
 * are exported values spread into the parameters.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanGestureGreeting.wave({
 *     ...AutoMovieMotionHumanGestureGreeting.WAVES.friendly, sides: ["right"], approach: 0.45,
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanGestureGreeting {
  /**
   * Wave with one or both hands. The forearm leads and the hand trails it.
   *
   * @param props The hands, the arc, the waves and the times.
   * @returns The play. The waves run from `stroke` to `strokeEnd`.
   */
  export function wave(props: IWave): IAutoMovieMotionHumanPlay {
    const { sides, repeat, trail, swayDegrees } = props;
    return handGesture("wave", props, sides.map((side) => ({ side, ...arc(props) })), repeat, [
      ...trailing(sides, trail, "stroke", "strokeEnd"),
      ...(swayDegrees === undefined ? [] : [AutoMovieMotionHumanPose.add<string>({
        angles: { spine: [0, swayDegrees, 0] }, start: "stroke", end: "strokeEnd",
        repeat: { count: repeat.count, opposite: true },
      })]),
    ]);
  }

  /** The arc of a wave and how the hand trails it. */
  export interface IArc {
    /** Where the hand waves and between which attitudes. */
    readonly form: keyof typeof ARCS;

    /** What differs from the near end of the arc; nothing when absent. */
    readonly at?: Partial<IHandPlace>;

    /** What differs from the far end of the arc; nothing when absent. State both to move the whole arc. */
    readonly to?: Partial<IHandPlace>;

    /** The number and the seconds of the arcs, there and back. */
    readonly repeat: IHandPhrase.IRepeat;

    /** How the hand swings behind the forearm; it keeps the arc's own attitude when absent. */
    readonly trail?: {
      /**
       * Hertz of the hand on its wrist; higher trails less.
       *
       * @exclusiveMinimum 0
       */
      readonly frequency: number;

      /**
       * The damping ratio; 1 settles without overshoot.
       *
       * @minimum 0
       */
      readonly damping: number;
    };
  }

  /** The parameters of {@link wave}. */
  export interface IWave extends Gesture, IArc {
    /**
     * The hands that wave, mirrored when both do.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly sides: readonly AutoMovieHumanSide[];

    /** Degrees the trunk sways to either side with the waves; still when absent. */
    readonly swayDegrees?: number;
  }

  /**
   * Waves by their warmth. The numbers are authored choices; the hand of a wave
   * at these rates trails its forearm by about 50 ms.
   */
  export const WAVES = {
    /** From the forearm beside the shoulder. */
    friendly: {
      form: "shoulder", repeat: { count: 3, cycle: 0.38 }, trail: { frequency: 6, damping: 0.9 },
      hold: 0.15, body: { face: GESTURE_FACES.smile },
    },

    /** Wide, high and with the trunk in it. */
    enthusiastic: {
      form: "overhead", repeat: { count: 4, cycle: 0.32 }, trail: { frequency: 6, damping: 0.9 },
      swayDegrees: 4, hold: 0.1, body: { face: GESTURE_FACES.grin },
    },

    /** The elbow at the ribs, for one person only. */
    subtle: {
      form: "ribs", repeat: { count: 2, cycle: 0.34 }, trail: { frequency: 6, damping: 0.9 },
      hold: 0.1, body: { face: GESTURE_FACES.smile },
    },

    /** The upright forearm turning the hand. */
    royalParade: { form: "turning", repeat: { count: 4, cycle: 0.9 }, hold: 0.2, body: { face: GESTURE_FACES.smile } },
  } as const satisfies Record<string, Omit<IWave, "sides">>;

  /** The two ends of a wave. */
  const ARCS = {
    shoulder: {
      fingers: "eased",
      at: {
        out: 1.25,
        up: 0.6,
        ahead: 0.75,
        fingers: { x: -0.35, y: 1, z: 0.1 },
        palm: { x: 0, y: 0, z: 1 },
      },
      to: {
        out: 1.75,
        up: 0.52,
        ahead: 0.75,
        fingers: { x: 0.45, y: 1, z: 0.1 },
        palm: { x: 0, y: 0, z: 1 },
      },
    },
    overhead: {
      fingers: "count5",
      at: {
        out: 0.9,
        up: 1.75,
        ahead: 0.45,
        fingers: { x: -0.4, y: 1, z: 0.1 },
        palm: { x: 0, y: 0, z: 1 },
      },
      to: {
        out: 2.1,
        up: 1.5,
        ahead: 0.45,
        fingers: { x: 0.6, y: 1, z: 0.1 },
        palm: { x: 0, y: 0, z: 1 },
      },
    },
    ribs: {
      fingers: "eased",
      at: {
        out: 1.1,
        up: 0.05,
        ahead: 0.8,
        fingers: { x: -0.2, y: 1, z: 0.4 },
        palm: { x: 0, y: 0, z: 1 },
      },
      to: {
        out: 1.3,
        up: 0.03,
        ahead: 0.8,
        fingers: { x: 0.3, y: 1, z: 0.4 },
        palm: { x: 0, y: 0, z: 1 },
      },
    },
    turning: {
      fingers: "saluteFlat",
      at: {
        out: 1.4,
        up: 0.6,
        ahead: 0.7,
        fingers: { x: 0, y: 1, z: 0.1 },
        palm: { x: -0.7, y: 0, z: 1 },
      },
      to: {
        out: 1.4,
        up: 0.6,
        ahead: 0.7,
        fingers: { x: 0, y: 1, z: 0.1 },
        palm: { x: 0.7, y: 0, z: 1 },
      },
    },
  } as const satisfies Record<string, Shown & { readonly to: IHandPlace }>;

  /**
   * Take leave: wave to somebody, turn to go and wave once more over the shoulder.
   *
   * The walk begins as the first wave ends, and its route decides how far the
   * body turns away.
   *
   * @param props The person left, the two waves, the walk and the times.
   * @returns The play. The waves are `wave` and `farewell`, and the hand is back
   *   down at `walked`.
   */
  export function farewellTurnAndWave(
    props: IFarewell,
  ): IAutoMovieMotionHumanPlay {
    const { side, partner, first, last, walk, during, approach, body, manner } = props;
    const route: IAutoMovieMotionHumanPhases.Length = {
      type: "operation",
      operation: { type: "input", name: "support" },
    };
    const until = (share: number): IAutoMovieMotionHumanPhases.Length => ({
      type: "part",
      of: route,
      share,
    });
    const after = (
      of: IAutoMovieMotionHumanPhases.Length,
      lead: IAutoMovieMotionHumanPhases.Length,
    ): IAutoMovieMotionHumanPhases.Length => ({
      type: "split",
      of,
      lead,
      take: "rest",
    });
    const phrase = handPhrase({
      beats: [
        {
          name: "wave",
          repeat: first.repeat,
          hands: [{ side, ...arc(first) }],
          ...(approach === undefined ? {} : { approach }),
        },
        {
          name: "farewell",
          hands: [{ side, ...arc(last) }],
          approach: until(during.raised),
          repeat: {
            count: last.count,
            within: after(until(during.waved), until(during.raised)),
          },
        },
      ],
      retract: after(until(during.lowered), until(during.waved)),
      back: "walked",
      ...(manner === undefined ? {} : { manner }),
    });
    const { operation } = AutoMovieMotionHumanStep.prepareWalk(walk);
    return supportedPlay({
      name: "farewellTurnAndWave",
      ...(manner === undefined ? {} : { manner }),
      phases: [
        ...phrase.clock.phases,
        {
          name: "walked",
          length: after(route, until(during.lowered)),
          fixed: true,
        },
      ],
      base: { ...operation, props: { ...operation.props, start: "waveEnd" } },
      work: [
        ...phrase.operations,
        ...trailing([side], first.trail, "wave", "waveEnd"),
        AutoMovieMotionHumanLook.at<string>({
          target: partner,
          recruit: "auto",
          start: "start",
          end: "waveEnd",
        }),
        AutoMovieMotionHumanLook.at<string>({
          target: partner,
          recruit: "trunk",
          start: "waveEnd",
          end: "walked",
          rise: { start: "waveEnd", end: "farewell" },
          fall: { start: "farewellEnd", end: "walked" },
        }),
        ...besides({ ...body, reached: "wave", leave: "farewellEnd" }),
      ],
      decisive: "farewell",
    });
  }

  /** The parameters of {@link farewellTurnAndWave}. */
  export interface IFarewell extends Pick<Gesture, "approach" | "manner"> {
    /** The hand that waves. */
    readonly side: AutoMovieHumanSide;

    /** Who is left behind, such as their face. */
    readonly partner: IAutoMovieMotionFrameTarget;

    /** The wave before the turn. */
    readonly first: IArc;

    /** The wave over the shoulder: its arc and the number of arcs. */
    readonly last: Pick<IArc, "form" | "at" | "to"> & {
      /**
       * @minimum 1
       * @multipleOf 1
       */
      readonly count: number;
    };

    /** The way out, which starts as the first wave ends. */
    readonly walk: IAutoMovieMotionHumanWalkParams;

    /** How far into the walk the last wave is up, over and the hand down again: rising shares, 0 to 1. */
    readonly during: Readonly<Record<"raised" | "waved" | "lowered", number>>;

    /** The head, the trunk and the face; still when absent. */
    readonly body?: Omit<besides.IBody, "gaze">;
  }

  function arc(
    { form, at, to }: Pick<IArc, "form" | "at" | "to">,
  ): Omit<Hand, "side"> {
    const own = ARCS[form];
    return {
      fingers: own.fingers,
      at: { ...own.at, ...at },
      to: { ...own.to, ...to },
    };
  }

  function trailing(
    sides: readonly AutoMovieHumanSide[],
    trail: IArc["trail"],
    start: string,
    end: string,
  ): readonly IAutoMovieMotionHumanOperand<string>[] {
    return trail === undefined
      ? []
      : sides.map((side) =>
          AutoMovieMotionHumanSecondary.follow<string>({
            driver: side === "left" ? "leftLowerArm" : "rightLowerArm",
            chain: [side === "left" ? "leftHand" : "rightHand"],
            ...trail,
            start,
            end,
          }),
        );
  }

  /** A warm leave. The numbers are authored choices. */
  export const FAREWELL = {
    first: {
      form: "shoulder",
      repeat: { count: 3, cycle: 0.4 },
      trail: { frequency: 6, damping: 0.9 },
    },
    last: { form: "shoulder", count: 2 },
    during: { raised: 0.45, waved: 0.7, lowered: 0.85 },
    body: { face: GESTURE_FACES.smile },
  } as const satisfies Omit<IFarewell, "side" | "partner" | "walk">;

  /**
   * Bow from the hips: the trunk goes down with the head on its line, stays and
   * comes up again.
   *
   * @param props How deep, where the hands rest and the times.
   * @returns The play. The bow is deepest from `stroke` to `strokeLeave`. Sliding palms
   *   are on the seams of the thighs at `laid`.
   */
  export function bow(props: IBow): IAutoMovieMotionHumanPlay {
    const { degrees, backThighs, arms, approach, hold, retract, manner, body } = props;
    const inclined = AutoMovieMotionHumanTrunk.lean<string>({
      toward: { type: "heading", azimuth: 0 },
      angle: degrees,
      share: "rhythm",
      ...(backThighs === undefined ? {} : { shift: { shares: { thigh: -backThighs } } }),
      start: "start",
      end: "end",
      rise: { start: "start", end: "stroke" },
      fall: { start: "strokeLeave", end: "end" },
    });
    if (arms !== "sides" && arms !== "knees")
      return handGesture("bow", props, BOW_HANDS[arms], undefined, [inclined]);
    const palms = (
      region: "thighOuter" | "thighFront" | "knee",
    ): readonly Hand[] => SIDES.map((side) => ({
      side,
      fingers: "saluteFlat",
      touch: true,
      at: { type: "site", site: sided(region, side) },
    }));
    return gesturePlay("bow", handPhrase({
      beats: [
        { name: "laid", hands: palms("thighOuter"), approach: approach * LAID },
        // @todo Waits for a contact whose path is stated on a surface between two of its places.
        //   Then the palms keep the thigh from `laid` to `stroke` instead of touching it at both.
        {
          name: "stroke", hands: palms(arms === "knees" ? "knee" : "thighFront"),
          approach: approach * (1 - LAID), hold,
        },
      ],
      ...(retract === undefined ? {} : { retract }),
      ...(manner === undefined ? {} : { manner }),
    }), "stroke", [...besides({ ...body, reached: "stroke", leave: "strokeLeave" }), inclined]);
  }

  /** The parameters of {@link bow}. */
  export interface IBow extends Gesture {
    readonly approach: number;
    readonly hold: number;

    /**
     * Degrees the trunk inclines, shared by the hips and the spine.
     *
     * @minimum 5
     * @maximum 82
     */
    readonly degrees: number;

    /** Thigh lengths the hips move back as the trunk goes down; over the feet when absent. */
    readonly backThighs?: number;

    /**
     * `sides` slides the palms from the outer seams to the front of the thighs and `knees` on
     * down to the knees. `claspedFront` lays one hand on the other, `overHeart` one on the
     * chest, `palmsTogether` joins them before it.
     */
    readonly arms: keyof typeof BOW_HANDS | "knees";
  }

  /** The share of the way down in which the hanging palms come to the thighs; an authored choice. */
  const LAID = 0.25;

  /** Bows by their depth. The numbers are authored choices; the way up is the slower one. */
  export const BOWS = {
    casual: { degrees: 15, approach: 0.45, hold: 0.3, retract: 0.6 },
    polite: {
      degrees: 30,
      backThighs: 0.12,
      approach: 0.7,
      hold: 0.6,
      retract: 0.9,
    },
    formal: {
      degrees: 45,
      backThighs: 0.2,
      approach: 0.9,
      hold: 1,
      retract: 1.2,
    },
    deepApology: {
      degrees: 70,
      backThighs: 0.3,
      approach: 1.1,
      hold: 1.8,
      retract: 1.45,
    },
  } as const satisfies Record<string, Omit<IBow, "arms">>;

  /**
   * Curtsy: one foot goes behind the other, the knees bend under an upright
   * trunk and the body rises again onto both feet.
   *
   * @param props The foot, the depth, the skirt and the times.
   * @returns The play. The foot is behind at `placed`, the curtsy is deepest from
   *   `stroke` to `strokeLeave`, and the knees are straight at `risen`.
   */
  export function curtsy(props: ICurtsy): IAutoMovieMotionHumanPlay {
    const { backFoot, behind, across, depth, clearance, nodDegrees, skirt, hands, seconds, body, manner } = props;
    const sole: IAutoMovieMotionFrameTarget = {
      type: "site",
      site: backFoot === "left" ? "soleLeft" : "soleRight",
    };
    const sign: number = backFoot === "left" ? 1 : -1;
    /** Where the foot stood as the curtsy began, and from there back and across. */
    const footfall = (
      leave: string,
      time: string,
      offset?: { readonly x: number; readonly z: number },
    ): IAutoMovieMotionHumanBase.IFootfall<string> => ({
      side: backFoot,
      leave,
      time,
      kept: true,
      point: offset === undefined ? "sole" : "ball",
      target: {
        type: "proportional",
        of: { type: "root" },
        axes: "heading",
        x: {
          from: sole,
          ...(offset === undefined ? {} : { shares: { hipHalfWidth: offset.x } }),
        },
        y: { from: sole },
        z: {
          from: sole,
          ...(offset === undefined ? {} : { shares: { footLength: offset.z } }),
        },
      },
    });
    const spread = handPhrase({
      beats: [
        {
          name: "stroke",
          hold: seconds.hold,
          hands: SIDES.map(
            (side): Hand => ({
              side,
              fingers: "eased",
              at: { ...SPREAD, ...hands },
            }),
          ),
        },
      ],
      back: "risen",
    });
    return supportedPlay({
      name: "curtsy",
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "prepare", length: seconds.step },
        { name: "placed", length: seconds.lower },
        { name: "stroke", length: seconds.hold, still: true },
        { name: "strokeLeave", length: seconds.rise },
        { name: "risen", length: seconds.step },
      ],
      base: AutoMovieMotionHumanBase.footwork<string>({
        start: "start", end: "end",
        steps: [
          footfall("start", "placed", { x: -sign * across, z: -behind }),
          footfall("risen", "end"),
        ],
        sink: [
          { time: "placed", depth: 0 }, { time: "stroke", depth },
          { time: "strokeLeave", depth }, { time: "risen", depth: 0 },
        ],
        lift: clearance,
      }),
      work: [
        ...(skirt === undefined ? spread.operations : SIDES.map((side) => materialGrip({
          side, prop: skirt.prop, particle: skirt.grasp[side].particle, release: "strokeLeave", back: "risen",
          stages: [{ time: "placed", to: skirt.grasp[side].at }, { time: "stroke", to: skirt.lifted[side] }],
        }))),
        AutoMovieMotionHumanPose.add<string>({
          angles: { head: [nodDegrees, 0, 0] }, start: "start", end: "end",
          rise: { start: "placed", end: "stroke" }, fall: { start: "strokeLeave", end: "risen" },
        }),
        ...besides({ ...body, reached: "stroke", leave: "strokeLeave" }),
      ],
      decisive: "stroke",
    });
  }

  /** The parameters of {@link curtsy}. */
  export interface ICurtsy extends Pick<Gesture, "manner" | "body"> {
    /** The foot that goes behind. */
    readonly backFoot: AutoMovieHumanSide;

    /** Foot lengths it goes back. */
    readonly behind: number;

    /** Hip half-widths it goes across, past the other foot's line above 2. */
    readonly across: number;

    /** How deep the hips sink. */
    readonly depth: IAutoMovieMotionHumanTrunk.Depth;

    /**
     * Metres the foot clears the floor on its way.
     *
     * @exclusiveMinimum 0
     */
    readonly clearance: number;

    /**
     * Degrees the head dips.
     *
     * @minimum 0
     */
    readonly nodDegrees: number;

    /** Seconds of the step back and again forward, down, held and up. */
    readonly seconds: Readonly<Record<"step" | "lower" | "hold" | "rise", number>>;

    /** What differs from the place of the hands spread beside the skirt; nothing when absent. */
    readonly hands?: Partial<IHandPlace>;

    /** The skirt taken in both hands; the hands spread beside it when absent. */
    readonly skirt?: {
      /** The soft prop. */
      readonly prop: string;

      /** The particle each hand takes, and where it is then. */
      readonly grasp: Readonly<Record<AutoMovieHumanSide, {
        readonly particle: number;
        readonly at: IAutoMovieMotionFrameTarget;
      }>>;

      /** Where each hand has lifted it at the deepest. */
      readonly lifted: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;
    };
  }

  /** Curtsies by their depth. The numbers are authored choices. */
  export const CURTSIES = {
    light: {
      behind: 1,
      across: 1.4,
      depth: 0.08,
      clearance: 0.03,
      nodDegrees: 8,
      seconds: { step: 0.4, lower: 0.5, hold: 0.3, rise: 0.6 },
    },
    formal: {
      behind: 1.2,
      across: 1.8,
      depth: 0.2,
      clearance: 0.03,
      nodDegrees: 16,
      seconds: { step: 0.5, lower: 0.9, hold: 0.8, rise: 1.1 },
    },
  } as const satisfies Record<string, Omit<ICurtsy, "backFoot">>;

  const SPREAD: IHandPlace = {
    out: 1.9,
    up: -0.85,
    ahead: 0.35,
    fingers: { x: 0.6, y: -1, z: 0.3 },
    palm: { x: -0.4, y: -0.2, z: -1 },
  };

  /**
   * Raise a hand to be seen: in class, with hesitation, or for a taxi.
   *
   * @param props The hand, how it is raised and the times.
   * @returns The play. The hand is up from `stroke` to `strokeLeave`.
   */
  export function raiseHand(props: IRaiseHand): IAutoMovieMotionHumanPlay {
    const { fingers, at } = RAISED[props.form];
    return handGesture("raiseHand", props, [
      { side: props.side, fingers, at: { ...at, ...props.at } },
    ]);
  }

  /** The parameters of {@link raiseHand}. */
  export interface IRaiseHand extends Gesture {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** `classroom` straight up, `tentative` beside the ear, `hailTaxi` up and out ahead. */
    readonly form: keyof typeof RAISED;

    /** What differs from the form's own place; nothing when absent. */
    readonly at?: Partial<IHandPlace>;
  }

  const RAISED = {
    classroom: {
      fingers: "saluteFlat",
      at: {
        from: { reach: { out: 0, up: 85, stretch: 1 } },
        fingers: { x: 0, y: 1, z: 0 },
        palm: { x: 0, y: 0, z: 1 },
      },
    },
    tentative: {
      fingers: "eased",
      at: {
        from: { side: "ear" },
        out: 0.6,
        up: -0.1,
        ahead: 0.3,
        fingers: { x: 0, y: 1, z: 0.2 },
        palm: { x: -0.2, y: 0, z: 1 },
      },
    },
    hailTaxi: {
      fingers: "eased",
      at: {
        from: { reach: { out: 15, up: 45, stretch: 0.95 } },
        fingers: { x: 0.3, y: 1, z: 0.8 },
        palm: { x: 0, y: -0.6, z: 1 },
      },
    },
  } as const satisfies Record<string, Shown>;

  /**
   * Stop somebody: the arm is out at the shoulder with the palm set against them.
   *
   * @param props The hand and the times.
   * @returns The play. The palm stands from `stroke` to `strokeLeave`.
   */
  export function stopPalm(props: IStopPalm): IAutoMovieMotionHumanPlay {
    return handGesture("stopPalm", props, [
      {
        side: props.side,
        fingers: "count5",
        at: {
          from: { reach: { out: 0, up: 0, stretch: 0.95 } },
          fingers: { x: 0, y: 1, z: 0 },
          palm: { x: 0, y: 0, z: 1 },
          ...props.at,
        },
      },
    ]);
  }

  /** The parameters of {@link stopPalm}. */
  export interface IStopPalm extends Gesture {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** What differs from the arm stretched straight ahead; nothing when absent. */
    readonly at?: Partial<IHandPlace>;
  }

  /** A firm stop. The numbers are authored choices. */
  export const STOP_PALM = {
    approach: 0.3,
    hold: 0.9,
    retract: 0.45,
    body: { face: GESTURE_FACES.stern },
  } as const satisfies Omit<IStopPalm, "side">;

  /**
   * Call somebody over with the curling fingers, or with a toss of the head.
   *
   * @param props How it is done, how often and the times.
   * @returns The play. The calls run from `stroke` to `strokeEnd`.
   */
  export function beckon(props: IBeckon): IAutoMovieMotionHumanPlay {
    const { repeat } = props;
    const window = {
      start: "stroke",
      end: "strokeEnd",
      repeat: { count: repeat.count },
    };
    if (props.form === "headJerk") {
      const { side, tossDegrees, approach, retract, manner, body } = props;
      const turn: number = side === "left" ? tossDegrees : -tossDegrees;
      return gesturePlay("beckon", {
        clock: {
          phases: [
            { name: "prepare", length: approach },
            {
              name: "stroke", fixed: true,
              length: { type: "paced", amount: repeat.count, pace: { amount: 1, seconds: repeat.cycle } },
            },
            { name: "strokeEnd", length: retract },
          ],
          ...(manner === undefined ? {} : { manner }),
        },
        // The chin goes up and over to the side they are to come to.
        operations: [AutoMovieMotionHumanPose.add<string>({
          ...window, angles: { head: [-tossDegrees, -turn, turn] },
        })],
      }, "stroke", besides({ ...body, reached: "stroke", leave: "strokeEnd" }));
    }
    const { side, curl, wristDegrees } = props;
    const { digits, fingers, at } = CALLS[props.form];
    return handGesture(
      "beckon",
      props,
      [
        {
          side,
          fingers,
          at: { ...at, ...props.at },
        },
      ],
      repeat,
      [
        AutoMovieMotionHumanPose.add<string>({
          ...window,
          angles: {
            ...digitBend([side], digits, curl),
            [side === "left" ? "leftHand" : "rightHand"]: [wristDegrees, 0, 0],
          },
        }),
      ],
    );
  }

  /** The parameters of {@link beckon}. */
  export type IBeckon =
    | (Gesture & {
        /** One finger or all four with the palm up, or all four with the palm down. */
        readonly form: keyof typeof CALLS;
        readonly side: AutoMovieHumanSide;

        /** What differs from the form's own place; nothing when absent. */
        readonly at?: Partial<IHandPlace>;

        /** The number and the seconds of the calls. */
        readonly repeat: IHandPhrase.IRepeat;

        /** Degrees the fingers curl, from the knuckle to the tip. */
        readonly curl: readonly [number, number, number];

        /** Degrees the wrist bends with them. */
        readonly wristDegrees: number;
      })
    | (Omit<bodyGesture.ITiming, "hold" | "retract"> & Pick<Gesture, "body"> & {
        /** The head tosses to one side: come this way. */
        readonly form: "headJerk";

        /** The side they are to come to. */
        readonly side: AutoMovieHumanSide;
        readonly repeat: IHandPhrase.IRepeat;

        /** Degrees the head goes up, over and round. */
        readonly tossDegrees: number;

        /**
         * Seconds the head rests after the last toss.
         *
         * @exclusiveMinimum 0
         */
        readonly retract: number;
      });

  /** Ways to call. The numbers are authored choices. */
  export const BECKONS = {
    palmUpIndex: {
      form: "palmUpIndex",
      repeat: { count: 2, cycle: 0.5 },
      curl: [45, 75, 40],
      wristDegrees: 8,
    },
    palmUpAllFingers: {
      form: "palmUpAllFingers",
      repeat: { count: 2, cycle: 0.55 },
      curl: [55, 60, 30],
      wristDegrees: 15,
    },
    palmDown: {
      form: "palmDown",
      repeat: { count: 3, cycle: 0.45 },
      curl: [60, 55, 30],
      wristDegrees: 25,
    },
    headJerk: {
      form: "headJerk",
      repeat: { count: 1, cycle: 0.5 },
      tossDegrees: 10,
      approach: 0.15,
      retract: 0.2,
    },
  } as const satisfies Record<string, DistributedOmit<IBeckon, "side">>;

  const CALLS = {
    palmUpIndex: {
      digits: ["Index"],
      fingers: "count1",
      at: {
        out: 0.7,
        up: 0,
        ahead: 1,
        fingers: { x: -0.1, y: 0.4, z: 1 },
        palm: { x: -0.2, y: 1, z: 0 },
      },
    },
    palmUpAllFingers: {
      digits: ["Index", "Middle", "Ring", "Little"],
      fingers: "eased",
      at: {
        out: 0.8,
        up: -0.05,
        ahead: 1.05,
        fingers: { x: -0.1, y: 0.4, z: 1 },
        palm: { x: -0.2, y: 1, z: 0 },
      },
    },
    palmDown: {
      digits: ["Index", "Middle", "Ring", "Little"],
      fingers: "eased",
      at: {
        out: 1,
        up: 0.25,
        ahead: 1.35,
        fingers: { x: 0, y: 0.1, z: 1 },
        palm: { x: 0, y: -1, z: 0 },
      },
    },
  } as const satisfies Record<string, Shown & { digits: readonly digitBend.Digit[] }>;

  /**
   * Salute with the fingertip on the temple or on a hat's brim, or flick two fingers off it.
   *
   * @param props The hand, the form, the brim and the times.
   * @returns The play. A military salute stands from `stroke` to `strokeLeave`; a
   *   casual one touches off at `open` and ends its flick at `stroke`.
   */
  export function salute(props: ISalute): IAutoMovieMotionHumanPlay {
    const { side, brim } = props;
    // The tip lies on that very point, with the slant of the hand its service asks for.
    const from: IHandPlace["from"] = brim === undefined
      ? { side: "temple" }
      : { frame: brim };
    if (props.form === "casualTwoFinger") return twoStepGesture("salute", props,
      [{ side, surface: "indexTip", fingers: TWO_FINGERS, at: { from, ...TOUCHED_OFF, ...props.at } }],
      [{ side, surface: "indexTip", at: { from, ...FLICKED, ...props.to } }]);
    return handGesture("salute", props, [
      {
        side,
        surface: "indexTip",
        fingers: "saluteFlat",
        at: { from, ...SALUTES[props.form], ...props.at },
      },
    ]);
  }

  /** The parameters of {@link salute}. */
  export type ISalute = {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** The point of a worn hat's brim the fingers go to; the temple when absent. */
    readonly brim?: IAutoMovieMotionFrameTarget;

    /** What differs from the fingertip on that point; nothing when absent. */
    readonly at?: Partial<IHandPlace>;
  } & (
    | (Gesture & {
        /** `militaryUS` with the palm down, `militaryBritish` with the palm ahead. */
        readonly form: keyof typeof SALUTES;
      })
    | (twoStepGesture.ITwoStep & {
        /** Two fingers flick off the temple. */
        readonly form: "casualTwoFinger";

        /** What differs from the end of the flick; nothing when absent. */
        readonly to?: Partial<IHandPlace>;
      })
  );

  /** Salutes. The numbers are authored choices. */
  export const SALUTE_STYLES = {
    militaryUS: { form: "militaryUS", approach: 0.32, hold: 1.2, retract: 0.25 },
    militaryBritish: {
      form: "militaryBritish",
      approach: 0.34,
      hold: 1.2,
      retract: 0.25,
    },
    casualTwoFinger: {
      form: "casualTwoFinger",
      approach: 0.3,
      move: 0.2,
      hold: 0.15,
      retract: 0.35,
      body: { face: GESTURE_FACES.sly, angles: { head: [0, 5, 0] } },
    },
  } as const satisfies Record<string, DistributedOmit<ISalute, "side" | "brim">>;

  const SALUTES = {
    militaryUS: {
      fingers: { x: -0.75, y: 0.65, z: 0.15 },
      palm: { x: -0.2, y: -0.7, z: 0.6 },
    },
    militaryBritish: {
      fingers: { x: -0.75, y: 0.65, z: 0 },
      palm: { x: 0, y: 0, z: 1 },
    },
  } as const satisfies Record<string, IHandPlace>;
  const TOUCHED_OFF: IHandPlace = {
    fingers: { x: -0.6, y: 0.8, z: 0 },
    palm: { x: 0, y: -0.2, z: 1 },
  };
  const FLICKED: IHandPlace = {
    out: 0.7,
    up: 0.35,
    ahead: 0.75,
    fingers: { x: 0.2, y: 0.8, z: 0.6 },
    palm: { x: -0.3, y: -0.4, z: 1 },
  };

  /** The index and the middle together, the others folded. */
  const TWO_FINGERS: handDigits.Fingers = [
    { type: "pose", digit: "thumb", flexion: [0, 40, 50] },
    { type: "pose", digit: "index", flexion: [0, 0, 0] },
    { type: "pose", digit: "middle", flexion: [0, 0, 0] },
    { type: "pose", digit: "ring", flexion: [75, 85, 60] },
    { type: "pose", digit: "little", flexion: [75, 85, 60] },
  ];
}

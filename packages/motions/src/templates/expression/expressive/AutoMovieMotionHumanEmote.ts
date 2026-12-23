import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import type { handGesture } from "../../../internal/gesture/handGesture";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { laidPlace } from "../../../internal/gesture/laidPlace";
import { posedDigit } from "../../../internal/hand/posedDigit";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { sided } from "../../../internal/social-act/sided";
import type { IStance } from "../../../internal/stance/IStance";
import { stancePlay } from "../../../internal/stance/stancePlay";
import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Hand = IHandPhrase.IHand;
type Gesture = handGesture.IGesture;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Feelings that take the whole body: triumph, joy, rage, welcome, shyness and shame.
 *
 * Each starts and ends on the performer's own feet. Named manners are exported values
 * spread into the parameters.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanEmote.angryTantrum({
 *     ...AutoMovieMotionHumanEmote.ANGRY_TANTRUMS.stamping, stompFoot: "right",
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanEmote {
  /**
   * Throw both fists up in a V and shake them, with a spin in the air if asked.
   *
   * @param props The shakes, the spin, the times and the rest of the body.
   * @returns The play. The fists are up at `stroke` and shake to `strokeEnd`. With a spin
   *   the feet leave at `airborne` and land at `landed`. The arms come down from
   *   `celebrated`.
   */
  export function victoryCelebrate(props: IVictory): IAutoMovieMotionHumanPlay {
    const { shakes, spin, approach, hold, retract, manner, body } = props;
    const leap = spin === undefined ? undefined : leapt("strokeEnd", spin, "landedLeave");
    const { clock, operations } = handPhrase({
      beats: [
        {
          name: "stroke", hands: RAISED, repeat: shakes,
          ...(approach === undefined ? {} : { approach }),
        },
        ...(leap === undefined ? [] : leap.beats([])),
        // The fists stay up for the hold.
        { name: "celebrated", hands: [], approach: hold },
      ],
      ...(retract === undefined ? {} : { retract }),
    });
    return supportedPlay({
      name: "victoryCelebrate",
      ...(manner === undefined ? {} : { manner }),
      phases: clock.phases,
      base: leap?.base ?? AutoMovieMotionHumanBase.entered(),
      work: [
        ...(leap?.work ?? []),
        ...operations,
        ...besides({ ...body, reached: "stroke", leave: "celebrated" }),
      ],
      decisive: "stroke",
    });
  }

  /** The parameters of {@link victoryCelebrate}. */
  export interface IVictory extends Gesture {
    /** The number and the seconds of the shakes of the fists. */
    readonly shakes: IHandPhrase.IRepeat;

    /** A leap with turns after the shakes; the feet stay down when absent. */
    readonly spin?: ILeap & {
      /** Whole turns about the upright body, positive to the left. */
      readonly twists: number;
    };

    /**
     * Seconds the fists stay up at the end.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;
  }

  /** How a body leaves both feet and lands on them. */
  export interface ILeap {
    /**
     * Seconds of the crouch.
     *
     * @exclusiveMinimum 0
     */
    readonly crouch: number;

    /**
     * Seconds of the push up to the toes.
     *
     * @exclusiveMinimum 0
     */
    readonly push: number;

    /** How high the body rises. */
    readonly apex: NonNullable<IAutoMovieMotionHumanFlightCourse["apex"]>;

    /**
     * Seconds from the touch of the feet to a stand.
     *
     * @exclusiveMinimum 0
     */
    readonly recover: number;
  }

  /** Triumphs. The numbers are authored choices. */
  export const VICTORIES = {
    standing: {
      shakes: { count: 4, cycle: 0.28 }, approach: 0.35, hold: 0.8, retract: 0.6,
      body: { face: GESTURE_FACES.grin, angles: { chest: [-8, 0, 0], head: [-12, 0, 0] } },
    },
    spinning: {
      shakes: { count: 3, cycle: 0.28 }, approach: 0.35, hold: 0.7, retract: 0.6,
      spin: { twists: 1, crouch: 0.3, push: 0.2, apex: 0.25, recover: 0.4 },
      body: { face: GESTURE_FACES.grin, angles: { chest: [-6, 0, 0], head: [-8, 0, 0] } },
    },
  } as const satisfies Record<string, IVictory>;

  const RAISED: readonly Hand[] = SIDES.map((side): Hand => ({
    side, surface: "fist", fingers: "fist",
    at: { out: 1.9, up: 1.8, ahead: 0.25, fingers: { x: 0.35, y: 1, z: 0 }, palm: { x: -0.3, y: 0, z: 1 } },
    to: { out: 1.8, up: 1.6, ahead: 0.35, fingers: { x: 0.25, y: 1, z: 0.2 }, palm: { x: -0.3, y: 0, z: 1 } },
  }));

  /**
   * Jump for joy, the arms swinging up with the leap.
   *
   * @param props The leap, the times and the rest of the body.
   * @returns The play. The arms are back at `crouched`, the feet leave at `airborne`
   *   with the arms up and land at `landed`. The arms come down while the legs recover.
   */
  export function jumpForJoy(props: IJumpForJoy): IAutoMovieMotionHumanPlay {
    const { leap, manner, body } = props;
    const { beats, base, work } = leapt("start", leap, "end");
    const { clock, operations } = handPhrase({ beats: beats(UP, SWUNG_BACK), retract: leap.recover });
    return supportedPlay({
      name: "jumpForJoy",
      ...(manner === undefined ? {} : { manner }),
      phases: clock.phases,
      base,
      work: [...work, ...operations, ...besides({ ...body, reached: "airborne", leave: "landed" })],
      decisive: "airborne",
    });
  }

  /** The parameters of {@link jumpForJoy}. */
  export interface IJumpForJoy extends Pick<Gesture, "manner" | "body"> {
    /** The crouch, the leap and the landing. */
    readonly leap: ILeap;
  }

  /** Jumps for joy. The numbers are authored choices. */
  export const JUMPS_FOR_JOY = {
    glad: {
      leap: { crouch: 0.35, push: 0.22, apex: 0.18, recover: 0.6 },
      body: { face: GESTURE_FACES.smile, angles: { chest: [-6, 0, 0], head: [-8, 0, 0] } },
    },
    ecstatic: {
      leap: { crouch: 0.4, push: 0.24, apex: 0.35, recover: 0.7 },
      body: { face: GESTURE_FACES.grin, angles: { chest: [-10, 0, 0], head: [-14, 0, 0] } },
    },
  } as const satisfies Record<string, IJumpForJoy>;

  const SWUNG_BACK: readonly Hand[] = SIDES.map((side): Hand => ({
    side, fingers: "eased",
    at: { out: 1.3, up: -1.3, ahead: -0.6, fingers: { x: 0.1, y: -0.8, z: -0.6 }, palm: { x: -1, y: 0, z: 0 } },
  }));
  const UP: readonly Hand[] = SIDES.map((side): Hand => ({
    side, fingers: "count5",
    at: { out: 1.7, up: 1.85, ahead: 0.2, fingers: { x: 0.3, y: 1, z: 0 }, palm: { x: -0.2, y: 0, z: 1 } },
  }));

  /**
   * Rage: clench the fists, shake them and stamp one foot, thrusting the head out with
   * each stamp.
   *
   * @param props The fists, the foot, the stamps, the thrust, the times and the rest of
   *   the body.
   * @returns The play. The fists are clenched at `stroke` and shake to `strokeEnd`. The
   *   foot lands at `stomp1`, `stomp2` and so on, and the rage goes from `vented`.
   */
  export function angryTantrum(props: IAngryTantrum): IAutoMovieMotionHumanPlay {
    const { fists, shakes, stompFoot, stomps, thrustDegrees, approach, hold, retract, manner, body } = props;
    const { count, lift, load, stamp, rest } = stomps;
    const { clock, operations } = handPhrase({
      beats: [
        { name: "stroke", hands: CLENCHED[fists], approach, repeat: shakes },
        { name: "loaded", hands: [], approach: load },
        ...Array.from({ length: count }, (_, i) => (
          { name: `stomp${i + 1}`, hands: [], approach: stamp, hold: rest }
        )),
        // The fists stay clenched for the hold.
        { name: "vented", hands: [], approach: hold },
      ],
      retract,
    });
    const rows = Array.from({ length: count }, (_, i) => ({
      leave: i === 0 ? "loaded" : `stomp${i}Leave`, time: `stomp${i + 1}`, end: `stomp${i + 1}Leave`,
    }));
    const over = (time: string, share: number) => ({ time, side: AutoMovieMotionHumanSide.other(stompFoot), share });
    return supportedPlay({
      name: "angryTantrum",
      ...(manner === undefined ? {} : { manner }),
      phases: clock.phases,
      base: AutoMovieMotionHumanBase.footwork<string>({
        start: "start",
        end: "end",
        lift,
        steps: rows.map(({ leave, time }) => ({
          side: stompFoot, leave, time, point: "sole", kept: true,
          target: { type: "site", site: sided("sole", stompFoot) },
        })),
        weight: [
          over("start", 0), over("strokeEnd", 0), over("loaded", 1), over(`stomp${count}Leave`, 1), over("vented", 0),
        ],
      }),
      work: [
        ...operations,
        ...rows.map(({ leave, time, end }) => AutoMovieMotionHumanPose.add<string>({
          angles: { neck: [thrustDegrees, 0, 0], head: [-thrustDegrees, 0, 0] },
          start: leave, end, rise: { start: leave, end: time }, fall: { start: time, end },
        })),
        ...besides({ ...body, reached: "stroke", leave: "vented" }),
      ],
      decisive: "stomp1",
    });
  }

  /** The parameters of {@link angryTantrum}. */
  export interface IAngryTantrum extends Pick<Gesture, "manner" | "body"> {
    /** The fists are clenched down at the `sides`, or `raised` before the shoulders. */
    readonly fists: keyof typeof CLENCHED;

    /** The number and the seconds of the shakes of the fists, before the first stamp. */
    readonly shakes: IHandPhrase.IRepeat;

    /** The foot that stamps. */
    readonly stompFoot: AutoMovieHumanSide;

    /** The stamps. */
    readonly stomps: {
      /**
       * How many.
       *
       * @minimum 1
       * @multipleOf 1
       */
      readonly count: number;

      /**
       * Metres the foot is lifted.
       *
       * @exclusiveMinimum 0
       */
      readonly lift: number;

      /**
       * Seconds the weight takes to the other foot.
       *
       * @exclusiveMinimum 0
       */
      readonly load: number;

      /**
       * Seconds of one stamp, up and down.
       *
       * @exclusiveMinimum 0
       */
      readonly stamp: number;

      /**
       * Seconds the foot stays down after each.
       *
       * @exclusiveMinimum 0
       */
      readonly rest: number;
    };

    /** Degrees the neck throws the head forward with each stamp; the face stays level. */
    readonly thrustDegrees: number;

    /**
     * Seconds to clench.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds the fists stay clenched after the last stamp.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * Seconds to calm down.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;
  }

  /** Rages. The numbers are authored choices. */
  export const ANGRY_TANTRUMS = {
    /** Beside oneself: the fists up and three stamps. */
    stamping: {
      fists: "raised", shakes: { count: 4, cycle: 0.22 }, thrustDegrees: 14,
      stomps: { count: 3, lift: 0.18, load: 0.22, stamp: 0.32, rest: 0.12 }, approach: 0.3, hold: 0.6, retract: 0.7,
      body: {
        lean: 10, face: GESTURE_FACES.stern,
        angles: { chest: [6, 0, 0], leftShoulder: [6, 10, 0], rightShoulder: [6, 10, 0] },
      },
    },

    /** Held in: the fists at the sides and one stamp. */
    seething: {
      fists: "sides", shakes: { count: 6, cycle: 0.16 }, thrustDegrees: 10,
      stomps: { count: 1, lift: 0.12, load: 0.25, stamp: 0.34, rest: 0.2 }, approach: 0.35, hold: 0.8, retract: 0.8,
      body: {
        lean: 6, face: GESTURE_FACES.stern,
        angles: { leftShoulder: [4, 12, 0], rightShoulder: [4, 12, 0] },
      },
    },
  } as const satisfies Record<string, Omit<IAngryTantrum, "stompFoot">>;

  const CLENCHED = {
    raised: SIDES.map((side): Hand => ({
      side, surface: "fist", fingers: "fist",
      at: { out: 1.35, up: 0.35, ahead: 0.75, fingers: { x: 0, y: 1, z: 0.1 }, palm: { x: -0.8, y: 0, z: -0.4 } },
      to: { out: 1.35, up: 0.2, ahead: 0.85, fingers: { x: 0, y: 1, z: 0.35 }, palm: { x: -0.8, y: 0, z: -0.4 } },
    })),
    sides: SIDES.map((side): Hand => ({
      side, surface: "fist", fingers: "fist",
      at: { out: 1.6, up: -1.35, ahead: 0.05, fingers: { x: 0.1, y: -1, z: 0.1 }, palm: { x: -1, y: 0, z: 0 } },
      to: { out: 1.65, up: -1.33, ahead: 0.08, fingers: { x: 0.15, y: -1, z: 0.1 }, palm: { x: -1, y: 0, z: 0 } },
    })),
  };

  /**
   * Welcome somebody with open arms, stepping toward them.
   *
   * @param props The width of the arms, the step, the times and the rest of the body with
   *   the gaze on the guest. Without `retract` the arms stay open to the action's end, for
   *   an embrace to go on from.
   * @returns The play. The foot leaves at `loaded` and lands as the arms are open, from
   *   `stroke` to `strokeLeave`.
   */
  export function welcomeOpenArms(props: IWelcome): IAutoMovieMotionHumanPlay {
    return stancePlay({
      name: "welcomeOpenArms",
      stance: props,
      hands: SIDES.map((side): Hand => ({ side, fingers: "eased", at: OPENED[props.width] })),
    });
  }

  /** The parameters of {@link welcomeOpenArms}. */
  export interface IWelcome extends IStance {
    /** `chest` with the forearms before the ribs, or `wide` at the height of the shoulders. */
    readonly width: keyof typeof OPENED;

    /** The step toward the guest and the hips over it. */
    readonly feet: IStance.IFeet & { readonly step: IStance.IStep };

    /** The face, the bearing and the eyes on the guest. */
    readonly body: besides.IBody & { readonly gaze: NonNullable<besides.IBody["gaze"]> };
  }

  /** Welcomes, stepping with the left foot. The numbers are authored choices. */
  export const WELCOMES = {
    guest: {
      width: "chest", approach: 0.6, hold: 1.2, retract: 0.7,
      feet: { step: { side: "left", out: 0, ahead: 1.4, lift: 0.05, load: 0.3 }, weight: { side: "left", share: 0.5 } },
      body: { face: GESTURE_FACES.smile, lean: 4, angles: { head: [-3, 5, 0] } },
    },

    /** The arms stay open for the embrace. */
    longLost: {
      width: "wide", approach: 0.7, hold: 1,
      feet: { step: { side: "left", out: 0, ahead: 1.9, lift: 0.05, load: 0.3 }, weight: { side: "left", share: 0.6 } },
      body: { face: GESTURE_FACES.grin, lean: 6, angles: { chest: [-6, 0, 0], head: [-4, 0, 0] } },
    },
  } as const satisfies Record<string, Omit<IWelcome, "body"> & { readonly body: Omit<besides.IBody, "gaze"> }>;

  const OPENED = {
    chest: { out: 2.1, up: -0.1, ahead: 0.9, fingers: { x: 0.4, y: 0.1, z: 1 }, palm: { x: -0.3, y: 1, z: 0.4 } },
    wide: { out: 3, up: 0.3, ahead: 0.8, fingers: { x: 0.9, y: 0.2, z: 0.6 }, palm: { x: -0.5, y: 0.4, z: 0.9 } },
  } as const satisfies Record<string, IHandPlace>;

  /**
   * Be shy: turn one foot in, hunch the shoulders, duck the head and look up from under it.
   *
   * @param props The hands, the foot, the times and the rest of the body. Without
   *   `retract` the shyness stays to the action's end.
   * @returns The play. Everything is there from `stroke` to `strokeLeave`. The foot turns
   *   in until `stroke`, and back from `strokeLeave`.
   */
  export function bashfulShy(props: IBashful): IAutoMovieMotionHumanPlay {
    const { hands, toe, retract } = props;
    return stancePlay({
      name: "bashfulShy",
      stance: props,
      hands: SHY[hands],
      ...(hands === "behind" ? {
        before: [{ name: "passed", approach: props.approach, hands: BEHIND_HIPS }],
        after: [{ name: "parted", approach: props.approach, hands: BEHIND_HIPS }],
      } : {}),
      more: [AutoMovieMotionHumanFoot.pivot<string>({
        side: toe.side, point: toe.about, yaw: -toe.inwardDegrees, start: "start", end: "stroke",
        ...(retract === undefined ? {} : { back: "end" }),
        ...(toe.heelDegrees === undefined ? {} : { heel: toe.heelDegrees }),
      })],
    });
  }

  /** The parameters of {@link bashfulShy}. */
  export interface IBashful extends Omit<IStance, "feet"> {
    /** The hands are joined `behind` the back, or pluck at the `hem` before the hips. */
    readonly hands: keyof typeof SHY;

    /** The foot that turns in. */
    readonly toe: {
      readonly side: AutoMovieHumanSide;

      /** The part of the foot that stays. */
      readonly about: "ball" | "heel";

      /** Degrees the toes turn toward the other foot. */
      readonly inwardDegrees: number;

      /** Degrees the heel rises over the ball; it stays down when absent. */
      readonly heelDegrees?: number;
    };
  }

  /** Shyness. The numbers are authored choices; the author names the foot. */
  export const BASHFULS = {
    /** Hands behind, swaying, with a glance to the side. */
    coy: {
      hands: "behind", toe: { about: "ball", inwardDegrees: 25, heelDegrees: 18 }, approach: 0.5, hold: 2.2, retract: 0.7,
      body: {
        face: GESTURE_FACES.sheepish,
        angles: { leftShoulder: [6, 9, 0], rightShoulder: [6, 9, 0], neck: [8, 0, 0], head: [10, 6, 14] },
      },
      swings: [{ angles: { spine: [0, 0, 5] }, repeat: { count: 2, opposite: true } }],
    },

    /** The hands busy at the hem. */
    tongueTied: {
      hands: "hem", toe: { about: "heel", inwardDegrees: 18 }, approach: 0.5, hold: 2, retract: 0.6,
      body: {
        face: GESTURE_FACES.sheepish,
        angles: { chest: [6, 0, 0], leftShoulder: [8, 8, 0], rightShoulder: [8, 8, 0], neck: [10, 0, 0], head: [14, 0, 0] },
      },
      swings: [{
        angles: { leftHand: [10, 0, 0], rightHand: [-10, 0, 0] }, repeat: { count: 4, opposite: true },
      }],
    },
  } as const satisfies Record<string, Omit<IBashful, "toe"> & { readonly toe: Omit<IBashful["toe"], "side"> }>;

  const BEHIND_HIPS: readonly Hand[] = SIDES.map((side): Hand => ({
    side,
    at: {
      from: { side: "hip" }, out: 0.5, up: -0.2, ahead: -0.45,
      fingers: { x: 0, y: -1, z: -0.2 }, palm: { x: -1, y: 0, z: 0 },
    },
  }));

  const SHY: Readonly<Record<"behind" | "hem", readonly Hand[]>> = {
    behind: [
      { side: "left", surface: "handBack", touch: true, at: { type: "site", site: "lowerBack" } },
      { side: "right", surface: "handBack", touch: true, at: { type: "site", site: "palmLeft" } },
    ],
    hem: SIDES.map((side): Hand => ({
      side, surface: "indexPad", fingers: "moneyRub",
      at: {
        from: { region: "abdomen" }, out: 0.2, up: -0.55, ahead: 0.3,
        fingers: { x: -0.5, y: -0.8, z: 0.3 }, palm: { x: 0, y: 0, z: -1 },
      },
    })),
  };

  /**
   * Hide the face behind both palms, and peek between the fingers if asked.
   *
   * @param props The place of the palms, the peek, the times and the rest of the body.
   * @returns The play. The face is covered from `stroke` to `strokeLeave`. With a peek the
   *   fingers are apart from `peeked` to `peekedLeave`.
   */
  export function embarrassedCover(props: IEmbarrassed): IAutoMovieMotionHumanPlay {
    const { cover, peek, approach, hold, retract, manner, body, sway } = props;
    const covering = (fingers: Hand["fingers"]): readonly Hand[] => SIDES.map((side): Hand => ({
      side, touch: true, ...(fingers === undefined ? {} : { fingers }),
      at: laidPlace(side, { ...COVERED[cover], region: sided("cheek", side), link: "head" }),
    }));
    const leave: string = peek === undefined ? "strokeLeave" : "peekedLeave";
    const { clock, operations } = handPhrase({
      beats: [
        { name: "stroke", hands: covering("eased"), approach, hold },
        ...(peek === undefined ? [] : [{ name: "peeked", hands: covering(PARTED), approach: peek.part, hold: peek.hold }]),
      ],
      retract,
    });
    return supportedPlay({
      name: "embarrassedCover",
      ...(manner === undefined ? {} : { manner }),
      phases: clock.phases,
      base: AutoMovieMotionHumanBase.entered(),
      work: [
        ...operations,
        AutoMovieMotionHumanPose.add<string>({
          angles: { spine: [0, sway.degrees, 0] }, start: "stroke", end: "strokeLeave",
          repeat: { count: sway.count, opposite: true },
        }),
        ...besides({ ...body, reached: "stroke", leave }),
      ],
      decisive: "stroke",
    });
  }

  /** The parameters of {@link embarrassedCover}. */
  export interface IEmbarrassed extends Pick<Gesture, "manner" | "body"> {
    /** The palms hold the `cheeks` with the eyes free, or lie before the whole `face` with the fingers over the eyes. */
    readonly cover: keyof typeof COVERED;

    /** The fingers part before the eyes for a look; they stay together when absent. */
    readonly peek?: {
      /**
       * Seconds the fingers take to part.
       *
       * @exclusiveMinimum 0
       */
      readonly part: number;

      /**
       * Seconds they stay apart.
       *
       * @exclusiveMinimum 0
       */
      readonly hold: number;
    };

    /** The degrees the trunk sways to each side while the face is covered, and how often. */
    readonly sway: { readonly degrees: number; readonly count: number };

    /**
     * Seconds of the way to the face.
     *
     * @exclusiveMinimum 0
     */
    readonly approach: number;

    /**
     * Seconds the face is covered, before a peek.
     *
     * @exclusiveMinimum 0
     */
    readonly hold: number;

    /**
     * Seconds of the way back.
     *
     * @exclusiveMinimum 0
     */
    readonly retract: number;
  }

  /** Embarrassment. The numbers are authored choices. */
  export const EMBARRASSED_COVERS = {
    /** Hot cheeks. */
    blushing: {
      cover: "cheeks", sway: { degrees: 3, count: 2 }, approach: 0.3, hold: 1.4, retract: 0.6,
      body: {
        face: GESTURE_FACES.sheepish,
        angles: { leftShoulder: [8, 8, 0], rightShoulder: [8, 8, 0], neck: [8, 0, 0], head: [10, 0, 0] },
      },
    },

    /** Wishing to vanish, and looking whether it worked. */
    peeking: {
      cover: "face", peek: { part: 0.25, hold: 0.8 }, sway: { degrees: 2.5, count: 1 },
      approach: 0.25, hold: 1.2, retract: 0.6,
      body: {
        face: GESTURE_FACES.sheepish,
        angles: {
          chest: [8, 0, 0], leftShoulder: [12, 8, 0], rightShoulder: [12, 8, 0], neck: [10, 0, 0], head: [12, 0, 0],
        },
      },
    },
  } as const satisfies Record<string, IEmbarrassed>;

  const COVERED = {
    cheeks: { normal: { x: 1, y: 0, z: 0.4 }, fingers: { x: 0, y: 1, z: -0.2 } },
    face: { normal: { x: 0.4, y: 0, z: 1 }, fingers: { x: -0.25, y: 1, z: 0 } },
  } as const;

  /** The fingers in two pairs, with a gap between the middle and the ring finger. */
  const PARTED = [
    posedDigit("thumb", [5, 10, 10]),
    posedDigit("index", [5, 10, 5], 10),
    posedDigit("middle", [5, 10, 5], 12),
    posedDigit("ring", [5, 10, 5], -12),
    posedDigit("little", [5, 10, 5], -14),
  ];

  /** A crouch, a leap off both feet and a soft landing, on beats of a hand phrase. The recovery is a beat's hold, or the way back to `end`. */
  function leapt(
    start: string,
    { crouch, push, apex, recover, twists }: ILeap & { readonly twists?: number },
    recovered: "landedLeave" | "end",
  ) {
    const launch = { type: "course", apex } as const;
    const course = { start: "airborne", end: "landed", launch, landing: "feet" } as const;
    const flight: IAutoMovieMotionHumanOperand<string> = twists === undefined
      ? AutoMovieMotionHumanFlight.arc<string>(course)
      : AutoMovieMotionHumanFlight.rotate<string>({ ...course, turns: { somersaults: 0, twists }, shape: "straight" });
    return {
      /** The hands at the bottom of the crouch and in the air; they stay as they were where none is named. */
      beats: (airborne: readonly Hand[], crouched: readonly Hand[] = []): readonly IHandPhrase.IBeat[] => [
        { name: "crouched", hands: crouched, approach: crouch },
        { name: "airborne", hands: airborne, approach: push },
        {
          name: "landed", hands: [], ...(recovered === "end" ? {} : { hold: recover }),
          approach: { type: "operation", operation: flight } satisfies IAutoMovieMotionHumanPhases.Length,
        },
      ],
      base: AutoMovieMotionHumanFlight.takeoff<string>({ start, time: "airborne", feet: "both", launch, arms: false }),
      work: [flight, AutoMovieMotionHumanFlight.land<string>({ time: "landed", end: recovered, feet: "both" })],
    };
  }
}

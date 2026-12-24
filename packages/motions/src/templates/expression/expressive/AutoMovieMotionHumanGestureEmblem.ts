import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import type { DistributedOmit } from "../../../internal/gesture/DistributedOmit";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { digitBend } from "../../../internal/gesture/digitBend";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handGesture } from "../../../internal/gesture/handGesture";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { pointedPlace } from "../../../internal/gesture/pointedPlace";
import { FOLDED_FINGER } from "../../../internal/hand/FOLDED_FINGER";
import type { handDigits } from "../../../internal/hand/handDigits";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

const { other } = AutoMovieMotionHumanSide;

type Hand = IHandPhrase.IHand;
type Gesture = handGesture.IGesture;
type Shown = Pick<Hand, "fingers"> & { readonly at: IHandPlace };
type Pulsed = Shown & { readonly to: IHandPlace };

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Signs of the hand that stand for a word.
 *
 * Each plays over whatever stand, walk or seat the performer entered on, with
 * free hands. The sign stands at `stroke`. Each has a place of its own, which
 * the author changes in part or as a whole. Named manners are exported values
 * spread into the parameters.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanGestureEmblem.thumbsUp({
 *     ...AutoMovieMotionHumanGestureEmblem.SIGNS.approve, sides: ["right"], approach: 0.4,
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanGestureEmblem {
  /** A sign held by one hand or, mirrored, by both. */
  export interface ISign extends Gesture {
    /**
     * The hands.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly sides: readonly AutoMovieHumanSide[];

    /** What differs from the sign's own place and turn of the hand; nothing when absent. */
    readonly at?: Partial<IHandPlace>;
  }

  /**
   * Show the raised thumb ahead of the chest.
   *
   * @param props The hands and the times.
   * @returns The play. The sign stands from `stroke` to `strokeLeave`.
   */
  export function thumbsUp(props: ISign): IAutoMovieMotionHumanPlay {
    return shown("thumbsUp", props, {
      fingers: "thumbUp",
      at: {
        out: 0.75,
        up: 0.05,
        ahead: 1.05,
        fingers: { x: -0.5, y: 0, z: 1 },
        palm: { x: -1, y: 0, z: -0.5 },
      },
    });
  }

  /**
   * Turn the thumb down ahead of the chest.
   *
   * @param props The hands and the times.
   * @returns The play. The sign stands from `stroke` to `strokeLeave`.
   */
  export function thumbsDown(props: ISign): IAutoMovieMotionHumanPlay {
    return shown("thumbsDown", props, {
      fingers: "thumbUp",
      at: {
        out: 0.85,
        up: 0.05,
        ahead: 1.05,
        fingers: { x: -0.5, y: 0, z: 1 },
        palm: { x: 1, y: 0, z: 0.5 },
      },
    });
  }

  /**
   * Close the thumb and the index into a ring: all right.
   *
   * @param props The hands and the times.
   * @returns The play. The ring stands from `stroke` to `strokeLeave`.
   */
  export function okSign(props: ISign): IAutoMovieMotionHumanPlay {
    return shown("okSign", props, {
      fingers: "ok",
      at: {
        out: 0.95,
        up: 0.4,
        ahead: 0.95,
        fingers: { x: 0, y: 1, z: 0.15 },
        palm: { x: -0.15, y: 0, z: 1 },
      },
    });
  }

  /**
   * Spread the index and the middle finger into a V.
   *
   * @param props The hands, where they show it, which way the palm faces and the
   *   times.
   * @returns The play. The sign stands from `stroke` to `strokeLeave`.
   */
  export function victorySign(props: IVictory): IAutoMovieMotionHumanPlay {
    return shown("victorySign", props, {
      fingers: "victory",
      at: { ...VICTORY_PLACES[props.place], palm: PALMS[props.palmFacing] },
    });
  }

  /** The parameters of {@link victorySign}. */
  export interface IVictory extends ISign {
    /** `chest` ahead of the shoulder, `cheek` beside the face for a portrait. */
    readonly place: keyof typeof VICTORY_PLACES;

    /** `out` toward the viewer; `in` toward the performer, an insult in some countries. */
    readonly palmFacing: keyof typeof PALMS;

    /** What differs from the place named by `place`; nothing when absent. */
    readonly at?: Partial<Omit<IHandPlace, "palm">>;
  }

  const VICTORY_PLACES = {
    chest: {
      out: 0.95,
      up: 0.45,
      ahead: 0.95,
      fingers: { x: 0, y: 1, z: 0.15 },
    },
    cheek: {
      from: { side: "cheek" },
      out: 0.35,
      up: -0.05,
      ahead: 0.2,
      fingers: { x: -0.25, y: 1, z: 0 },
    },
  } as const satisfies Record<string, Omit<IHandPlace, "palm">>;
  const PALMS = {
    out: { x: 0, y: 0, z: 1 },
    in: { x: 0, y: 0, z: -1 },
  } as const;

  /** The faces and the holds of signs. The numbers are authored choices. */
  export const SIGNS = {
    /** With {@link thumbsUp} or {@link okSign}. */
    approve: { hold: 0.8, body: { face: GESTURE_FACES.smile, angles: { head: [6, 0, 0] } } },

    /** With {@link thumbsDown}. */
    disapprove: { hold: 0.8, body: { face: GESTURE_FACES.frown, angles: { head: [3, 0, 0] } } },

    /** With {@link victorySign}. */
    cheerful: { hold: 0.8, body: { face: GESTURE_FACES.grin, angles: { head: [0, 6, 0] } } },
  } as const satisfies Record<string, Omit<ISign, "sides">>;

  /**
   * Shoot with the finger: the thumb drops, then the hand kicks up.
   *
   * @param props The hands, the target, the shots and the times.
   * @returns The play. Each shot is aimed at `aimed1`, `aimed2` and so on, and
   *   fired at `aimed1Leave`, `aimed2Leave` and so on.
   */
  export function fingerGun(props: IFingerGun): IAutoMovieMotionHumanPlay {
    const {
      sides, target, stretch, shots, barrels, drop, recoil, hammer, kickDegrees, wink,
      approach, hold, retract, manner, body,
    } = props;
    const hands = sides.map(
      (side): Hand => ({
        side,
        surface: "indexTip",
        fingers: barrels === "one" ? "fingerGun" : DOUBLE_BARREL,
        at: pointedPlace(side, target, stretch).finger,
      }),
    );
    const names: readonly string[] = Array.from(
      { length: shots },
      (_, i) => `aimed${i + 1}`,
    );
    const phrase = handPhrase({
      beats: [
        ...names.map((name, i): IHandPhrase.IBeat => {
          const way = i === 0 ? approach : recoil;
          return { name, hands, hold: drop, ...(way === undefined ? {} : { approach: way }) };
        }),
        { name: "rested", hands, approach: recoil, ...(hold === undefined ? {} : { hold }) },
      ],
      ...(retract === undefined ? {} : { retract }),
      ...(manner === undefined ? {} : { manner }),
    });
    const leave: string = hold === undefined ? "rested" : "restedLeave";
    return gesturePlay("fingerGun", phrase, "aimed1Leave", [
      ...besides({ ...body, reached: "aimed1", leave }),
      ...names.flatMap((name, i): IAutoMovieMotionHumanOperand<string>[] => {
        const fired: string = `${name}Leave`;
        const next: string = names[i + 1] ?? "rested";
        return [
          AutoMovieMotionHumanPose.add<string>({
            angles: digitBend(sides, ["Thumb"], hammer),
            start: name, end: next,
            rise: { start: name, end: fired }, fall: { start: fired, end: next },
          }),
          AutoMovieMotionHumanPose.add<string>({
            angles: Object.fromEntries(sides.map((side) => [`${side}Hand`, [-kickDegrees, 0, 0] as const])),
            start: fired, end: next, repeat: { count: 1 },
          }),
          ...(wink === undefined ? [] : [AutoMovieMotionHumanFaceAct.express<string>({
            target: WINKS[wink], intensity: 1, onset: name, hold: fired, offset: fired, end: next,
          })]),
        ];
      }),
    ]);
  }

  /** The parameters of {@link fingerGun}. */
  export interface IFingerGun extends Omit<ISign, "at"> {
    /** What is shot at. */
    readonly target: IAutoMovieMotionFrameTarget;

    /**
     * The distance from the shoulder to the wrist, a share of the arm's length: 1 is a
     * straight elbow.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    readonly stretch: number;

    /**
     * The number of shots.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly shots: number;

    /** The index alone, or the index and the middle finger together. */
    readonly barrels: "one" | "two";

    /**
     * Seconds the thumb falls.
     *
     * @exclusiveMinimum 0
     */
    readonly drop: number;

    /**
     * Seconds the hand kicks up and settles.
     *
     * @exclusiveMinimum 0
     */
    readonly recoil: number;

    /** Degrees the thumb falls, from its root to its tip. */
    readonly hammer: readonly [number, number, number];

    /** Degrees the wrist kicks up. */
    readonly kickDegrees: number;

    /** The eye that winks at each shot; none when absent. */
    readonly wink?: AutoMovieHumanSide;
  }

  function shown(
    name: string,
    props: ISign,
    hand: Shown,
  ): IAutoMovieMotionHumanPlay {
    return handGesture(
      name,
      props,
      props.sides.map(
        (side): Hand => ({
          side,
          ...hand,
          at: { ...hand.at, ...props.at },
        }),
      ),
    );
  }

  /** A cheeky shot. The numbers are authored choices. */
  export const FINGER_GUN = {
    stretch: 0.85,
    shots: 1,
    barrels: "one",
    drop: 0.08,
    recoil: 0.24,
    hammer: [5, 30, 20],
    kickDegrees: 13,
    hold: 0.5,
    body: {
      face: {
        name: "cheeky",
        bases: [],
        channels: {
          mouthSmileLeft: 0.3,
          mouthSmileRight: 0.65,
          mouthDimpleRight: 0.35,
          mouthClose: 0.3,
        },
      },
    },
  } as const satisfies Omit<IFingerGun, "sides" | "target">;

  const WINKS = {
    left: {
      name: "winkLeft",
      bases: [],
      channels: { eyeBlinkLeft: 1, cheekSquintLeft: 0.4 },
    },
    right: {
      name: "winkRight",
      bases: [],
      channels: { eyeBlinkRight: 1, cheekSquintRight: 0.4 },
    },
  } as const;

  const DOUBLE_BARREL: handDigits.Fingers = [
    { type: "pose", digit: "thumb", flexion: [0, 0, 0] },
    { type: "pose", digit: "index", flexion: [0, 0, 0] },
    { type: "pose", digit: "middle", flexion: [0, 0, 0] },
    { type: "pose", digit: "ring", flexion: FOLDED_FINGER },
    { type: "pose", digit: "little", flexion: FOLDED_FINGER },
  ];

  /**
   * Raise the horns and pump them to the beat.
   *
   * @param props The hands, the pumps and the times.
   * @returns The play. The pumps run from `stroke` to `strokeEnd`.
   */
  export function rockHorns(props: IPulsed): IAutoMovieMotionHumanPlay {
    return pulsed("rockHorns", props, {
      fingers: "horns",
      at: {
        out: 1.2,
        up: 0.95,
        ahead: 0.7,
        fingers: { x: 0, y: 1, z: -0.1 },
        palm: { x: 0, y: 0, z: 1 },
      },
      to: {
        out: 1.2,
        up: 0.7,
        ahead: 0.9,
        fingers: { x: 0, y: 1, z: 0.5 },
        palm: { x: 0, y: -0.4, z: 1 },
      },
    });
  }

  /**
   * Rock the thumb and the little finger beside the shoulder: hang loose.
   *
   * @param props The hands, the rocking and the times.
   * @returns The play. The hand rocks from `stroke` to `strokeEnd`.
   */
  export function shaka(props: IPulsed): IAutoMovieMotionHumanPlay {
    return pulsed("shaka", props, {
      fingers: "shaka",
      at: {
        out: 1.2,
        up: 0.5,
        ahead: 0.8,
        fingers: { x: 0, y: 1, z: 0.2 },
        palm: { x: -0.5, y: 0, z: -1 },
      },
      to: {
        out: 1.2,
        up: 0.5,
        ahead: 0.8,
        fingers: { x: 0, y: 1, z: 0.2 },
        palm: { x: -1, y: 0, z: 0.3 },
      },
    });
  }

  /**
   * Bare the claws: both hands hooked beside the face or the chest, scratching the
   * air.
   *
   * @param props Where the hands are, the scratches and the times.
   * @returns The play. The scratches run from `stroke` to `strokeEnd`.
   */
  export function clawPose(props: IClaw): IAutoMovieMotionHumanPlay {
    return pulsed("clawPose", { ...props, sides: SIDES }, CLAWS[props.place]);
  }

  /** The parameters of {@link clawPose}. */
  export interface IClaw extends Omit<IPulsed, "sides"> {
    /** Beside the cheeks or ahead of the chest. */
    readonly place: keyof typeof CLAWS;
  }

  const CLAWS = {
    cheek: {
      fingers: "claw",
      at: {
        from: { side: "cheek" },
        out: 0.6,
        up: 0,
        ahead: 0.45,
        fingers: { x: 0, y: 1, z: 0.2 },
        palm: { x: -0.1, y: 0, z: 1 },
      },
      to: {
        from: { side: "cheek" },
        out: 0.6,
        up: -0.15,
        ahead: 0.6,
        fingers: { x: 0, y: 1, z: 0.7 },
        palm: { x: -0.1, y: -0.6, z: 1 },
      },
    },
    chest: {
      fingers: "claw",
      at: {
        out: 0.95,
        up: 0.3,
        ahead: 0.85,
        fingers: { x: 0, y: 1, z: 0.3 },
        palm: { x: -0.1, y: 0, z: 1 },
      },
      to: {
        out: 0.95,
        up: 0.12,
        ahead: 1.05,
        fingers: { x: 0, y: 1, z: 0.8 },
        palm: { x: -0.1, y: -0.6, z: 1 },
      },
    },
  } as const satisfies Record<string, Pulsed>;

  /** A sign that moves while it stands. */
  export interface IPulsed extends ISign {
    /** The number and the seconds of its movements, there and back. */
    readonly repeat: IHandPhrase.IRepeat;

    /**
     * What differs from the far end of each movement, as `at` does for the near one.
     * Nothing when absent; state both to move the whole sign.
     */
    readonly to?: Partial<IHandPlace>;
  }

  function pulsed(
    name: string,
    props: IPulsed,
    hand: Pulsed,
  ): IAutoMovieMotionHumanPlay {
    return handGesture(
      name,
      props,
      props.sides.map(
        (side): Hand => ({
          side,
          ...hand,
          at: { ...hand.at, ...props.at },
          to: { ...hand.to, ...props.to },
        }),
      ),
      props.repeat,
    );
  }

  /** The playful signs that move. The numbers are authored choices. */
  export const PULSES = {
    /** With {@link rockHorns}. */
    rock: { repeat: { count: 3, cycle: 0.4 }, hold: 0.3, body: { face: GESTURE_FACES.grin } },

    /** With {@link shaka}. */
    hangLoose: { repeat: { count: 3, cycle: 0.45 }, hold: 0.2, body: { face: GESTURE_FACES.smile } },

    /** With {@link clawPose}. */
    playfulClaws: { repeat: { count: 1, cycle: 0.5 }, hold: 0.6, body: { face: GESTURE_FACES.grin, lean: 6 } },
  } as const satisfies Record<string, Omit<IPulsed, "sides">>;

  /**
   * Show a heart: with both hands ahead of the chest, with the thumb and the
   * index of one, or with both arms over the head.
   *
   * @param props The form and the times.
   * @returns The play. The heart stands from `stroke` to `strokeLeave`.
   */
  export function heartHands(props: IHeart): IAutoMovieMotionHumanPlay {
    if (props.form === "fingerHeart") return shown("heartHands", { ...props, sides: [props.side] }, {
      fingers: "fingerHeart",
      at: {
        from: { side: "cheek" }, out: 0.45, up: -0.2, ahead: 0.5,
        fingers: { x: -0.2, y: 1, z: 0.1 }, palm: { x: -0.1, y: 0, z: 1 },
      },
    });
    return handGesture(
      "heartHands",
      props,
      SIDES.map(
        (side): Hand => ({
          side,
          at: { ...HEARTS[props.form], ...props.at },
          fingers: heartDigits(side),
        }),
      ),
    );
  }

  /** The parameters of {@link heartHands}. */
  export type IHeart = Gesture & Pick<ISign, "at"> & (
    | {
        /** `twoHandHeart` ahead of the chest, `overheadHeart` with the arms as its sides. */
        readonly form: keyof typeof HEARTS;
      }
    | {
        /** The thumb crossed over the index of one hand. */
        readonly form: "fingerHeart";
        readonly side: AutoMovieHumanSide;
      }
  );

  /** Hearts held for a picture. The numbers are authored choices. */
  export const HEART_STYLES = {
    twoHandHeart: {
      form: "twoHandHeart",
      hold: 1.4,
      body: { face: GESTURE_FACES.smile },
    },
    fingerHeart: {
      form: "fingerHeart",
      hold: 1.4,
      body: { face: GESTURE_FACES.smile, angles: { head: [0, 6, 0] } },
    },
    overheadHeart: {
      form: "overheadHeart",
      hold: 1.4,
      body: { face: GESTURE_FACES.grin },
    },
  } as const satisfies Record<string, DistributedOmit<IHeart, "side">>;

  const HEARTS = {
    twoHandHeart: {
      out: 0.32,
      up: 0.1,
      ahead: 1.05,
      fingers: { x: -0.75, y: 1, z: 0 },
      palm: { x: -1, y: -0.75, z: 0 },
    },
    overheadHeart: {
      from: { region: "crown" },
      out: 0.4,
      up: 0.55,
      ahead: 0,
      fingers: { x: -1, y: -0.6, z: 0 },
      palm: { x: 0.6, y: -1, z: 0 },
    },
  } as const satisfies Record<string, IHandPlace>;

  /**
   * Cross the fingers, in hope or hidden behind the back.
   *
   * @param props The hands, where they are and the times.
   * @returns The play. The fingers stay crossed from `stroke` to `strokeLeave`.
   */
  export function crossFingers(
    props: ICrossFingers,
  ): IAutoMovieMotionHumanPlay {
    return props.staging === "hopeful"
      ? shown("crossFingers", props, { fingers: "crossed", at: HOPED })
      : handGesture(
          "crossFingers",
          props,
          props.sides.map(
            (side): Hand => ({
              side,
              fingers: "crossed",
              surface: "handBack",
              touch: true,
              at: { type: "site", site: props.site ?? "lowerBack" },
            }),
          ),
        );
  }

  /** The parameters of {@link crossFingers}. */
  export type ICrossFingers = Omit<ISign, "at"> & (
    | (Pick<ISign, "at"> & {
        /** Shown beside the shoulder. */
        readonly staging: "hopeful";
      })
    | {
        /** Hidden, the back of the hand against the body. */
        readonly staging: "behindBack";

        /** The skin the hand lies on; `lowerBack` when absent. */
        readonly site?: AutoMovieHumanoidRegion;
      }
  );

  /** The fingers arched over and the thumb straight below, their tips on those of the other hand. */
  function heartDigits(side: AutoMovieHumanSide): handDigits.Fingers {
    // One hand is formed and the other comes to it: two contacts cannot each wait for the other.
    if (side === "left") return [
      { type: "pose", digit: "thumb", flexion: [10, 0, 0] },
      { type: "pose", digit: "index", flexion: [35, 40, 20] },
      { type: "pose", digit: "middle", flexion: [38, 42, 20] },
      { type: "pose", digit: "ring", flexion: [40, 42, 20] },
      { type: "pose", digit: "little", flexion: [40, 42, 20] },
    ];
    const joined = (["thumbTip", "indexTip", "middleTip"] as const).map(
      (digit) => ({
        type: "contact" as const,
        digit,
        target: { type: "site" as const, site: sided(digit, other(side)) },
      }),
    );
    return [
      ...joined,
      { type: "pose", digit: "ring", flexion: [40, 42, 20] },
      { type: "pose", digit: "little", flexion: [40, 42, 20] },
    ];
  }

  const HOPED: IHandPlace = {
    out: 1,
    up: 0.5,
    ahead: 0.85,
    fingers: { x: 0, y: 1, z: 0.1 },
    palm: { x: -0.2, y: 0, z: 1 },
  };

  /** Crossed fingers by their meaning. The numbers are authored choices. */
  export const CROSS_FINGERS = {
    hopeful: {
      staging: "hopeful",
      hold: 1.5,
      body: { face: GESTURE_FACES.hopeful },
    },
    behindBack: {
      staging: "behindBack",
      hold: 1.5,
      body: { face: GESTURE_FACES.smile },
    },
  } as const satisfies Record<string, DistributedOmit<ICrossFingers, "sides">>;

  /**
   * Draw the hand across in front of the throat: cut.
   *
   * @param props The hand, its shape, the slashes and the times.
   * @returns The play. Each slash runs from `drawn1` to `cut1`, from `drawn2` to
   *   `cut2` and so on.
   */
  export function cutThroat(props: ICutThroat): IAutoMovieMotionHumanPlay {
    const { side, form, count, slash, back, from, to, approach, hold, retract, manner, body } = props;
    const { surface, fingers } = BLADES[form];
    const beats = Array.from({ length: count }, (
      _,
      i,
    ): readonly IHandPhrase.IBeat[] => {
      const way = i === 0 ? approach : back;
      return [
        {
          name: `drawn${i + 1}`, hands: [{ side, surface, fingers, at: { ...CUT_FROM, ...from } }],
          ...(way === undefined ? {} : { approach: way }),
        },
        {
          name: `cut${i + 1}`, hands: [{ side, surface, at: { ...CUT_TO, ...to } }], approach: slash,
          ...(i + 1 === count && hold !== undefined ? { hold } : {}),
        },
      ];
    }).flat();
    const last: string = `cut${count}`;
    return gesturePlay(
      "cutThroat",
      handPhrase({
        beats,
        ...(retract === undefined ? {} : { retract }),
        ...(manner === undefined ? {} : { manner }),
      }),
      "cut1",
      besides({
        ...body,
        reached: "drawn1",
        leave: hold === undefined ? last : `${last}Leave`,
      }),
    );
  }

  /** The parameters of {@link cutThroat}. */
  export interface ICutThroat extends Gesture {
    /** The hand. It cuts from the other side of the neck to its own. */
    readonly side: AutoMovieHumanSide;

    /** The index finger, or the edge of the flat hand. */
    readonly form: keyof typeof BLADES;

    /**
     * The number of slashes.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /**
     * Seconds of one slash.
     *
     * @exclusiveMinimum 0
     */
    readonly slash: number;

    /**
     * Seconds back across before the next slash.
     *
     * @exclusiveMinimum 0
     */
    readonly back: number;

    /** What differs from the place the tip is drawn from; nothing when absent. */
    readonly from?: Partial<IHandPlace>;

    /** What differs from the place the tip cuts to; nothing when absent. */
    readonly to?: Partial<IHandPlace>;
  }

  /** Cuts by their meaning. The numbers are authored choices. */
  export const CUTS = {
    threat: {
      form: "index",
      count: 1,
      slash: 0.3,
      back: 0.3,
      hold: 0.25,
      body: { face: GESTURE_FACES.stern },
    },
    offAir: {
      form: "flatHand",
      count: 3,
      slash: 0.27,
      back: 0.27,
      body: { face: GESTURE_FACES.determined },
    },
  } as const satisfies Record<string, Omit<ICutThroat, "side">>;

  const BLADES = {
    index: { surface: "indexTip", fingers: "count1" },
    flatHand: { surface: "middleTip", fingers: "saluteFlat" },
  } as const;

  /** The tip passes a few centimetres ahead of the throat. */
  const CUT_FROM: IHandPlace = {
    from: { region: "throat" },
    out: -0.35,
    up: 0,
    ahead: 0.16,
    fingers: { x: -1, y: 0, z: -0.15 },
    palm: { x: 0, y: -1, z: 0 },
  };
  const CUT_TO: IHandPlace = {
    from: { region: "throat" },
    out: 0.45,
    up: 0,
    ahead: 0.16,
    fingers: { x: -1, y: 0, z: -0.15 },
    palm: { x: 0, y: -1, z: 0 },
  };

  /**
   * Call a time out: the fingertips of one upright hand meet the level palm of the
   * other in a T.
   *
   * @param props The hand on top and the times.
   * @returns The play. The T stands from `stroke` to `strokeLeave`.
   */
  export function timeOut(props: ITimeOut): IAutoMovieMotionHumanPlay {
    const { topHand } = props;
    return handGesture("timeOut", props, [
      {
        side: topHand,
        fingers: "saluteFlat",
        at: {
          out: 0.05,
          up: 0.35,
          ahead: 1,
          fingers: { x: -1, y: 0, z: 0.2 },
          palm: { x: 0, y: -1, z: 0 },
          ...props.at,
        },
      },
      {
        side: other(topHand),
        surface: "middleTip",
        fingers: "saluteFlat",
        touch: true,
        at: { type: "site", site: sided("palm", topHand) },
      },
    ]);
  }

  /** The parameters of {@link timeOut}. */
  export interface ITimeOut extends Gesture {
    /** The hand that lies level on top. */
    readonly topHand: AutoMovieHumanSide;

    /** What differs from the top hand's own place; nothing when absent. The other hand follows its palm. */
    readonly at?: Partial<IHandPlace>;
  }

  /**
   * Rub the thumb over the fingertips: money.
   *
   * @param props The hand, the passes and the times.
   * @returns The play. The thumb is on the first finger at `rub1` and on the other
   *   at `rub2`, and so on.
   */
  export function moneyRub(props: IMoneyRub): IAutoMovieMotionHumanPlay {
    const { side, passes, pass, at, approach, hold, retract, manner, body } = props;
    const last: string = `rub${passes}`;
    return gesturePlay(
      "moneyRub",
      handPhrase({
        beats: Array.from({ length: passes }, (_, i): IHandPhrase.IBeat => {
          const way = i === 0 ? approach : pass;
          return {
            name: `rub${i + 1}`,
            hands: [
              {
                side,
                at: { ...OFFERED_PINCH, ...at },
                fingers: rubbed(side, i % 2 === 0 ? "indexPad" : "middlePad"),
              },
            ],
            ...(way === undefined ? {} : { approach: way }),
            ...(i + 1 === passes && hold !== undefined ? { hold } : {}),
          };
        }),
        ...(retract === undefined ? {} : { retract }),
        ...(manner === undefined ? {} : { manner }),
      }),
      "rub1",
      besides({
        ...body,
        reached: "rub1",
        leave: hold === undefined ? last : `${last}Leave`,
      }),
    );
  }

  /** The parameters of {@link moneyRub}. */
  export interface IMoneyRub extends Gesture {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /**
     * The places the thumb comes to; two make one rub there and back.
     *
     * @minimum 2
     * @multipleOf 1
     */
    readonly passes: number;

    /**
     * Seconds from one finger to the other.
     *
     * @exclusiveMinimum 0
     */
    readonly pass: number;

    /** What differs from the hand's own place; nothing when absent. */
    readonly at?: Partial<IHandPlace>;
  }

  /** Four quick rubs. The numbers are authored choices. */
  export const MONEY_RUB = {
    passes: 8,
    pass: 0.14,
    body: { face: GESTURE_FACES.sly },
  } as const satisfies Omit<IMoneyRub, "side">;

  const OFFERED_PINCH: IHandPlace = {
    out: 0.8,
    up: -0.05,
    ahead: 1,
    fingers: { x: -0.2, y: 0.6, z: 1 },
    palm: { x: -0.3, y: 1, z: 0 },
  };

  function rubbed(
    side: AutoMovieHumanSide,
    on: "indexPad" | "middlePad",
  ): handDigits.Fingers {
    return [
      {
        type: "contact",
        digit: "thumbPad",
        target: { type: "site", site: sided(on, side) },
      },
      { type: "pose", digit: "index", flexion: [45, 50, 30] },
      { type: "pose", digit: "middle", flexion: [47, 52, 30] },
      { type: "pose", digit: "ring", flexion: [70, 80, 50] },
      { type: "pose", digit: "little", flexion: [70, 80, 50] },
    ];
  }
}

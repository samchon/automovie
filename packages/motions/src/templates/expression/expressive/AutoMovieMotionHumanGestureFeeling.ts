import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanReachTiming,
} from "@automovie/interface";

import type { DistributedOmit } from "../../../internal/gesture/DistributedOmit";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import type { IHandPlace } from "../../../internal/gesture/IHandPlace";
import { besides } from "../../../internal/gesture/besides";
import { bodyGesture } from "../../../internal/gesture/bodyGesture";
import { faceFrame } from "../../../internal/gesture/faceFrame";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handGesture } from "../../../internal/gesture/handGesture";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

type Hand = IHandPhrase.IHand;
type Gesture = handGesture.IGesture;
type Shown = Pick<Hand, "at" | "fingers">;

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/**
 * Shrugs, postures of the spirit, prayers and hands to the face.
 *
 * Each plays over whatever stand, walk or seat the performer entered on, except
 * the fall to the knees. The attitude stands at `stroke`. Named manners are
 * exported values spread into the parameters.
 *
 * @example
 *   ```ts
 *   AutoMovieMotionHumanGestureFeeling.shrug({
 *     ...AutoMovieMotionHumanGestureFeeling.SHRUGS.full, tilt: { side: "right", degrees: 8 },
 *   });
 *   ```
 */
export namespace AutoMovieMotionHumanGestureFeeling {
  /**
   * Shrug: the shoulders rise, the head tips and the open hands turn up.
   *
   * `shouldersOnly` leaves the hands alone, so they may hold something meanwhile.
   *
   * @param props The form, the rise, the tilt and the times.
   * @returns The play. The shoulders are up from `stroke` to `strokeLeave`.
   */
  export function shrug(props: IShrug): IAutoMovieMotionHumanPlay {
    const { raiseDegrees, tilt } = props;
    const sides: readonly AutoMovieHumanSide[] = props.form === "oneHand" ? [props.side] : SIDES;
    const tilted: number = tilt === undefined ? 0 : tilt.side === "left" ? -tilt.degrees : tilt.degrees;
    const lifted = besides({
      reached: "stroke", leave: "strokeLeave",
      angles: {
        ...Object.fromEntries(sides.map((side) => [`${side}Shoulder`, [0, raiseDegrees, 0] as const])),
        ...(tilt === undefined ? {} : { head: [0, tilted, 0] }),
      },
    });
    if (props.form === "shouldersOnly") return gesturePlay("shrug", {
      clock: bodyGesture(props), operations: [],
    }, "stroke", [...besides({ ...props.body, reached: "stroke", leave: "strokeLeave" }), ...lifted]);
    const at: IHandPlace = OPENED[props.form];
    return handGesture("shrug", props, sides.map((side): Hand => ({ side, fingers: "eased", at })), undefined, lifted);
  }

  /** The parameters of {@link shrug}. */
  export type IShrug = {
    /** Degrees each shoulder rises. */
    readonly raiseDegrees: number;

    /** The side the head tips to and by how much; upright when absent. */
    readonly tilt?: { readonly side: AutoMovieHumanSide; readonly degrees: number };
  } & (
    | (Gesture & {
        readonly hold: number;

        /** Both forearms turned out at the ribs, or thrown wide. */
        readonly form: "full" | "exasperated";
      })
    | (Gesture & {
        readonly hold: number;

        /** One shoulder and one hand. */
        readonly form: "oneHand";
        readonly side: AutoMovieHumanSide;
      })
    | (bodyGesture.ITiming & Pick<Gesture, "body"> & {
        readonly retract: number;

        /** The hands stay as they are. */
        readonly form: "shouldersOnly";
      })
  );

  /** Shrugs. The numbers are authored choices. */
  export const SHRUGS = {
    full: { form: "full", raiseDegrees: 15, hold: 0.45, body: { face: GESTURE_FACES.doubtful } },
    shouldersOnly: {
      form: "shouldersOnly", raiseDegrees: 13, approach: 0.3, hold: 0.45, retract: 0.4,
      body: { face: GESTURE_FACES.doubtful },
    },
    oneHand: { form: "oneHand", raiseDegrees: 12, hold: 0.45, body: { face: GESTURE_FACES.doubtful } },
    exasperated: {
      form: "exasperated", raiseDegrees: 18, approach: 0.25, hold: 0.6, body: { face: GESTURE_FACES.exasperated },
    },
  } as const satisfies Record<string, DistributedOmit<IShrug, "side" | "tilt">>;

  const OPENED = {
    full: { out: 1.6, up: -0.1, ahead: 0.65, fingers: { x: 0.7, y: 0.1, z: 0.7 }, palm: { x: 0.1, y: 1, z: 0 } },
    oneHand: { out: 1.6, up: -0.1, ahead: 0.65, fingers: { x: 0.7, y: 0.1, z: 0.7 }, palm: { x: 0.1, y: 1, z: 0 } },
    exasperated: { out: 2.1, up: 0.05, ahead: 0.6, fingers: { x: 1, y: 0.2, z: 0.5 }, palm: { x: 0, y: 1, z: 0.3 } },
  } as const satisfies Record<string, IHandPlace>;

  /**
   * Hold out the open palms: what do you say, or here it is.
   *
   * @param props The hands and the times.
   * @returns The play. The palms are out from `stroke` to `strokeLeave`.
   */
  export function palmsUp(props: IPalmsUp): IAutoMovieMotionHumanPlay {
    return handGesture("palmsUp", props, props.sides.map((side): Hand => ({
      side, fingers: "eased",
      at: { out: 1, up: -0.05, ahead: 1.15, fingers: { x: 0.2, y: 0.15, z: 1 }, palm: { x: -0.1, y: 1, z: 0 } },
    })));
  }

  /** The parameters of {@link palmsUp}. */
  export interface IPalmsUp extends Gesture {
    /**
     * The hands.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly sides: readonly AutoMovieHumanSide[];
  }

  /**
   * Sink into oneself: the back rounds, the shoulders fall forward and the head
   * bows.
   *
   * @param props How far everything goes and the times. Without `retract` the
   *   slump stays to the action's end, for a next action to go on from.
   * @returns The play. The slump is deepest from `stroke`.
   */
  export function slump(props: ISlump): IAutoMovieMotionHumanPlay {
    return gesturePlay("slump", { clock: bodyGesture(props), operations: [] }, "stroke", besides({
      ...props.body, reached: "stroke", leave: left(props), angles: { ...sunk(props), head: [props.nodDegrees, 0, 0] },
    }));
  }

  /** The parameters of {@link slump}. */
  export interface ISlump extends bodyGesture.ITiming {
    /** Degrees the upper back rounds. */
    readonly roundDegrees: number;

    /** Degrees the shoulders roll forward. */
    readonly rollDegrees: number;

    /** Degrees the shoulders drop. */
    readonly dropDegrees: number;

    /** Degrees the head bows. */
    readonly nodDegrees: number;

    /** The face and the gaze; still when absent. */
    readonly body?: Pick<besides.IBody, "face" | "gaze">;
  }

  /** A breath let out with one's hopes. The numbers are authored choices. */
  export const SLUMP = {
    roundDegrees: 18, rollDegrees: 10, dropDegrees: 6, nodDegrees: 14, approach: 0.7, hold: 1.2, retract: 0.8,
    body: { face: GESTURE_FACES.defeated },
  } as const satisfies ISlump;

  /**
   * Give up by stages: the shoulders go first, then the back, then the head hangs.
   *
   * @param props How far everything goes and the times. Without `retract` the
   *   slump stays to the action's end.
   * @returns The play. The shoulders are down at `sagged` and the head at
   *   `stroke`.
   */
  export function defeatedSlump(props: IDefeatedSlump): IAutoMovieMotionHumanPlay {
    const { give, approach, hold, retract, manner, nodDegrees, body } = props;
    const leave: string = left(props);
    const { leftShoulder, rightShoulder, ...back } = sunk(props);
    const falling = (
      angles: IAutoMovieMotionHumanPose.Angles, start: string, reached: string,
    ): IAutoMovieMotionHumanOperand<string> => AutoMovieMotionHumanPose.add<string>({
      angles, start, end: "end", rise: { start, end: reached },
      ...(leave === "end" ? {} : { fall: { start: leave, end: "end" } }),
    });
    return gesturePlay("defeatedSlump", {
      clock: {
        phases: [
          { name: "prepare", length: give },
          { name: "sagged", length: approach },
          { name: "stroke", length: hold, still: true },
          ...(retract === undefined ? [] : [{ name: "strokeLeave", length: retract }]),
        ],
        ...(manner === undefined ? {} : { manner }),
      },
      operations: [
        falling({ leftShoulder, rightShoulder }, "start", "sagged"),
        falling(back, "start", "stroke"),
        falling({ head: [nodDegrees, 0, 0] }, "sagged", "stroke"),
      ],
    }, "stroke", besides({ ...body, reached: "stroke", leave }));
  }

  /** The parameters of {@link defeatedSlump}. */
  export interface IDefeatedSlump extends ISlump {
    /**
     * Seconds the shoulders give way, before the head begins to fall.
     *
     * @exclusiveMinimum 0
     */
    readonly give: number;
  }

  /** A collapse that stays. The numbers are authored choices. */
  export const DEFEATED_SLUMP = {
    roundDegrees: 28, rollDegrees: 14, dropDegrees: 8, nodDegrees: 24, give: 0.8, approach: 0.9, hold: 2,
    body: { face: GESTURE_FACES.defeated },
  } as const satisfies IDefeatedSlump;

  /** The back and the shoulders of a slump. The arms hang on, straight down from the bent back. */
  function sunk({ roundDegrees, rollDegrees, dropDegrees }: ISlump) {
    return {
      chest: [roundDegrees, 0, 0],
      leftShoulder: [rollDegrees, -dropDegrees, 0], rightShoulder: [rollDegrees, -dropDegrees, 0],
      leftUpperArm: [roundDegrees, 0, 0], rightUpperArm: [roundDegrees, 0, 0],
    } as const satisfies IAutoMovieMotionHumanPose.Angles;
  }

  function left({ retract }: bodyGesture.ITiming): string {
    return retract === undefined ? "end" : "strokeLeave";
  }

  /**
   * Square up: the chest opens with a breath, the shoulders draw back and the chin
   * is level.
   *
   * @param props How far everything goes, the fists and the times. Without
   *   `retract` the bearing stays to the action's end.
   * @returns The play. The bearing stands from `stroke`.
   */
  export function squareShoulders(props: ISquare): IAutoMovieMotionHumanPlay {
    const { openDegrees, drawDegrees, liftDegrees, chinDegrees, fists, body } = props;
    const leave: string = left(props);
    const shoulder = [-drawDegrees, liftDegrees, 0] as const;
    return gesturePlay("squareShoulders", {
      clock: bodyGesture(props),
      operations: fists ? SIDES.map((side) => AutoMovieMotionHumanHand.shape<string>({
        side, shape: "fist", start: "stroke", ...(leave === "end" ? {} : { end: leave }),
      })) : [],
    }, "stroke", besides({
      ...body, reached: "stroke", leave,
      angles: {
        chest: [-openDegrees, 0, 0], head: [-chinDegrees, 0, 0], leftShoulder: shoulder, rightShoulder: shoulder,
      },
    }));
  }

  /** The parameters of {@link squareShoulders}. */
  export interface ISquare extends bodyGesture.ITiming {
    /** Degrees the chest opens backward. */
    readonly openDegrees: number;

    /** Degrees the shoulders draw back. */
    readonly drawDegrees: number;

    /** Degrees the shoulders rise. */
    readonly liftDegrees: number;

    /** Degrees the chin comes up. */
    readonly chinDegrees: number;

    /** Whether the free hands close at the sides. */
    readonly fists: boolean;

    /** The face and the gaze; still when absent. */
    readonly body?: Pick<besides.IBody, "face" | "gaze">;
  }

  /** A resolute bearing. The numbers are authored choices. */
  export const SQUARE_SHOULDERS = {
    openDegrees: 8, drawDegrees: 8, liftDegrees: 3, chinDegrees: 4, fists: true,
    approach: 0.45, hold: 1.2, retract: 0.6, body: { face: GESTURE_FACES.determined },
  } as const satisfies ISquare;

  /**
   * Fall to both knees, one after the other, with the head bowed over them.
   *
   * @param props The first knee, what the hands do, how far the body bends and
   *   the times.
   * @returns The play. The knees touch at `kneeContact` and `secondKnee`, and the
   *   body is down at `settled`.
   */
  export function dropToKnees(props: IDropToKnees): IAutoMovieMotionHumanPlay {
    const { knee, hands, bendDegrees, nodDegrees, seconds, face, manner } = props;
    const { clock, operation } = AutoMovieMotionHumanBase.prepareKneelTransition({
      kind: "both", rise: false, knee, hands: hands === "limp" ? "free" : hands.thighs, hold: seconds.hold,
      step: seconds.step, lower: seconds.lower, settle: seconds.settle, posture: { trunk: { pitch: bendDegrees } },
    });
    return supportedPlay({
      name: "dropToKnees",
      ...(manner === undefined ? {} : { manner }),
      phases: clock.phases,
      base: operation,
      work: [
        AutoMovieMotionHumanPose.add<string>({
          angles: { head: [nodDegrees, 0, 0] }, start: "kneeContact", end: "end",
          rise: { start: "kneeContact", end: "settled" },
        }),
        ...besides({ ...(face === undefined ? {} : { face }), reached: "kneeContact", leave: "end" }),
      ],
      decisive: "secondKnee",
    });
  }

  /** The parameters of {@link dropToKnees}. */
  export interface IDropToKnees extends Pick<Gesture, "manner"> {
    /** The knee that touches first. */
    readonly knee: AutoMovieHumanSide;

    /** The hands hang limp, or brace on the thighs at a share of the way from hip to knee. */
    readonly hands: "limp" | { readonly thighs: number };

    /** Degrees the trunk bends over the knees. */
    readonly bendDegrees: number;

    /** Degrees the head bows. */
    readonly nodDegrees: number;

    /** Seconds of the step back, down to each knee, of the last give and on the knees. */
    readonly seconds: Readonly<Record<"step" | "lower" | "settle" | "hold", number>>;

    /** The face at its fullest; still when absent. */
    readonly face?: besides.IBody["face"];
  }

  /** A fall in defeat. The numbers are authored choices. */
  export const DROP_TO_KNEES = {
    hands: "limp", bendDegrees: 18, nodDegrees: 25,
    seconds: { step: 0.3, lower: 0.35, settle: 0.4, hold: 1.2 }, face: GESTURE_FACES.defeated,
  } as const satisfies Omit<IDropToKnees, "knee">;

  /**
   * Join the hands in greeting, thanks or prayer, bowing to them.
   *
   * @param props The form, the bow and the times.
   * @returns The play. The hands are joined from `stroke` to `strokeLeave`.
   */
  export function prayer(props: IPrayer): IAutoMovieMotionHumanPlay {
    return handGesture("prayer", props, joined(JOINED[props.form]));
  }

  /** The parameters of {@link prayer}. */
  export interface IPrayer extends Gesture {
    /**
     * `sternum` and `clasped` before the chest, `nose` with the thumbs at the tip of
     * the nose, `forehead` with them between the brows.
     */
    readonly form: keyof typeof JOINED;
  }

  /** Greetings and prayers. The numbers are authored choices. */
  export const PRAYERS = {
    namaste: { form: "sternum", hold: 1.4, body: { lean: 8, angles: { head: [6, 0, 0] }, face: GESTURE_FACES.smile } },
    gassho: { form: "sternum", hold: 1.4, body: { lean: 14, angles: { head: [4, 0, 0] } } },

    /** To an equal, an elder and a monk. */
    thaiWaiPeer: {
      form: "sternum", hold: 1.4, body: { lean: 3, angles: { head: [8, 0, 0] }, face: GESTURE_FACES.smile },
    },
    thaiWaiElder: { form: "nose", hold: 1.4, body: { lean: 10, angles: { head: [14, 0, 0] } } },
    thaiWaiReverent: { form: "forehead", hold: 1.4, body: { lean: 20, angles: { head: [20, 0, 0] } } },

    /** Still, with closed eyes. */
    claspedPrayer: { form: "clasped", hold: 1.4, body: { angles: { head: [18, 0, 0] }, face: GESTURE_FACES.serene } },
  } as const satisfies Record<string, IPrayer>;

  const UPRIGHT = { fingers: { x: 0, y: 1, z: 0.25 }, palm: { x: -1, y: 0, z: 0 } } as const;
  const JOINED = {
    sternum: { fingers: "saluteFlat", at: { ...UPRIGHT, from: { region: "sternum" }, out: 0, up: 0.1, ahead: 0.35 } },
    nose: { fingers: "saluteFlat", at: { ...UPRIGHT, from: { region: "nose" }, out: 0, up: -0.15, ahead: 0.25 } },
    forehead: {
      fingers: "saluteFlat", at: { ...UPRIGHT, from: { region: "noseBridge" }, out: 0, up: -0.05, ahead: 0.25 },
    },
    clasped: { fingers: "clasped", at: { ...UPRIGHT, from: { region: "sternum" }, out: 0, up: 0.2, ahead: 0.5 } },
  } as const satisfies Record<string, Shown>;

  /** One hand in its place and the other laid palm to palm on it. */
  function joined({ fingers, at }: Shown, to?: IHandPlace): readonly Hand[] {
    return [
      { side: "left", at, ...(fingers === undefined ? {} : { fingers }), ...(to === undefined ? {} : { to }) },
      {
        side: "right", touch: true, at: { type: "site", site: "palmLeft" },
        ...(fingers === undefined ? {} : { fingers }),
      },
    ];
  }

  /**
   * Beg with clasped hands that shake before the chin.
   *
   * @param props The shakes, the sway and the times.
   * @returns The play. The hands shake from `stroke` to `strokeEnd`.
   */
  export function pleadBeg(props: IPleadBeg): IAutoMovieMotionHumanPlay {
    const { repeat, swayDegrees } = props;
    return handGesture("pleadBeg", props, joined(
      { fingers: "clasped", at: { ...UPRIGHT, from: { region: "sternum" }, out: 0, up: 0.45, ahead: 0.8 } },
      { ...UPRIGHT, from: { region: "sternum" }, out: 0, up: 0.25, ahead: 0.85 },
    ), repeat, [AutoMovieMotionHumanPose.add<string>({
      angles: { spine: [swayDegrees, 0, 0] }, start: "stroke", end: "strokeEnd", repeat: { count: repeat.count },
    })]);
  }

  /** The parameters of {@link pleadBeg}. */
  export interface IPleadBeg extends Gesture {
    /** The number and the seconds of the shakes, down and up. */
    readonly repeat: IHandPhrase.IRepeat;

    /** Degrees the trunk sways forward with each shake. */
    readonly swayDegrees: number;
  }

  /** An imploring plea. The numbers are authored choices. */
  export const PLEAD_BEG = {
    repeat: { count: 3, cycle: 0.45 }, swayDegrees: 3, hold: 0.4,
    body: { lean: 6, angles: { head: [-6, 0, 0] }, face: GESTURE_FACES.imploring },
  } as const satisfies IPleadBeg;

  /**
   * Clap a palm to the forehead, and drag it down the face if asked.
   *
   * @param props The hand, the slide and the times.
   * @returns The play. The palm lands at `stroke`; with a slide it passes the
   *   bridge of the nose at `bridge` and is at the mouth at `wiped`.
   */
  export function facepalm(props: IFacepalm): IAutoMovieMotionHumanPlay {
    const { side, slide, approach, hold, retract, manner, body } = props;
    const covering = (region: "forehead" | "noseBridge" | "mouth"): Hand => ({
      side, touch: true, at: { type: "site", site: region },
    });
    if (slide === undefined)
      return handGesture("facepalm", props, [{ ...covering("forehead"), fingers: "eased" }]);
    return gesturePlay("facepalm", handPhrase({
      beats: [
        {
          name: "stroke", hands: [{ ...covering("forehead"), fingers: "eased" }], hold,
          ...(approach === undefined ? {} : { approach }),
        },
        { name: "bridge", hands: [covering("noseBridge")], approach: slide },
        { name: "wiped", hands: [covering("mouth")], approach: slide },
      ],
      ...(retract === undefined ? {} : { retract }),
      ...(manner === undefined ? {} : { manner }),
    }), "stroke", besides({ ...body, reached: "stroke", leave: "wiped" }));
  }

  /** The parameters of {@link facepalm}. */
  export interface IFacepalm extends Gesture {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** Seconds the palm stays on the forehead. */
    readonly hold: number;

    /** Seconds or steady pace to the nose and as much on to the mouth; the palm lifts off the forehead when absent. */
    readonly slide?: IAutoMovieMotionHumanReachTiming;
  }

  /** Disbelief at oneself or another. The numbers are authored choices. */
  export const FACEPALMS = {
    singleSlap: {
      approach: 0.3, hold: 1.2, retract: 0.6, body: { angles: { head: [12, 0, 0] }, face: GESTURE_FACES.exasperated },
    },
    slideDown: {
      approach: 0.3, hold: 0.7, slide: 0.45, retract: 0.6,
      body: { angles: { head: [12, 0, 0] }, face: GESTURE_FACES.exasperated },
    },
  } as const satisfies Record<string, Omit<IFacepalm, "side">>;

  /**
   * Pinch the bridge of the nose between the thumb and the index finger.
   *
   * @param props The hand, the width of the bridge and the times.
   * @returns The play. The pinch stands from `stroke` to `strokeLeave`.
   */
  export function pinchBridge(props: IPinchBridge): IAutoMovieMotionHumanPlay {
    const { side, width } = props;
    const out: number = side === "left" ? 1 : -1;
    /** A flank of the bridge, on the acting hand's side or the far one. */
    const flank = (toward: number): IAutoMovieMotionFrameTarget => faceFrame(
      "noseBridge", { x: toward, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, (toward * width) / 2,
    );
    return handGesture("pinchBridge", props, [{
      side,
      at: {
        from: { region: "noseBridge" }, out: 0.15, up: -0.25, ahead: 0.3,
        fingers: { x: -0.4, y: 1, z: -0.4 }, palm: { x: -0.3, y: 0, z: -1 },
      },
      fingers: [
        { type: "contact", digit: "thumbPad", target: flank(out) },
        { type: "contact", digit: "indexPad", target: flank(-out) },
        { type: "pose", digit: "middle", flexion: [55, 70, 40] },
        { type: "pose", digit: "ring", flexion: [65, 80, 45] },
        { type: "pose", digit: "little", flexion: [70, 80, 45] },
      ],
    }]);
  }

  /** The parameters of {@link pinchBridge}. */
  export interface IPinchBridge extends Gesture {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /**
     * Metres between the two pads across the bridge.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;
  }

  /** A headache or a trial of patience. The numbers are authored choices. */
  export const PINCH_BRIDGE = {
    width: 0.018, hold: 1.2, body: { angles: { head: [8, 0, 0] }, face: GESTURE_FACES.aching },
  } as const satisfies Omit<IPinchBridge, "side">;

  /**
   * Bury the face in both hands, standing or with the elbows propped.
   *
   * @param props The place on the face or the props of the elbows, and the times.
   * @returns The play. The face rests in the hands from `stroke` to
   *   `strokeLeave`.
   */
  export function headInHands(props: IHeadInHands): IAutoMovieMotionHumanPlay {
    if (props.form === "standing") return handGesture("headInHands", props, SIDES.map((side): Hand => ({
      side, fingers: "eased", touch: true, at: { type: "site", site: sided(props.cover, side) },
    })));
    const { elbows, foldDegrees, turnDegrees, body } = props;
    return gesturePlay("headInHands", {
      clock: bodyGesture(props),
      operations: [
        ...SIDES.map((side) => AutoMovieMotionHumanReach.arm<string>({
          side, back: "end",
          stages: [{
            type: "goal", start: "stroke", end: "strokeLeave", touch: true,
            goal: { effector: { type: "elbow", side }, target: elbows[side], align: "contact" },
          }],
        })),
        // The forearms fold up from the propped elbows, and the forehead comes down to the palms.
        ...besides({
          reached: "stroke", leave: "strokeLeave",
          angles: {
            leftLowerArm: [foldDegrees, 0, -turnDegrees], rightLowerArm: [foldDegrees, 0, -turnDegrees],
          },
        }),
        AutoMovieMotionHumanTrunk.head<string>({
          start: "start", time: "stroke", holdEnd: "strokeLeave", end: "end", lean: true,
          goal: {
            effector: { type: "head", point: "forehead" }, align: "contact", track: "live",
            target: { type: "between", a: { type: "site", site: "palmLeft" }, b: { type: "site", site: "palmRight" } },
          },
        }),
      ],
    }, "stroke", besides({ ...body, reached: "stroke", leave: "strokeLeave" }));
  }

  /** The parameters of {@link headInHands}. */
  export type IHeadInHands =
    | (Gesture & {
        /** The hands alone bear the head. */
        readonly form: "standing";

        /** The palms on the temples or over the cheeks. */
        readonly cover: "temple" | "cheek";
      })
    | (bodyGesture.ITiming & Pick<Gesture, "body"> & {
        /** The elbows rest on something, seated. */
        readonly form: "propped";
        readonly retract: number;

        /** Where each elbow rests, +Y up out of it: the top of a desk, or the performer's own knee. */
        readonly elbows: Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionFrameTarget>>;

        /** Degrees the forearms fold further than they were. */
        readonly foldDegrees: number;

        /** Degrees the forearms turn the palms to the face. */
        readonly turnDegrees: number;
      });

  /** Despair. The numbers are authored choices. */
  export const HEADS_IN_HANDS = {
    standing: {
      form: "standing", cover: "temple", hold: 1.2,
      body: {
        lean: 6, face: GESTURE_FACES.aching,
        angles: { chest: [12, 0, 0], head: [18, 0, 0], leftShoulder: [10, 0, 0], rightShoulder: [10, 0, 0] },
      },
    },
    elbowsOnKnees: {
      form: "propped", foldDegrees: 60, turnDegrees: 30, approach: 0.9, hold: 1.2, retract: 0.9,
      elbows: { left: { type: "site", site: "kneeLeft" }, right: { type: "site", site: "kneeRight" } },
      body: { face: GESTURE_FACES.aching },
    },

    /** The author names where on the desk. */
    elbowsOnDesk: {
      form: "propped", foldDegrees: 60, turnDegrees: 30, approach: 0.8, hold: 1.2, retract: 0.8,
      body: { face: GESTURE_FACES.aching },
    },
  } as const satisfies Record<string, DistributedOmit<IHeadInHands, "elbows"> | IHeadInHands>;
}

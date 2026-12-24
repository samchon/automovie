import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesEffectorTravel,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanRitual,
  IAutoMovieMotionHumanTemplateParams,
  IAutoMovieMotionPerformance,
  IAutoMoviePropRef,
} from "@automovie/interface";

import { rangeShare } from "../../../internal/exercise/shapes/rangeShare";
import { BOW_HANDS } from "../../../internal/gesture/BOW_HANDS";
import { GESTURE_FACES } from "../../../internal/gesture/GESTURE_FACES";
import type { IHandPhrase } from "../../../internal/gesture/IHandPhrase";
import { besides } from "../../../internal/gesture/besides";
import { gesturePlay } from "../../../internal/gesture/gesturePlay";
import { handPhrase } from "../../../internal/gesture/handPhrase";
import { joinedHands } from "../../../internal/gesture/joinedHands";
import { shakenOut } from "../../../internal/habit/shakenOut";
import { longStance } from "../../../internal/play/longStance";
import { reachLength } from "../../../internal/play/reachLength";
import { supportedPlay } from "../../../internal/play/supportedPlay";
import { sided } from "../../../internal/social-act/sided";
import { handledBeat } from "../../../internal/work/handledBeat";
import { workPlay } from "../../../internal/work/workPlay";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPose } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSecondary } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanSecondary";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

/** Devotional actions, held poses and rites with named body contacts. */
export namespace AutoMovieMotionHumanRitual {
  /** Touch the forehead and sternum, then both shoulders in the rite's order. */
  export function signOfCross(
    { hand, rite, approach, touch, recover }: Required<IAutoMovieMotionHumanRitual.ISignOfCross> & {
      /** Seconds or steady pace to reach the forehead. Omit for compiler aimed timing. */
      approach?: IAutoMovieMotionHumanReachTiming;
      /** Seconds or steady pace between successive body touches. Omit for compiler aimed timing. */
      touch?: IAutoMovieMotionHumanReachTiming;
      /** Seconds or steady pace to return the hand after the final touch. Omit for the performer's `style.transport`. */
      recover?: IAutoMovieMotionHumanReachTiming;
    },
  ): IAutoMovieMotionHumanPlay {
    const regions: readonly Region[] = rite === "latin"
      ? ["forehead", "sternum", "shoulderLeft", "shoulderRight"]
      : ["forehead", "sternum", "shoulderRight", "shoulderLeft"];
    const effector: IAutoMovieMotionHumanEffectorHand = {
      type: "hand",
      side: hand,
      surface: "middlePad",
    };
    function site(region: Region): IAutoMovieMotionFrameTargetSite {
      return { type: "site", site: region };
    }
    function travel(region: Region): IAutoMovieMotionHumanPhasesEffectorTravel {
      return {
        type: "effector",
        side: hand,
        limb: hand === "left" ? "leftArm" : "rightArm",
        effector,
        target: site(region),
      };
    }
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      {
        name: "approach",
        event: false,
        length: reachLength(approach, {
          type: "aimed",
          reach: travel("forehead"),
          target: 0,
        }),
      },
    ];
    for (const [index, name] of regions.entries()) {
      const next = regions[index + 1];
      phases.push({
        name,
        length: next === undefined
          ? reachLength(recover, { type: "transport", reach: travel(name) })
          : reachLength(touch, {
              type: "aimed",
              target: 0,
              reach: { type: "frames", from: site(name), to: site(next) },
            }),
      });
    }
    return {
      name: "signOfCross",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered({ require: { free: [hand] } }),
        parts: [{ type: "inputs", name: "sign", over: ["base"] }],
        policy: {},
      },
      binding: {
        timing: { phases },
        groups: {
          sign: [
            AutoMovieMotionHumanHand.shape({
              side: hand,
              shape: "flat",
              start: "start",
              end: "end",
            }),
            AutoMovieMotionHumanReach.arm<string>({
              side: hand,
              back: "end",
              stages: regions.map((start) => ({
                type: "goal",
                start,
                touch: true,
                goal: { effector, target: site(start), align: "contact" },
              })),
            }),
          ],
        },
      },
    };
  }

  /** Touch the right knee to the floor and rise without dwelling. */
  export function genuflect(
    p: Omit<Parameters<typeof AutoMovieMotionHumanBase.prepareKneelTransition>[0], "kind" | "knee" | "hold" | "rise">,
  ): IAutoMovieMotionHumanPlay {
    const { clock, operation } = AutoMovieMotionHumanBase.prepareKneelTransition(
      {
        ...p,
        kind: "one",
        knee: "right",
        hold: 0,
        rise: true,
      },
    );
    return {
      name: "genuflect",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "support", name: "kneel" },
        parts: [],
        policy: { decisive: "kneeContact" },
      },
      binding: {
        timing: { ...clock, names: { end: "stood" } },
        operands: { kneel: operation },
      },
    };
  }

  /**
   * Hold a pose of meditation or yoga between the way into it and the way out.
   *
   * The pose stands from `posed` to `posedLeave`. `meditate` and `seatedTwist` are played
   * over a seat already taken, on the floor, on a cushion or on a chair, and
   * `childsPose` over a kneel. The warriors and the tree start and end standing.
   *
   * The breath is a layer of the performer, such as {@link SLOW_BREATH}.
   *
   * @param props The pose, how long it is held and the times.
   * @returns The play. A foot has stepped at `stepped` and is back at `closed`; a raised
   *   foot leaves at `lifted` and lands at `landed`; the palms of a child's pose lie from
   *   `palms` to `palmsLeave`.
   */
  export function meditateAndYogaPoses(
    props: IPose,
  ): IAutoMovieMotionHumanPlay {
    switch (props.kind) {
      case "meditate":
        return meditated(props);
      case "warriorOne":
      case "warriorTwo":
        return warrior(props);
      case "treePose":
        return tree(props);
      case "childsPose":
        return folded("meditateAndYogaPoses", props);
      case "seatedTwist":
        return twisted(props);
    }
  }

  /** The parameters of {@link meditateAndYogaPoses}. */
  export type IPose = IMeditate | IWarrior | ITree | IChildsPose | ISeatedTwist;

  /** What every held pose states. */
  export interface IHeldPose extends IAutoMovieMotionHumanTemplateParams {
    /**
     * Seconds the pose stands.
     *
     * @exclusiveMinimum 0
     */
    readonly holdSeconds: number;

    /** The head, the trunk, the face and the gaze in the pose; still when absent. */
    readonly body?: besides.IBody;
  }

  /** Sitting in stillness with the hands on the knees or in the lap. */
  export interface IMeditate extends IHeldPose {
    readonly kind: "meditate";

    /**
     * One of {@link MUDRAS} by name, or the place and the fingers of each hand of one's own:
     * `jnana` rings the thumb and the index on each knee, `openKnees` opens the palms there,
     * `lap` lays one hand in the other.
     */
    readonly hands: keyof typeof MUDRAS | readonly IHandPhrase.IHand[];

    /** Seconds of the hands into the pose and out of it. Each is longer than 0. */
    readonly pace: Readonly<Record<"settle" | "release", number>>;
  }

  /** A long stance over one bent knee, the arms overhead or level. */
  export interface IWarrior extends IHeldPose, longStance.IStance {
    /** `warriorOne` faces ahead with the arms up; `warriorTwo` opens to the side with the arms out over both feet. */
    readonly kind: "warriorOne" | "warriorTwo";

    /** The foot that steps ahead, over which the knee bends. */
    readonly side: AutoMovieHumanSide;

    /** Thigh lengths the foot steps ahead. */
    readonly strideThighs: number;

    /** Degrees the front knee bends. */
    readonly kneeDegrees: number;

    /** Degrees the toes of the back foot turn out. */
    readonly turnOutDegrees: number;
  }

  /** Standing on one leg with the other sole on the inside of it. */
  export interface ITree extends IHeldPose {
    readonly kind: "treePose";

    /** The leg that bends. */
    readonly side: AutoMovieHumanSide;

    /** Where the sole lies on the standing leg: hand lengths above the knee on the thigh, or above the ankle on the shank. */
    readonly brace: { readonly on: "thigh" | "shank"; readonly handsUp: number };

    /**
     * How far the hip of the raised leg opens to the side and turns out, most of its own
     * range when absent. How far it and the knee bend follows from where the sole lies.
     */
    readonly open?: Readonly<Record<"abduction" | "twist", IAutoMovieMotionHumanPose.Angle>>;

    /** The palms joined before the chest or over the head. */
    readonly hands: "sternum" | "overhead";

    /** Seconds onto the standing leg, of the foot up or down, and back onto both. Each is longer than 0. */
    readonly pace: Readonly<Record<"shift" | "raise" | "lower" | "settle", number>>;
  }

  /** A kneel folded down until the forehead and the palms are on the floor. */
  export interface IFold {
    /** The shape sought with the forehead down, such as {@link CHILDS_POSE}. */
    readonly folded: IAutoMovieMotionHumanPose.IBodyShape;

    /** The mat, for its palm and forehead places. The fold lands where its shape brings it when absent. */
    readonly mat?: IAutoMoviePropRef<"palmZone" | "foreheadZone">;

    /** Seconds until the palms are down, from there to the forehead, and both ways back. Each is longer than 0. */
    readonly pace: Readonly<Record<"palms" | "fold" | "unfold" | "rise", number>>;
  }

  export interface IChildsPose extends IHeldPose, IFold {
    readonly kind: "childsPose";
  }

  /** A turn of the upright trunk over the seat, held with both hands. */
  export interface ISeatedTwist extends IHeldPose {
    readonly kind: "seatedTwist";

    /** The side turned to. */
    readonly side: AutoMovieHumanSide;

    /** Degrees the trunk turns. */
    readonly turnDegrees: number;

    /** Where the hand of that side is set down: hip half-widths out from the seat and forearm lengths behind it. */
    readonly behind: { readonly out: number; readonly back: number };

    /** Seconds into the turn and out of it. Each is longer than 0. */
    readonly pace: Readonly<Record<"turn" | "release", number>>;
  }

  /**
   * Bow, pray on the knees, prostrate or serve a flame.
   *
   * `formalBow` is played over a stand, `kneelingPrayer` and `prostration` over a kneel on
   * both knees. The rite stands from `posed` to `posedLeave`. The flame touches at `caught`
   * and a match is out at `out`; the stick stands in the ash at `incensePlaced`, after
   * which a `formalBow` can follow.
   *
   * Flame, smoke and the giving of ash are not shown.
   *
   * @param props The rite and its times.
   * @returns The play.
   */
  export function formalBowAndPrayer(props: IRite): IAutoMovieMotionHumanPlay {
    switch (props.kind) {
      case "formalBow":
        return bowed(props);
      case "kneelingPrayer":
        return prayed(props);
      case "prostration":
        return folded("formalBowAndPrayer", props);
      case "light":
        return lit(props);
      case "plantIncense":
        return planted(props);
    }
  }

  /** The parameters of {@link formalBowAndPrayer}. */
  export type IRite = IFormalBow | IKneelingPrayer | IProstration | ILight | IPlantIncense;

  /** A bow about the hips with the spine and the neck in one line. */
  export interface IFormalBow extends IHeldPose {
    readonly kind: "formalBow";

    /**
     * Degrees the trunk inclines.
     *
     * @exclusiveMinimum 0
     */
    readonly degrees: number;

    /** Thigh lengths the hips move back meanwhile, against the weight of the trunk; none when absent. */
    readonly backThighs?: number;

    /** Where the hands rest: at the sides, one on the other in front, on the heart or joined. */
    readonly hands: keyof typeof BOW_HANDS;

    /** Seconds down and up. Each is longer than 0. */
    readonly pace: Readonly<Record<"down" | "up", number>>;
  }

  /** Joined hands and a bowed head on both knees. */
  export interface IKneelingPrayer extends IHeldPose {
    readonly kind: "kneelingPrayer";

    /** Flat hands before the chest or under the chin, or laced ones (`clasped`). */
    readonly hands: Extract<keyof typeof joinedHands.PLACES, "sternum" | "chin" | "clasped" | "claspedChin">;

    /** Degrees the head bows. */
    readonly nodDegrees: number;

    /** Seconds into the prayer and out of it. Each is longer than 0. */
    readonly pace: Readonly<Record<"join" | "part", number>>;
  }

  export interface IProstration extends IHeldPose, IFold {
    readonly kind: "prostration";
  }

  /** The flame of a match or a lighter in one hand held to a wick or the tip of a stick. */
  export interface ILight extends IAutoMovieMotionHumanTemplateParams {
    readonly kind: "light";

    readonly hand: AutoMovieHumanSide;

    /** What burns and its burning place, such as `head` of a match. */
    readonly igniter: { readonly prop: string; readonly site: string };

    /** Where that place is held, +Y the way the flame's tool points, such as a frame at the wick. */
    readonly wick: IAutoMovieMotionFrameTarget;

    /** The hand as a match is shaken out; the flame is only taken away when absent. */
    readonly shake?: shakenOut.IShake & {
      /** Seconds of the way there and of all shakes. Each is longer than 0. */
      readonly pace: Readonly<Record<"clear" | "shake", number>>;
    };

    /** Seconds to the wick, until it catches and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"reach" | "catch" | "withdraw", number>>;

    readonly body?: besides.IBody;
  }

  /** A stick of incense set upright into the ash. */
  export interface IPlantIncense extends IAutoMovieMotionHumanTemplateParams {
    readonly kind: "plantIncense";

    /** The hand that holds the stick. */
    readonly hand: AutoMovieHumanSide;

    /** The stick, whose origin is its bare end and whose +Y runs to the tip. */
    readonly stick: string;

    readonly burner: IAutoMoviePropRef<"ashSocket">;

    /**
     * Metres the bare end goes into the ash.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;

    /** Metres of the straight way down over the ash, `depth` included. */
    readonly above: number;

    /** Seconds until it stands and back. Each is longer than 0. */
    readonly pace: Readonly<Record<"place" | "withdraw", number>>;

    readonly body?: besides.IBody;
  }

  type Region = IAutoMovieMotionHumanRitual.ICrossRegion;

  /** A formal bow by its depth. The numbers are authored choices; the way up is the slower one. */
  export const FORMAL_BOWS = {
    casual15: { degrees: 15, holdSeconds: 0.3, pace: { down: 0.45, up: 0.6 } },
    respectful30: {
      degrees: 30,
      backThighs: 0.12,
      holdSeconds: 0.6,
      pace: { down: 0.7, up: 0.9 },
    },
    deep45: {
      degrees: 45,
      backThighs: 0.2,
      holdSeconds: 1,
      pace: { down: 0.9, up: 1.2 },
    },
  } as const satisfies Record<string, Omit<IFormalBow, "kind" | "hands">>;

  /** The seat on the heels, the trunk on the thighs and the arms long. The shares and degrees are authored choices. */
  export const CHILDS_POSE = {
    joints: {
      leftUpperLeg: { flexion: { type: "jointRange", share: 1 } },
      rightUpperLeg: { flexion: { type: "jointRange", share: 1 } },
      leftLowerLeg: { flexion: { type: "jointRange", share: 1 } },
      rightLowerLeg: { flexion: { type: "jointRange", share: 1 } },
      leftLowerArm: { flexion: 0 },
      rightLowerArm: { flexion: 0 },
    },
  } as const satisfies IAutoMovieMotionHumanPose.IBodyShape;

  /** The hips over the heels, the elbows bent beside the head. The shares and degrees are authored choices. */
  export const PROSTRATION = {
    joints: {
      leftUpperLeg: { flexion: { type: "jointRange", share: 0.95 } },
      rightUpperLeg: { flexion: { type: "jointRange", share: 0.95 } },
      leftLowerArm: { flexion: 80 },
      rightLowerArm: { flexion: 80 },
    },
  } as const satisfies IAutoMovieMotionHumanPose.IBodyShape;

  /** Poses that need no more than a side, a hold and the times. The numbers are authored choices. */
  export const POSES = {
    warriorOne: {
      kind: "warriorOne",
      strideThighs: 2,
      liftMetres: 0.05,
      kneeDegrees: 85,
      turnOutDegrees: 45,
    },
    warriorTwo: {
      kind: "warriorTwo",
      strideThighs: 2.2,
      liftMetres: 0.05,
      kneeDegrees: 85,
      turnOutDegrees: 80,
    },
    tree: { kind: "treePose", brace: { on: "thigh", handsUp: 1.1 } },
    twist: {
      kind: "seatedTwist",
      turnDegrees: 40,
      behind: { out: 0.6, back: 0.9 },
    },
  } as const;

  /** A calm of the face with the lids down and the crown long. The numbers are authored choices. */
  export const STILLNESS = {
    angles: { head: [4, 0, 0] },
    face: GESTURE_FACES.serene,
  } as const satisfies besides.IBody;

  /** Six breaths a minute, 0.1 Hz, for `layers` of the performer. The rate is an authored choice. */
  export const SLOW_BREATH: NonNullable<IAutoMovieMotionPerformance.IPerformer["layers"]> = [
    AutoMovieMotionHumanSecondary.breath({ rate: 6 }),
  ];

  const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
  const POSED: Pick<besides.IProps, "reached" | "leave"> = {
    reached: "posed",
    leave: "posedLeave",
  };

  /**
   * The backs of the hands on the knees, or in the lap one on the other. The places are
   * sites of the body and shares of its arm; the shares are authored choices.
   */
  export const MUDRAS = {
    jnana: SIDES.map((side) => onKnee(side, "ok")),
    openKnees: SIDES.map((side) => onKnee(side, "eased")),
    lap: [
      {
        side: "left",
        fingers: "eased",
        at: {
          from: { region: "abdomen" },
          out: 0,
          up: -0.3,
          ahead: 0.45,
          fingers: { x: -1, y: 0, z: 0 },
          palm: { x: 0, y: 1, z: 0 },
        },
      },
      {
        side: "right",
        surface: "handBack",
        fingers: "eased",
        touch: true,
        at: { type: "site", site: "palmLeft" },
      },
    ],
  } as const satisfies Record<string, readonly IHandPhrase.IHand[]>;

  function onKnee(
    side: AutoMovieHumanSide,
    fingers: "ok" | "eased",
  ): IHandPhrase.IHand {
    return {
      side,
      surface: "handBack",
      fingers,
      touch: true,
      at: { type: "site", site: sided("knee", side) },
    };
  }

  function manners(
    props: IAutoMovieMotionHumanTemplateParams,
  ): IAutoMovieMotionHumanTemplateParams {
    return props.manner === undefined ? {} : { manner: props.manner };
  }

  function meditated(props: IMeditate): IAutoMovieMotionHumanPlay {
    const { hands, holdSeconds, pace, body } = props;
    const { clock, operations } = handPhrase({
      beats: [
        {
          name: "posed",
          hands: typeof hands === "string" ? MUDRAS[hands] : hands,
          approach: pace.settle,
          hold: holdSeconds,
        },
      ],
      retract: pace.release,
    });
    return supportedPlay({
      name: "meditateAndYogaPoses",
      ...manners(props),
      phases: clock.phases,
      base: AutoMovieMotionHumanBase.seat(),
      work: [...operations, ...besides({ ...body, ...POSED })],
      decisive: "posed",
    });
  }

  function twisted(props: ISeatedTwist): IAutoMovieMotionHumanPlay {
    const { side, turnDegrees, behind, holdSeconds, pace, body } = props;
    const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
    const sign: number = side === "left" ? 1 : -1;
    const seat: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      site: "seat",
    };
    const { clock, operations } = handPhrase({
      beats: [{
        name: "posed", approach: pace.turn, hold: holdSeconds,
        hands: [
          { side: other, fingers: "eased", touch: true, at: { type: "site", site: sided("knee", side) } },
          {
            side, fingers: "eased", touch: true,
            // On what the performer sits on, the fingers away from the body.
            at: {
              type: "proportional", of: { type: "root" }, axes: "heading", y: { from: seat },
              x: { from: seat, shares: { hipHalfWidth: sign * behind.out } }, z: { from: seat, shares: { forearm: -behind.back } },
              facing: { y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: -1 } },
            },
          },
        ],
      }],
      retract: pace.release,
    });
    return supportedPlay({
      name: "meditateAndYogaPoses",
      ...manners(props),
      phases: clock.phases,
      base: AutoMovieMotionHumanBase.seat(),
      work: [
        AutoMovieMotionHumanTrunk.turn<string>({
          by: { type: "yaw", degrees: sign * turnDegrees },
          share: "spine",
          start: "start",
          end: "end",
          rise: { start: "start", end: "posed" },
          fall: { start: "posedLeave", end: "end" },
        }),
        ...operations,
        ...besides({ ...body, ...POSED }),
      ],
      decisive: "posed",
    });
  }

  function warrior(props: IWarrior): IAutoMovieMotionHumanPlay {
    const { kind, side, kneeDegrees, body } = props;
    const back: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
    const arms = (
      joint: IAutoMovieMotionHumanPose.IJointShape,
    ): IAutoMovieMotionHumanPose.IBodyShape["joints"] =>
      ({
        leftUpperArm: joint,
        rightUpperArm: joint,
        leftLowerArm: { flexion: 0 },
        rightLowerArm: { flexion: 0 },
      });
    return supportedPlay({
      name: "meditateAndYogaPoses", ...manners(props),
      ...longStance({
        ...props,
        posture: {
          // Warrior two opens the pelvis to the side of the back foot.
          pitch: 0, yaw: kind === "warriorOne" ? 0 : side === "left" ? -90 : 90,
          joints: {
            ...arms(kind === "warriorOne" ? { flexion: { type: "jointRange", share: 1 } } : { abduction: 90 }),
            [`${side}LowerLeg`]: { flexion: kneeDegrees }, [`${back}LowerLeg`]: { flexion: 0 },
          },
        },
      }),
      work: [
        ...besides({
          ...(kind === "warriorOne" ? {} : {
            // Over the front hand.
            gaze: { target: { type: "site", site: sided("middleTip", side) }, recruit: "head" },
          }),
          ...body, ...POSED,
        }),
      ],
    });
  }

  function tree(props: ITree): IAutoMovieMotionHumanPlay {
    const { side, brace, open = {
      abduction: rangeShare(0.9),
      twist: rangeShare(0.9),
    }, hands, holdSeconds, pace, body } = props;
    const stands: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
    const posture: IAutoMovieMotionHumanPose.IBodyShape = {
      pitch: 0,
      joints: {
        [`${side}UpperLeg`]: open,
        [`${stands}LowerLeg`]: { flexion: 0 },
      },
    };
    const { operations } = handPhrase({
      beats: [
        {
          name: "posed",
          hands: joinedHands(joinedHands.PLACES[hands]),
          hold: holdSeconds,
        },
      ],
      back: "landed",
    });
    const [bone, child] = brace.on === "thigh"
      ? ["UpperLeg", "LowerLeg"] as const
      : ["LowerLeg", "Foot"] as const;
    return supportedPlay({
      name: "meditateAndYogaPoses", ...manners(props), decisive: "posed",
      phases: [
        { name: "shift", length: pace.shift }, { name: "lifted", length: pace.raise },
        { name: "posed", length: holdSeconds, still: true }, { name: "posedLeave", length: pace.lower },
        { name: "landed", length: pace.settle },
      ],
      base: AutoMovieMotionHumanBase.support<string>({
        contacts: [
          { effector: { type: "foot", side: stands } },
          { effector: { type: "foot", side }, end: "lifted" }, { effector: { type: "foot", side }, start: "landed" },
        ],
        selfContacts: [{
          effector: { type: "foot", side, point: "sole" }, start: "posed", end: "posedLeave",
          // @todo Waits for the stance fit to lay a sole on `segmentSkin`, which it takes for a
          // palm alone. The declaration then plays as it stands.
          on: {
            type: "place", name: "segmentSkin", bone: `${stands}${bone}`, child: `${stands}${child}`, inset: brace.handsUp,
            // The inside of the standing leg.
            outward: { x: stands === "left" ? -1 : 1, y: 0, z: 0 },
          },
        }],
        keys: [
          { time: "posed", posture, stop: true }, { time: "posedLeave", posture, stop: true }, { time: "end", posture: "entered", stop: true },
        ],
        ends: "standing",
      }),
      work: [...operations, ...besides({ ...body, ...POSED })],
    });
  }

  /** Fold a kneel down until the palms and then the forehead bear, and unfold it again. */
  function folded(
    name: string,
    props: IChildsPose | IProstration,
  ): IAutoMovieMotionHumanPlay {
    const { folded: posture, mat, holdSeconds, pace, body } = props;
    const zone = (
      site: string,
      shoulders?: number,
    ): Pick<IAutoMovieMotionHumanBase.ISupportContact<string>, "target"> =>
      mat === undefined ? {} : {
        target: {
          type: "proportional", of: { type: "site", entity: mat, site },
          ...(shoulders === undefined ? {} : { x: { shares: { shoulderHalfWidth: shoulders } } }),
        },
      };
    return supportedPlay({
      name, ...manners(props), decisive: "posed",
      phases: [
        { name: "lowering", length: pace.palms }, { name: "palms", length: pace.fold }, { name: "posed", length: holdSeconds, still: true },
        { name: "posedLeave", length: pace.unfold }, { name: "palmsLeave", length: pace.rise },
      ],
      base: AutoMovieMotionHumanBase.support<string>({
        contacts: [
          ...SIDES.flatMap((
            side,
          ): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
            { effector: { type: "knee", side } }, { effector: { type: "foot", side, point: "toe" } },
            { effector: { type: "hand", side }, ...zone("palmZone", side === "left" ? 1 : -1), start: "palms", end: "palmsLeave" },
          ]),
          { effector: { type: "head", point: "forehead" }, ...zone("foreheadZone"), start: "posed", end: "posedLeave" },
        ],
        keys: [
          { time: "posed", posture, stop: true }, { time: "posedLeave", posture, stop: true }, { time: "end", posture: "entered", stop: true },
        ],
        ends: "kneeling",
      }),
      work: besides({ ...body, ...POSED }),
    });
  }

  function bowed(props: IFormalBow): IAutoMovieMotionHumanPlay {
    const { degrees, backThighs, hands, holdSeconds, pace, body, manner } = props;
    const phrase = handPhrase({
      beats: [
        {
          name: "posed",
          hands: BOW_HANDS[hands],
          approach: pace.down,
          hold: holdSeconds,
        },
      ],
      retract: pace.up,
      ...(manner === undefined ? {} : { manner }),
    });
    return gesturePlay("formalBowAndPrayer", phrase, "posed", [
      AutoMovieMotionHumanTrunk.lean<string>({
        toward: { type: "heading", azimuth: 0 }, angle: degrees, share: "hips",
        // @todo Waits for a lean that takes the hips back as far as the weight needs to stay
        // over the feet. It then replaces the shares of `FORMAL_BOWS`.
        ...(backThighs === undefined ? {} : { shift: { shares: { thigh: -backThighs } } }),
        start: "start", end: "end", rise: { start: "start", end: "posed" }, fall: { start: "posedLeave", end: "end" },
      }),
      ...besides({ ...body, ...POSED }),
    ]);
  }

  function prayed(props: IKneelingPrayer): IAutoMovieMotionHumanPlay {
    const { hands, nodDegrees, holdSeconds, pace, body } = props;
    const { clock, operations } = handPhrase({
      beats: [
        {
          name: "posed",
          hands: joinedHands(joinedHands.PLACES[hands]),
          approach: pace.join,
          hold: holdSeconds,
        },
      ],
      retract: pace.part,
    });
    return supportedPlay({
      name: "formalBowAndPrayer",
      ...manners(props),
      phases: clock.phases,
      base: AutoMovieMotionHumanBase.kneel(),
      decisive: "posed",
      work: [
        AutoMovieMotionHumanPose.add<string>({
          angles: { head: [nodDegrees, 0, 0] },
          start: "start",
          end: "end",
          rise: { start: "start", end: "posed" },
          fall: { start: "posedLeave", end: "end" },
        }),
        ...operations,
        ...besides({ ...body, ...POSED }),
      ],
    });
  }

  function lit(props: ILight): IAutoMovieMotionHumanPlay {
    const { hand, igniter, wick, shake, pace, body } = props;
    return workPlay({
      name: "formalBowAndPrayer", decisive: "caught", ...manners(props),
      beats: [{
        phases: [
          { name: "start", length: pace.reach }, { name: "caught", length: pace.catch },
          ...(shake === undefined ? [] : [
            { name: "caughtLeave", length: shake.pace.clear }, { name: "shaking", length: shake.pace.shake },
          ]),
          { name: shake === undefined ? "caughtLeave" : "out", length: pace.withdraw },
        ],
        operations: [
          AutoMovieMotionHumanReach.arm<string>({
            side: hand, back: "end",
            stages: [
              {
                type: "goal", start: "caught", end: "caughtLeave",
                goal: { effector: { type: "held", ...igniter }, target: wick, align: "frame" },
              },
              ...(shake === undefined ? [] : shakenOut(hand, shake, "shaking", "out")),
            ],
          }),
          ...besides({ ...body, reached: "caught", leave: "caughtLeave" }),
        ],
      }],
    });
  }

  function planted(props: IPlantIncense): IAutoMovieMotionHumanPlay {
    const { hand, stick, burner, depth, above, pace, body } = props;
    const beat = handledBeat(
      {
        name: "incense",
        prop: stick,
        hand,
        start: { type: "held" },
        stops: [],
        place: {
          target: {
            type: "rest",
            on: {
              type: "proportional",
              of: { type: "site", entity: burner, site: "ashSocket" },
              y: { metres: -depth },
            },
          },
          seconds: pace.place,
          setback: above,
          withdraw: pace.withdraw,
        },
      },
      "start",
      "end",
    );
    return workPlay({
      name: "formalBowAndPrayer",
      decisive: "incensePlaced",
      ...manners(props),
      beats: [
        beat,
        {
          phases: [],
          operations: besides({
            ...body,
            reached: "incensePlaced",
            leave: "incensePlaced",
          }),
        },
      ],
    });
  }
}

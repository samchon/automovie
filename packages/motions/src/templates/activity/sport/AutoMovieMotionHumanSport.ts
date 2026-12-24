import type {
  AutoMovieHumanSide,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanChestTrap,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDive,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanForehand,
  IAutoMovieMotionHumanGymnastics,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanHeader,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanRacket,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanRelayPass,
  IAutoMovieMotionHumanThighTrap,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { fightPlaces } from "../../../internal/fight/fightPlaces";
import { reachLength } from "../../../internal/play/reachLength";
import type { ITeamSeconds } from "../../../internal/sport/ITeamSeconds";
import { hammerTurns } from "../../../internal/sport/hammerTurns";
import { racketStroke as courtStroke } from "../../../internal/sport/racketStroke";
import { teamStroke } from "../../../internal/sport/teamStroke";
import { AutoMovieMotionHumanClearance as Clearance } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip as Grip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanWeapon as Weapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCrossing } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing";
import { AutoMovieMotionHumanFlight as Flight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanBend as Bend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanTrunk as Trunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach as Reach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanCourt as Court } from "./AutoMovieMotionHumanCourt";
import { AutoMovieMotionHumanThrowing as Throwing } from "./AutoMovieMotionHumanThrowing";

/**
 * The sport vocabulary's base actions: the acts the sport families' scenes
 * build on.
 */
export namespace AutoMovieMotionHumanSport {
  /** Supply at least one turn and identify the hand carrying a physical implement. */
  export interface IHammer extends IAutoMovieMotionHumanHammerTurn {
    turns: readonly [IAutoMovieMotionHumanHammerTurn.ITurn, ...IAutoMovieMotionHumanHammerTurn.ITurn[]];
    implement?: Required<IAutoMovieMotionHumanHammerTurn.IImplement>;
  }

  /** The turns of a hammer throw by their number, for any body and either foot. */
  export interface IHammerTurns extends Pick<
    IHammer,
    "pivot" | "implement" | "release"
  > {
    /**
     * Whole turns toward the side of the pivot foot. Throwers take three or four.
     *
     * @type uint
     * @minimum 1
     */
    turns: number;

    /** The pace of the first turn, each part alone; every later turn is quicker. The form's own when absent. */
    seconds?: Partial<hammerTurns.ISeconds>;

    windup?: undefined;
  }

  /**
   * Turn across the throwing circle on the heel and then the ball of one foot, while the
   * other foot comes round to it, and let the hammer go at the end of the last turn.
   *
   * By a number of turns the thrower turns toward the pivot foot, to the left on the
   * left one, and each turn is quicker than the one before. With `turns` laid out part by
   * part every mark, posture and duration is the author's. Without an implement the
   * hands mime the handle.
   *
   * Events: `windup`, `heel`, `ball1`, `plant1`, `turn1`, `ball2` and so on; the last
   * turn ends at `release` when the hammer is let go.
   *
   * @param props The pivot foot, the turns, the hammer and whether it is thrown.
   * @returns The turns, decisive at the end of the last one.
   */
  export function hammerTurn(
    props: IHammer | IHammerTurns,
  ): IAutoMovieMotionHumanPlay {
    const { pivot, implement, release } = props;
    const { windup, turns, recovery, hands }: hammerTurns.ITurning = props.windup === undefined
      ? hammerTurns({
          ...props,
          ...(implement === undefined ? {} : { hand: implement.hand }),
        })
      : {
          windup: props.windup,
          turns: props.turns,
          recovery: props.recovery,
          hands: [],
        };
    const free = pivot === "left" ? "right" : "left";
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "windup", length: windup.seconds, fixed: true },
    ];
    const keys: IAutoMovieMotionHumanBase.ISupportKey<string>[] = [
      { time: "heel", posture: windup.posture },
    ];
    const contacts: IAutoMovieMotionHumanBase.ISupportContact<string>[] = [
      { effector: { type: "foot", side: pivot }, end: "heel" },
      { effector: { type: "foot", side: free }, end: "heel" },
    ];
    const names: Record<string, string> = {};
    const finish = `turn${turns.length}`;
    turns.forEach((turn, index) => {
      const n = index + 1;
      const heel = index === 0 ? "heel" : `heel${n}`;
      const ball = `ball${n}`;
      const plant = `plant${n}`;
      const next = n === turns.length ? finish : `heel${n + 1}`;
      if (next !== finish) names[next] = `turn${n}`;
      phases.push(
        { name: heel, length: turn.heel.seconds, fixed: true },
        { name: ball, length: turn.ball.seconds, fixed: true },
        { name: plant, length: turn.plant.seconds, fixed: true },
      );
      keys.push(
        { time: ball, posture: turn.heel.posture },
        { time: plant, posture: turn.ball.posture },
        { time: next, posture: turn.plant.posture },
      );
      const until = next === finish ? {} : { end: next };
      contacts.push(
        {
          effector: { type: "foot", side: pivot, point: "heel" },
          kind: "pivot",
          target: turn.heel.target,
          start: heel,
          end: ball,
        },
        {
          effector: { type: "foot", side: pivot, point: "ball" },
          kind: "pivot",
          target: turn.ball.target,
          start: ball,
          end: plant,
        },
        { effector: { type: "foot", side: pivot }, start: plant, ...until },
        {
          effector: { type: "foot", side: free },
          target: turn.plant.target,
          start: plant,
          ...until,
        },
      );
    });
    phases.push({ name: finish, length: recovery.seconds, fixed: true });
    keys.push({ time: "end", posture: recovery.posture });
    if (release) names[finish] = "release";
    const arms: IAutoMovieMotionHumanOperand<string>[] = [...hands];
    if (implement !== undefined) {
      const { hand, prop, support, freedom } = implement;
      const side = hand === "left" ? "right" : "left";
      arms.push(
        Custody.prepareCarry({
          prop,
          sides: [hand],
          start: "start",
          end: release ? finish : "end",
        }),
        Grip.on({
          target: { type: "site", entity: prop, site: support },
          side,
          freedom,
          time: "heel",
          ...(release ? { release: finish, back: "end" } : {}),
        }),
      );
      if (release) arms.push(Custody.prepareLaunch({
        prop, sides: [hand], time: finish, aim: { type: "inherit" },
      }));
    }
    if (release)
      for (const side of ["left", "right"] as const)
        arms.push(Hand.shape({ side, shape: "flat", start: finish }));
    return {
      name: "hammerTurn",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "feet", operation: "support" },
        parts: arms.length === 0
          ? []
          : [{ type: "inputs", name: "arms", over: ["base"], chained: true }],
        policy: { decisive: release ? "release" : finish },
      },
      binding: {
        timing: { phases, names },
        operands: {
          feet: Base.support<string>({ contacts, keys, ends: "standing" }),
        },
        ...(arms.length === 0 ? {} : { groups: { arms } }),
      },
    };
  }

  /** A high jump from one planted foot over a bar to a sprung landing mat. */
  export interface IFosburyFlop {
    /** The bearing foot on the last step of the approach. */
    takeoffFoot: AutoMovieHumanSide;

    /** Seconds on the final plant before release. */
    push: number;

    /** The centre-of-mass launch velocity, world metres per second. */
    velocity: IAutoMovieVector3;

    /** A half turn to face back toward the run-up, or zero from a turned entry. */
    twists: -0.5 | 0 | 0.5;

    /** The athlete’s back arch while passing the bar, in degrees. */
    arch: IAutoMovieMotionHumanExerciseKey.IShape;

    /** A fixed arrival location on the mat. The natural ballistic location when absent. */
    to?: IAutoMovieMotionFrameTarget;

    /** The bar's fixed collision prop. */
    bar: string;

    /** The separately movable mat's finite bearing site. */
    mat: IAutoMovieMotionFrameTargetSite & { entity: string };

    /** Loaded frequency of the receiving mat, hertz. */
    frequency: number;

    /** Available material compression, metres. */
    travel: number;

    /** Seconds of bearing response after the predicted descent. */
    absorb: number;
  }

  /**
   * Clear the high-jump bar from the last planted step and land on the back.
   *
   * The body arches a quarter turn backward over the bar without touching it and
   * lands on the back. The mat sinks under it.
   *
   * Events: `flight` and `touchdown`.
   *
   * @param props The final push, flight, bar and landing surface.
   * @returns The jump, decisive at touchdown.
   */
  export function fosburyFlop(props: IFosburyFlop): IAutoMovieMotionHumanPlay {
    const { velocity, takeoffFoot, twists, arch, bar, mat, to, frequency, travel } = props;
    const flight = Flight.rotate({
      start: "flight",
      end: "touchdown",
      launch: velocity,
      land: to ?? mat,
      landing: "body",
      landingPlacement: to === undefined ? "height" : "frame",
      turns: { axis: "transverse", somersaults: -0.25, twists },
      shape: arch,
    });
    return {
      name: "fosburyFlop",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "flightTakeoff", name: "push" },
        parts: [{ type: "inputs", name: "jump", over: ["base"], chained: true }],
        policy: { decisive: "touchdown" },
      },
      binding: {
        timing: {
          phases: [
            { name: "push", length: props.push, fixed: true, event: false },
            {
              name: "flight",
              length: { type: "operation", operation: flight },
              fixed: true,
            },
            { name: "touchdown", length: props.absorb, fixed: true },
          ],
        },
        operands: {
          push: Flight.takeoff({
            start: "start",
            time: "flight",
            feet: takeoffFoot,
            launch: velocity,
          }),
        },
        groups: {
          jump: [
            flight,
            Clearance.keep({
              start: "flight",
              end: "touchdown",
              obstacle: { type: "entity", entity: bar },
              regions: [
                "crown",
                "shoulderLeft",
                "shoulderRight",
                "upperBack",
                "lowerBack",
                "seat",
                "upperArmLeft",
                "upperArmRight",
                "elbowLeft",
                "elbowRight",
                "forearmLeft",
                "forearmRight",
                "handBackLeft",
                "handBackRight",
                "hipLeft",
                "hipRight",
                "thighOuterLeft",
                "thighOuterRight",
                "kneeLeft",
                "kneeRight",
                "calfLeft",
                "calfRight",
                "heelLeft",
                "heelRight",
                "soleLeft",
                "soleRight",
              ],
            }),
            Flight.land({
              time: "touchdown",
              end: "end",
              feet: "back",
              on: {
                kind: "prop",
                subject: mat.entity,
                point: mat.site,
                carries: false,
              },
              give: { type: "cushion", frequency, travel },
            }),
          ],
        },
      },
    };
  }

  /** A two-handed drive through a golf ball or baseball, or a level putt. */
  export type ImplementHit = IPutt | IDrivenHit;

  /** A level putt with the club's face normal aimed along the green. */
  export interface IPutt extends IImplementImpact {
    /** The sporting stroke. */
    kind: "golfPutt";
  }

  /** A full swing driven through the contact and followed with the trunk. */
  export interface IDrivenHit extends IImplementImpact {
    /** The sporting stroke and the implement surface it uses. */
    kind: "golfDrive" | "baseballHit";

    /** The lead arm's posture as it winds the implement back. */
    windup: IAutoMovieMotionHumanReach.IWindup;

    /** Authored trunk turns in degrees, and seconds from impact to peak finish. */
    turn: { backswing: number; finish: number; finishAfter: number };
  }

  /** The held implement and the physical contact shared by the three strokes. */
  export interface IImplementImpact {
    /** The implement already carried in its lead hand. */
    tool: string;

    /** The explicitly named lead hand when both hands entered holding it. */
    hand: AutoMovieHumanSide;

    /** The actual ball after it has been placed or pitched. */
    ball: string;

    /** The supporting grip site and the motion it allows at the contact. */
    support: { site: string; freedom: IAutoMovieMotionContactFreedom };

    /** The desired working surface frame at impact, with +Y toward the ball. */
    target: IAutoMovieMotionFrameTarget;

    /** Seconds from entry to the supporting grasp. */
    ready: number;

    /** More seconds from that grasp to impact. */
    swing: number;

    /** Seconds to finish after impact. */
    recovery: number;

    /** Implement contact speed in metres per second. */
    speed: number;

    /** Travel beyond contact in metres along the target's +Y. */
    follow: number;

    /** Seconds from impact to the end of the follow-through. */
    followSeconds: number;

    /** Authored outgoing ball velocity in world metres per second. */
    velocity: IAutoMovieVector3;

    /** Optional forward hip hinge during the stroke in degrees. */
    lean?: number;
  }

  /** Place the lead implement face and support the opposite hand throughout the swing. */
  export function implementHit(props: ImplementHit): IAutoMovieMotionHumanPlay {
    const { hand, target, speed, follow, velocity, tool, ball, support } = props;
    const effector: IAutoMovieMotionHumanEffector = {
      type: "held",
      prop: tool,
      site: props.kind === "baseballHit" ? "strike" : "face",
    };
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "approach", length: props.ready, fixed: true, event: false },
      { name: "ready", length: props.swing, fixed: true },
    ];
    const swing: IAutoMovieMotionHumanOperand<string>[] = [];
    if (props.lean !== undefined)
      swing.push(Trunk.bow({
        start: "start", end: "end", angle: props.lean,
        rise: { start: "start", end: "ready" }, fall: { start: "impact", end: "end" },
      }));
    phases.push({ name: "impact", length: props.followSeconds, fixed: true });
    const after = { type: "split", take: "rest", exact: true } as const;
    if (props.kind === "golfPutt")
      phases.push({ name: "through", length: { ...after, of: props.recovery, lead: props.followSeconds }, fixed: true });
    else {
      const { backswing, finish, finishAfter } = props.turn;
      phases.push(
        {
          name: "through",
          length: { ...after, of: finishAfter, lead: props.followSeconds },
          fixed: true,
        },
        {
          name: "finish",
          length: { ...after, of: props.recovery, lead: finishAfter },
          fixed: true,
        },
      );
      swing.push(
        Trunk.turn({
          start: "start",
          end: "impact",
          by: { type: "yaw", degrees: backswing },
          rise: { start: "start", end: "ready" },
          fall: { start: "ready", end: "impact" },
        }),
        Trunk.turn({
          start: "impact",
          end: "end",
          by: { type: "yaw", degrees: finish },
          rise: { start: "impact", end: "finish" },
          fall: { start: "finish", end: "end" },
        }),
      );
    }
    swing.push(
      Weapon.strike({
        limb: hand === "left" ? "leftArm" : "rightArm", effector,
        // The authored face points into the ball. A strike expects the opposing surface.
        target: {
          type: "proportional", of: target,
          facing: { y: { x: 0, y: -1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
        },
        start: "ready", time: "impact", throughTime: "through", end: "end", speed, follow,
        outcome: { type: "land" }, tracking: "live",
        ...(props.kind === "golfPutt" ? {} : { windup: props.windup, windupTime: "ready" }),
      }),
      Grip.on({
        side: hand === "left" ? "right" : "left", target: { type: "site", entity: tool, site: support.site },
        time: "ready", freedom: support.freedom,
      }),
      Custody.strike({
        prop: ball, hand, effector, time: "impact", contact: "sphere",
        aim: { type: "velocity", velocity },
      }),
    );
    return {
      name: "implementHit",
      law: {
        type: "human",
        timing: { type: "input" },
        base: Base.enteredStanding(),
        parts: [
          { type: "inputs", name: "swing", over: ["base"], chained: true },
        ],
        policy: { decisive: "impact" },
      },
      binding: { timing: { phases }, groups: { swing } },
    };
  }

  /**
   * Step-vault a low obstacle with one bearing palm and the opposite foot.
   *
   * The actor faces the top at entry. `palmBearing`, `stepBearing`,
   * `throughLanded` and `vaultStood` mark the supported crossing through to
   * the standing exit beyond the far edge.
   *
   * @param context The top ahead and the bearing hand.
   * @returns The vault, decisive at the standing exit.
   */
  export function parkourVault(
    props: AutoMovieMotionHumanCrossing.IVault,
  ): IAutoMovieMotionHumanPlay {
    const { clock, operation } = AutoMovieMotionHumanCrossing.prepareVault(
      props,
    );
    return {
      name: "parkourVault",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "crossing", operation: "support" },
        parts: [],
        policy: { decisive: "vaultStood" },
      },
      binding: {
        timing: { ...clock, names: { end: "vaultStood" } },
        operands: { crossing: operation },
      },
    };
  }

  /** Where the feet stand behind the start line and how the legs are bent in the set. */
  export interface IBlockSetting {
    /** From the line to the front foot and to the rear one, each a share of the leg from hip to ankle. */
    front: number;
    rear: number;

    /** Included degrees in the set, a straight joint being 180. */
    frontKnee: SetAngle;
    rearKnee: SetAngle;

    /** Included degrees between the trunk and the front thigh. */
    frontHip: SetAngle;
  }

  type SetAngle = NonNullable<IAutoMovieMotionHumanBase.ISupportKey<string>["angles"]>[number]["degrees"];

  /**
   * The setting that follows the runner's own leg: Cavedon et al. (2019), PLOS ONE
   * 14:e0213979, Methods and Table 2, with one standard deviation about the angles
   * they measured in it.
   */
  export const BLOCK_SETTING = {
    front: 0.6,
    rear: 1.05,
    frontKnee: { type: "exact", value: 90 },
    rearKnee: { type: "range", minimum: 106, maximum: 128 },
    frontHip: { type: "range", minimum: 37, maximum: 49 },
  } as const satisfies IBlockSetting;

  /** Track marks and measured body landmarks for the sprint set. */
  export type ISprintStart = Pick<IAutoMovieMotionHumanAthletics.IParams, "manner"> & {
    front: AutoMovieHumanSide;
    /** The centre of the start line, +Z down the lane and +Y up. */
    line: IAutoMovieMotionFrameTarget;
    frontStep: number;
    rearStep: number;
    raise: number;
    hold: number;
    marks: IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];
    set: IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];
    landmarks: Readonly<Record<
      "frontHip" | "frontKnee" | "frontAnkle" | "frontShoulder" | "rearHip" | "rearKnee" | "rearAnkle",
      IAutoMovieMotionHumanFitGoals.Landmark
    >>;
    /** Optional starting-block prop id carrying `front` and `rear` pedal sites, which then place the feet. */
    on?: string;
    /** The places of the feet and the angles of the set. {@link BLOCK_SETTING} when absent. */
    setting?: IBlockSetting;
  } & (
    | { drive?: never }
    | {
        /** Seconds after the gun to block exit, hand release and rear block exit. */
        drive: number;
        reaction: number;
        rearOff: number;
        exit: IAutoMovieMotionHumanBase.ISupportKey<string>["posture"];
      }
  );

  /** Fit the set over both blocks and the start line, then leave in hand, rear, front order. */
  export function athletics(props: ISprintStart): IAutoMovieMotionHumanPlay {
    const { front, landmarks: marks, line, drive, manner, setting = BLOCK_SETTING } = props;
    const rear = front === "left" ? "right" : "left";
    const plate = (which: "front" | "rear"): IAutoMovieMotionFrameTarget => {
      if (props.on !== undefined)
        return { type: "site", entity: props.on, site: which };
      const side = which === "front" ? front : rear;
      return {
        type: "proportional",
        of: line,
        x: {
          from: {
            type: "site",
            site: side === "left" ? "soleLeft" : "soleRight",
          },
        },
        z: { shares: { thigh: -setting[which], shank: -setting[which] } },
      };
    };
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "frontStep", length: props.frontStep, event: false },
      { name: "rearStep", length: props.rearStep, event: false },
      { name: "onYourMarks", length: props.raise },
      { name: "set", length: props.hold, still: true },
    ];
    const contacts: IAutoMovieMotionHumanBase.ISupportContact<string>[] = [
      { effector: { type: "foot", side: rear }, end: "rearStep" },
      {
        effector: { type: "foot", side: front },
        target: plate("front"),
        start: "rearStep",
        ...(drive === undefined ? {} : { end: "end" }),
      },
      {
        effector: { type: "foot", side: rear },
        target: plate("rear"),
        start: "onYourMarks",
        ...(drive === undefined ? {} : { end: "rearBlockOff" }),
      },
    ];
    for (const side of ["left", "right"] as const)
      contacts.push({
        effector: { type: "hand", side }, start: "onYourMarks",
        target: { type: "proportional", of: line, x: { shares: { shoulderHalfWidth: side === "left" ? 1 : -1 } } },
        ...(drive === undefined ? {} : { end: "release" }),
      });
    // @todo A posture key of a support takes no distance of the centre of mass that holds for any
    // performer: `prepareStanceTrack` refuses one range and leaves a pair by sex free. Then `setting`
    // gains the distance behind the line, 0.229 m in the men of Slawinski et al. (2010) and 0.162 m
    // in the women of Ciacci et al. (2017), and `centre` states it here. Until then the author's
    // posture of the set decides how far the weight comes forward.
    const set: IAutoMovieMotionHumanBase.ISupportKey<string> = {
      time: "set",
      posture: props.set,
      angles: [
        {
          points: [marks.frontHip, marks.frontKnee, marks.frontAnkle],
          degrees: setting.frontKnee,
        },
        {
          points: [marks.rearHip, marks.rearKnee, marks.rearAnkle],
          degrees: setting.rearKnee,
        },
        {
          points: [marks.frontShoulder, marks.frontHip, marks.frontKnee],
          degrees: setting.frontHip,
        },
      ],
    };
    const keys: IAutoMovieMotionHumanBase.ISupportKey<string>[] = [
      { time: "onYourMarks", posture: props.marks },
      set,
    ];
    if (props.drive !== undefined) {
      phases.push(
        { name: "gun", length: props.reaction, fixed: true },
        {
          name: "release",
          length: {
            type: "split",
            of: props.rearOff,
            lead: props.reaction,
            exact: true,
            take: "rest",
          },
        },
        {
          name: "rearBlockOff",
          length: {
            type: "split",
            of: props.drive,
            lead: props.rearOff,
            exact: true,
            take: "rest",
          },
        },
      );
      keys.push(
        { ...set, time: "release" },
        { time: "end", posture: props.exit },
      );
    }
    return {
      name: "athletics",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "support", name: "blocks" },
        parts: [],
        policy: { decisive: "set" },
      },
      binding: {
        timing: {
          phases,
          names: { end: drive === undefined ? "gun" : "blockExit" },
          ...(manner === undefined ? {} : { manner }),
        },
        operands: {
          blocks: Base.support<string>({ contacts, keys, balance: "free" }),
        },
      },
    };
  }

  /** The five body marks and their elapsed seconds in one rehearsed skill. */
  export interface ITeamStroke {
    beats: Readonly<Record<
      "ready" | "strokeStart" | "stroke" | "strokeEnd" | "relax",
      IAutoMovieMotionHumanGymnastics.IBeat
    >>;
    recovery: number;
    /** Hand and forearm goals measured on the action's own clock. */
    arms: readonly IAutoMovieMotionHumanPartReachArm<string>["props"][];
  }

  /** A thrown-in ball by the seconds it flies or by the degrees at which it leaves. */
  export type IThrowInFlight =
    | { flightDuration: number; elevation?: never }
    | {
        flightDuration?: undefined;

        /** Degrees above level at which the ball leaves the hands. {@link THROW_IN_ELEVATION} when absent. */
        elevation?: number;
      };

  /** The release that carries a throw-in farthest, about 30 degrees: Linthorne and Everett (2006), Sports Biomech 5:243. */
  export const THROW_IN_ELEVATION = 30;

  /** A skill by its name, which brings its own beats, arms and pace. */
  export type INamedTeamStroke = {
    beats?: never;

    /** The pace, in place of the skill's own; each part alone. */
    seconds?: Partial<ITeamSeconds>;

    /** The quality of the skill; none when absent. */
    manner?: IAutoMovieMotionManner;
  } & (
    | {
        kind: "volleyballServe" | "volleyballSpike"; hand: AutoMovieHumanSide;

        /** The ball in the way of the palm, sent off in world metres per second. */
        ball?: { prop: string; velocity: IAutoMovieVector3 };
      }
    | { kind: "dig" | "set" | "volleyballBlock" | "volleyballReceive" | "volleyballSet" }
    | { kind: "dribble"; hand: AutoMovieHumanSide; count: number }
    | { kind: "throwIn"; prop?: never }
    | ({ kind: "throwIn"; prop: string; at: IAutoMovieVector3 } & IThrowInFlight)
    | { kind: "bouncePass" | "setShot"; prop: string; at: IAutoMovieVector3; flightDuration: number }
    | { kind: "handballThrow"; prop: string; at: IAutoMovieVector3; flightDuration: number; hand: AutoMovieHumanSide }
  );

  export type ITeam =
    | INamedTeamStroke
    | ({ kind: "chestPass" } & Court.IChestPass)
    | ({ kind: "highHandContest" } & Court.IContest)
    | ({ kind: "ready" } & Court.IReady)
    | ({ kind: "dribbleRelease" } & Court.IDribble)
    | (ITeamStroke & (
        | { kind: "throwIn"; prop?: never }
        | ({ kind: "throwIn"; prop: string; at: IAutoMovieVector3 } & IThrowInFlight)
        | { kind: "bouncePass" | "setShot"; prop: string; at: IAutoMovieVector3; flightDuration: number }
        | { kind: "handballThrow"; prop: string; at: IAutoMovieVector3; flightDuration: number; hand: AutoMovieHumanSide }
        | { kind: "dribble"; count: number }
        | { kind: Exclude<IAutoMovieMotionHumanBallSport.Kind,
            "chestPass" | "highHandContest" | "ready" | "dribbleRelease" | "throwIn" |
            "bouncePass" | "setShot" | "handballThrow" | "dribble"> }
      ));

  /**
   * Play a team ball skill on planted feet, or one of the court's own actions.
   *
   * The body is set at `ready`, goes from `strokeStart` to the ball at `stroke`, ends its
   * follow-through at `strokeEnd` and leaves it at `relax`. A held ball leaves the hands at
   * `release`, the same instant as `stroke`. The kind brings the whole skill: where the
   * hands are, the way the palms face, the bend of the knees and the lean. Beats and arms
   * of the author's own replace all of it.
   *
   * @param props The skill, with its hand, ball and mark.
   * @returns The action, decided at `stroke`. It ends standing.
   */
  export function ballSport(props: ITeam): IAutoMovieMotionHumanPlay {
    if (props.kind === "chestPass")
      return { ...Court.chestPass(props), name: "ballSport" };
    if (props.kind === "highHandContest")
      return { ...Court.highHandContest(props), name: "ballSport" };
    if (props.kind === "ready")
      return { ...Court.ready(props), name: "ballSport" };
    if (props.kind === "dribbleRelease")
      return { ...Court.dribble(props), name: "ballSport" };
    const { beats, recovery, operands } = props.beats === undefined
      ? teamStroke(props)
      : { ...props, operands: props.arms.map((arm) => Reach.arm(arm)) };
    const stroke: IAutoMovieMotionHumanOperand<string>[] = [...operands];
    const releases = "prop" in props && props.prop !== undefined;
    if (releases) {
      const at: IAutoMovieMotionFrameTarget = {
        type: "world",
        transform: { position: props.at, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      };
      const target: IAutoMovieMotionFrameTarget = props.kind === "bouncePass"
        ? { type: "proportional", of: at, y: { radii: { [props.prop]: 1 } } }
        : at;
      stroke.push(
        Custody.prepareLaunch({
          prop: props.prop,
          sides: props.kind === "handballThrow"
            ? [props.hand]
            : ["left", "right"],
          holding: true,
          time: "stroke",
          aim: props.flightDuration === undefined
            ? {
                type: "angle",
                target,
                elevation: ("elevation" in props ? props.elevation : undefined) ?? THROW_IN_ELEVATION,
              }
            : {
                type: "target",
                target,
                duration: props.flightDuration,
                tolerance: 0,
              },
        }),
      );
    }
    const instants = [
      "ready",
      "strokeStart",
      "stroke",
      "strokeEnd",
      "relax",
    ] as const;
    return {
      name: "ballSport",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "support", name: "stance" },
        parts: stroke.length ? [{ type: "inputs", name: "arms", over: ["base"], chained: true }] : [],
        policy: { family: "ballSport", decisive: "stroke" },
      },
      binding: {
        timing: {
          phases: [
            { name: "prepare", length: beats.ready.seconds, event: false },
            { name: "ready", length: beats.strokeStart.seconds },
            { name: "strokeStart", length: beats.stroke.seconds },
            { name: "stroke", length: beats.strokeEnd.seconds },
            { name: "strokeEnd", length: beats.relax.seconds },
            { name: "relax", length: recovery },
          ],
          ...(releases ? { names: { stroke: "release" } } : {}),
          ...("manner" in props && props.manner !== undefined ? { manner: props.manner } : {}),
        },
        ...(props.kind === "dribble" ? {
          cycle: { first: "strokeStart", last: "stroke", count: props.count, boundary: "next" },
        } : {}),
        operands: {
          stance: Base.support<string>({
            contacts: [
              { effector: { type: "foot", side: "left" } },
              { effector: { type: "foot", side: "right" } },
            ],
            keys: [
              ...instants.map((time) => ({ time, posture: beats[time].posture })),
              { time: "end", posture: "entered" },
            ],
            ends: "standing",
          }),
        },
        ...(stroke.length ? { groups: { arms: stroke } } : {}),
      },
    };
  }

  /** Aim along a live frame or toward a fixed world point. Omission keeps the actor's heading. */
  export type ILine = IAutoMovieMotionFrameTarget | {
    kind: "point"; at: IAutoMovieVector3; frame: "world";
  };
  /** The striking point's motion, independent of the ball's outgoing velocity. */
  export interface IDelivery {
    /** Speed of the instep or racket face at contact in metres per second. */
    contactSpeed: number;
    /** Positive travel beyond contact in metres before the recovery. */
    follow: number;
  }

  /** How the leg goes through a kicked ball. */
  export interface IKickSwing {
    /**
     * Where the instep is at the end of the backswing: ahead of the hip joint of its leg,
     * behind it where negative, and up from it, in shares of the performer's own lengths.
     */
    back: Readonly<Record<"ahead" | "up", IAutoMovieMotionFrameTargetProportional.IDistance["shares"]>>;

    /**
     * Seconds from the end of the backswing to the ball. The foot covers about a leg's length
     * in them, so a slow kick needs more of them than a hard one.
     */
    seconds: number;
    /** The unit direction the instep drives on in, in the frame that `facing` states. */
    through: IAutoMovieVector3;
    /** Where the struck place's +Y and +Z point in the axes of the ball's way out. */
    facing: { y: IAutoMovieVector3; z: IAutoMovieVector3 };
  }

  type Aimed<T> = Omit<T, "target"> & { target?: ILine };

  /**
   * A hard instep kick that rises halfway up after a level instep. The leg is drawn
   * back until its hip is extended by 29 degrees, as Kellis and Katis (2007), J Sports
   * Sci Med 6:154, review it, over a knee folded by 80, which the author chose. The
   * downswing's seconds are Wesson's (2002), cited in Kapidžić et al. (2014), J Hum
   * Kinet 42:81. The directions are values the author chose.
   */
  export const INSTEP_KICK = {
    // The thigh 29 degrees behind the vertical and the shank 109 degrees.
    back: { ahead: { thigh: -0.48, shank: -0.95 }, up: { thigh: -0.87, shank: 0.33 } },
    seconds: 0.1,
    through: { x: 0, y: -Math.SQRT1_2, z: Math.SQRT1_2 },
    facing: { y: { x: 0, y: -1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
  } as const satisfies IKickSwing;

  /** Strike with the instep at the authored contact speed. */
  export function kickBall(
    props: Aimed<IAutoMovieMotionHumanKickBall.IParams> & IDelivery & {
      foot: AutoMovieHumanSide;
      /** The downswing and the way through the ball. {@link INSTEP_KICK} when absent. */
      swing?: IKickSwing;
    },
  ): IAutoMovieMotionHumanPlay {
    const { foot, swing = INSTEP_KICK } = props;
    return ballContact("kickBall", props, {
      phases: [
        { name: "ready", length: props.backswing },
        { name: "strokeStart", length: swing.seconds },
        { name: "stroke", length: props.followThrough },
        { name: "strokeEnd", length: props.recovery },
      ],
      names: { strokeEnd: "relax" },
      ...(props.manner === undefined ? {} : { manner: props.manner }),
    }, {
      start: "start",
      windupTime: "strokeStart",
      windup: { target: fightPlaces.byHip(foot, swing.back) },
      // The knee folds ahead of the leg.
      bend: Bend.toward(fightPlaces.byHip(foot, { ahead: { thigh: 1 } })),
      limb: foot === "left" ? "leftLeg" : "rightLeg",
      effector: { type: "foot", side: foot, point: "instep" },
      speed: props.contactSpeed,
      follow: props.follow,
      through: swing.through,
      throughTime: "strokeEnd",
    }, undefined, swing.facing);
  }

  /** Drive the forehead to the back of the sphere while the feet stay planted. */
  export function header(
    props: Aimed<IAutoMovieMotionHumanHeader.IParams>,
  ): IAutoMovieMotionHumanPlay {
    return ballContact(
      "header",
      props,
      {
        phases: [
          { name: "ready", length: props.impact, fixed: true },
          { name: "stroke", length: props.recovery },
        ],
        names: { end: "relax" },
        ...(props.manner === undefined ? {} : { manner: props.manner }),
      },
      { start: "ready", effector: { type: "head", point: "forehead" } },
    );
  }

  /** Seconds of a racket's swing on the two sides of the ball. */
  export interface IRacketSwing {
    /** The forward swing up to the ball. */
    forward: number;
    /** From the ball to the end of the follow-through. */
    through: number;
  }

  /** The forehand of Landlinger et al. (2010), J Sports Sci Med 9:643, Tables 1–2. */
  export const FOREHAND_SWING = {
    forward: 0.26,
    through: 0.065,
  } as const satisfies IRacketSwing;

  /** Meet the ball at the authored impact second with the held racket face. */
  export function forehand(
    props: Aimed<IAutoMovieMotionHumanForehand.IParams> & IDelivery & {
      hand: AutoMovieHumanSide;
      /** The seconds of the swing around the ball. {@link FOREHAND_SWING} when absent. */
      swing?: IRacketSwing;
    },
  ): IAutoMovieMotionHumanPlay {
    const { forward, through } = props.swing ?? FOREHAND_SWING;
    const swing = {
      type: "split",
      of: props.impact,
      lead: forward,
      exact: true,
    } as const;
    return ballContact(
      "forehand",
      props,
      {
        phases: [
          { name: "ready", length: { ...swing, take: "rest" }, fixed: true },
          {
            name: "strokeStart",
            length: { ...swing, take: "lead" },
            fixed: true,
          },
          { name: "stroke", length: through, fixed: true },
          { name: "strokeEnd", length: props.recovery, fixed: true },
        ],
        names: { stroke: "contact", strokeEnd: "relax" },
      },
      {
        start: "strokeStart",
        limb: props.hand === "left" ? "leftArm" : "rightArm",
        effector: { type: "held", prop: props.tool, site: "face" },
        speed: props.contactSpeed,
        follow: props.follow,
        throughTime: "strokeEnd",
      },
      props.hand,
    );
  }

  /** Bring the sternum to the authored contact and remove the ball's incoming normal speed. */
  export function chestTrap(
    { point, ball, impact, recovery }: IAutoMovieMotionHumanChestTrap,
  ): IAutoMovieMotionHumanPlay {
    return {
      name: "chestTrap",
      law: {
        type: "human",
        timing: { type: "input" },
        base: Base.enteredStanding(),
        parts: [{ type: "inputs", name: "trap", over: ["base"], chained: true }],
        policy: { decisive: "trap" },
      },
      binding: {
        timing: {
          phases: [
            { name: "prepare", length: impact, fixed: true },
            { name: "trap", length: recovery, fixed: true },
          ],
          names: { end: "relax" },
        },
        groups: {
          trap: [
            Trunk.lean({
              start: "start",
              end: "end",
              rise: { start: "start", end: "trap" },
              fall: { start: "trap", end: "end" },
              within: [
                {
                  effector: { type: "chest" },
                  target: {
                    type: "world",
                    transform: {
                      position: point,
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                    },
                  },
                },
              ],
            }),
            Custody.strike({
              prop: ball,
              time: "trap",
              effector: { type: "chest" },
              contact: "sphere",
              aim: { type: "deflect", restitution: 0 },
            }),
          ],
        },
      },
    };
  }

  /** Keep the opposite sole planted while the thigh receives the descending ball. */
  export function thighTrap(
    props: IAutoMovieMotionHumanThighTrap,
  ): IAutoMovieMotionHumanPlay {
    const { side, ball, share, gather, lift, receive, lower, settle } = props;
    const left = side === "left";
    return {
      name: "thighTrap",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [
          {
            type: "input",
            name: "ball",
            operation: "custodyStrike",
            over: ["base"],
          },
        ],
        policy: { decisive: "trap" },
      },
      binding: {
        timing: {
          phases: [
            { name: "gather", length: gather.seconds, fixed: true },
            { name: "lift", length: lift.seconds, fixed: true },
            { name: "receive", length: receive.seconds, fixed: true },
            { name: "trap", length: lower.seconds, fixed: true },
            { name: "settle", length: settle.seconds, fixed: true },
          ],
        },
        operands: {
          stance: Base.support<string>({
            contacts: [
              { effector: { type: "foot", side: left ? "right" : "left" } },
              { effector: { type: "foot", side }, end: "lift" },
              {
                effector: { type: "foot", side },
                start: "settle",
                target: { type: "site", site: left ? "soleLeft" : "soleRight" },
              },
            ],
            keys: [
              { time: "lift", posture: gather.posture },
              { time: "receive", posture: lift.posture },
              { time: "trap", posture: receive.posture },
              { time: "settle", posture: lower.posture },
              { time: "end", posture: settle.posture },
            ],
            ends: "standing",
          }),
          ball: Custody.strike({
            prop: ball,
            time: "trap",
            contact: "sphere",
            effector: {
              type: "segment",
              link: left ? "leftUpperLeg" : "rightUpperLeg",
              face: "front",
              share,
            },
            aim: { type: "deflect", restitution: 0 },
          }),
        },
      },
    };
  }

  /** Turn a quarter about the forward axis and slide on the side that reaches the ground. */
  export function goalkeeperDive(
    props: IAutoMovieMotionHumanDive.IGoalkeeperDive,
  ): IAutoMovieMotionHumanPlay {
    const left = props.side === "left";
    return groundArrival(
      "goalkeeperDive",
      props,
      left ? "leftSide" : "rightSide",
      {
        axis: "sagittal",
        somersaults: left ? 0.25 : -0.25,
      },
    );
  }

  /** Pitch backwards and turn the selected hip down about the body's long axis. */
  export function slidingTackle(
    props: IAutoMovieMotionHumanDive.ISlidingTackle,
  ): IAutoMovieMotionHumanPlay {
    const left = props.side === "left";
    return groundArrival(
      "slidingTackle",
      props,
      left ? "leftHip" : "rightHip",
      {
        axis: "transverse",
        somersaults: "hipFirst",
        twists: left ? props.lean : -props.lean,
      },
    );
  }

  /** Explicit order and swing clearance of the steps into an address. */
  export interface IAddressLead {
    first: AutoMovieHumanSide;
    hand: AutoMovieHumanSide;
    lift: number;
  }

  /** A two-step address or the gather into a two-foot split. */
  export type IRacket =
    | (IAutoMovieMotionHumanRacket.IPosition & IAddressLead)
    | (IAutoMovieMotionHumanRacket.ISplit & { hand: AutoMovieHumanSide })
    | ICourtStroke
    | IRacketStroke;

  /** A named stroke that brings its own footwork, swing and pace. */
  export interface ICourtStroke extends courtStroke.IProps {
    marks?: never;
  }

  /**
   * Address the tool, split onto both feet or play a named racket stroke.
   *
   * A stroke is set at `ready`, goes forward from `strokeStart`, meets the ball at `stroke`,
   * ends its follow-through at `strokeEnd` and leaves it at `relax`. The kind brings the
   * whole stroke: where the ball is met, the way of the racket, the turn of the shoulders,
   * the bend of the knees and the step. Marks of the author's own replace all of it.
   *
   * @param props The position, the split or the stroke, with the hand and the racket.
   * @returns The action. A stroke is decided at `stroke`.
   */
  export function racket(props: IRacket): IAutoMovieMotionHumanPlay {
    if ("address" in props) return address("racket", props, props.implement);
    if (props.kind === "splitStep") return splitStep(props);
    return props.marks === undefined ? courtStroke(props) : racketStroke(props);
  }

  /** Footwork and exact contact marks of the author's own for a court stroke. */
  export interface IRacketStroke extends Omit<
    IAutoMovieMotionHumanRacket.IStroke,
    "contactAt"
  > {
    hand: AutoMovieHumanSide;
    stance: Omit<IAutoMovieMotionHumanBase.ISupport<string>, "phases">;
    /** The order includes takeoff and landing on a flying stroke. */
    phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[];
    /** Frames of the face, or of the rehearsing grip when no racket is held. */
    marks: Readonly<Record<"ready" | "strokeStart" | "stroke" | "strokeEnd", IAutoMovieMotionFrameTarget>>;
  }

  /** Each runner names the actual passing hand and the same meeting second. */
  export type IRelay = IAutoMovieMotionHumanRelayPass.IParams & {
    hand: AutoMovieHumanSide;
    /** Seconds or steady pace to extend the passing hand. Omit for the performer's `style.transport`. */
    approach?: IAutoMovieMotionHumanReachTiming;
    /** Seconds or steady pace to return the hand after the pass. Omit to match `approach`. */
    back?: IAutoMovieMotionHumanReachTiming;
    /** Seconds both runners allow for the exchange after the pass instant. */
    hold: number;
    /** Authored live approach reaction delay in seconds when tracking the outgoing partner. */
    delay?: number;
  };

  /** The outgoing palm faces back with fingers down. The incoming runner follows it live. */
  export function relayPass(props: IRelay): IAutoMovieMotionHumanPlay {
    const { hand: side, partner, time, zone } = props;
    const receiving = props.role === "outgoing";
    const other = props.role === "outgoing" ? side : props.partnerHand;
    const palm = other === "left" ? "palmLeft" : "palmRight";
    const target: IAutoMovieMotionFrameTarget = receiving
      ? {
          type: "proportional",
          of: { type: "root" },
          x: { metres: props.palm.x },
          y: { shares: { hipHeight: 1 }, metres: props.palm.y },
          z: { metres: props.palm.z },
          facing: { y: { x: 0, y: 0, z: -1 }, z: { x: 0, y: -1, z: 0 } },
        }
      : { type: "site", entity: partner, site: palm };
    const effector: IAutoMovieMotionHumanEffector =
      !receiving && props.baton !== undefined && props.end !== undefined
        ? { type: "held", prop: props.baton, site: props.end }
        : { type: "hand", side, surface: receiving ? "palm" : "fist" };
    const baseTravel = {
      type: "transport" as const,
      reach: {
        type: "effector" as const,
        limb: side === "left" ? "leftArm" as const : "rightArm" as const,
        side,
        target,
        effector,
      },
    };
    const travel: IAutoMovieMotionHumanPhases.Length = reachLength(
      props.approach,
      baseTravel,
    );
    const backTravel: IAutoMovieMotionHumanPhases.Length =
      props.back === undefined ? travel : reachLength(props.back, baseTravel);
    const pass: IAutoMovieMotionHumanOperand<string>[] = [
      Reach.arm({
        side,
        start: "reach",
        back: "end",
        recourse: [],
        ...(receiving ? { shape: "flat" } : props.baton === undefined ? { shape: "fist" } : {}),
        stages: [
          {
            type: "goal",
            start: "pass",
            end: effector.type === "held" ? "pass" : "back",
            goal: {
              effector,
              target,
              align: receiving ? "frame" : "contact",
              track: "live",
              ...(props.delay === undefined ? {} : { delay: props.delay }),
            },
          },
        ],
      }),
    ];
    if (zone !== undefined) {
      const world = (
        position: IAutoMovieVector3,
      ): IAutoMovieMotionFrameTarget => ({
        type: "world",
        transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      });
      pass.push(
        Clearance.stayBetween({
          target: !receiving && props.baton !== undefined
            ? { type: "root", entity: props.baton }
            : target,
          from: world(zone.from),
          to: world(zone.to),
          time: "pass",
        }),
      );
    }
    if (!receiving && props.baton !== undefined)
      pass.push(Custody.transfer({
        prop: props.baton, time: "pass", to: { type: "hand", subject: partner, side: other },
      }));
    return {
      name: "relayPass",
      law: {
        type: "human",
        timing: { type: "input" },
        base: Base.entered(),
        parts: [{ type: "inputs", name: "pass", over: ["base"], chained: true }],
        policy: { decisive: "pass" },
      },
      binding: {
        timing: {
          phases: [
            {
              name: "running",
              event: false,
              fixed: true,
              length: { type: "film", time, before: travel },
            },
            { name: "reach", length: travel, fixed: true },
            { name: "pass", length: props.hold, fixed: true },
            { name: "back", length: backTravel, fixed: true },
          ],
        },
        groups: { pass },
      },
    };
  }

  /** How low a fielder squats: the bend of both knees and the lean of the trunk, in degrees. */
  export interface IFieldingCrouch {
    knee: number;
    pitch: number;
  }

  function ballContact(
    name: string,
    { ball, speed, lift, target }: { ball: string; speed?: number; lift?: number; target?: ILine },
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    delivery: Pick<
      IAutoMovieMotionHumanWeapon.IStrike<string>,
      "start" | "limb" | "speed" | "follow" | "through" | "throughTime" | "bend" | "windup" | "windupTime"
    > & { effector: IAutoMovieMotionHumanEffector },
    hand?: AutoMovieHumanSide,
    facing: { y: IAutoMovieVector3; z: IAutoMovieVector3 } = {
      y: { x: 0, y: 0, z: -1 },
      z: { x: 0, y: 1, z: 0 },
    },
  ): IAutoMovieMotionHumanPlay {
    const centre = { type: "centre", entity: ball } as const;
    const toward: IAutoMovieMotionFrameTarget | undefined =
      target === undefined || "type" in target
        ? target
        : {
            type: "world",
            transform: {
              position: target.at,
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          };
    const line: IAutoMovieMotionFrameTarget = toward === undefined
      ? {
          type: "proportional",
          of: { type: "root" },
          axes: "heading",
          x: { from: centre },
          y: { from: centre },
          z: { from: centre },
        }
      : { type: "proportional", of: centre, axes: "world", toward };
    const hit: IAutoMovieMotionHumanOperand<string>[] = [
      Weapon.strike({
        ...delivery,
        time: "stroke",
        end: "end",
        tracking: "live",
        outcome: { type: "land" },
        target: {
          type: "proportional",
          of: line,
          z: { radii: { [ball]: -1 } },
          facing,
        },
      }),
    ];
    if (speed !== undefined)
      hit.push(Custody.strike({
        prop: ball, effector: delivery.effector, time: "stroke", contact: "sphere",
        ...(hand === undefined ? {} : { hand }),
        aim: { type: "velocity", frame: line, velocity: { x: 0, y: lift ?? 0, z: speed } },
      }));
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: Base.enteredStanding(),
        parts: [{ type: "inputs", name: "hit", over: ["base"], chained: true }],
        policy: { decisive: "stroke" },
      },
      binding: { timing, groups: { hit } },
    };
  }

  function groundArrival(
    name: "goalkeeperDive" | "slidingTackle",
    { feet, push, velocity, settle, friction }: IAutoMovieMotionHumanDive.IGroundArrival,
    part: "leftSide" | "rightSide" | "leftHip" | "rightHip",
    turns: IAutoMovieMotionHumanFlight.ITurns,
  ): IAutoMovieMotionHumanPlay {
    const flight = Flight.rotate({
      start: "flight",
      end: "touchdown",
      launch: velocity,
      landing: "body",
      turns,
      shape: "straight",
    });
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "flightTakeoff", name: "push" },
        parts: [
          { type: "inputs", name: "arrival", over: ["base"], chained: true },
        ],
        policy: { decisive: "touchdown" },
      },
      binding: {
        timing: {
          phases: [
            { name: "push", length: push, event: false, fixed: true },
            {
              name: "flight",
              length: { type: "operation", operation: flight },
              fixed: true,
            },
            { name: "touchdown", length: settle, fixed: true },
          ],
        },
        operands: {
          push: Flight.takeoff({
            start: "start",
            time: "flight",
            feet,
            launch: velocity,
          }),
        },
        groups: {
          arrival: [
            flight,
            Base.slide({
              part,
              approach: "flight",
              start: "touchdown",
              end: "end",
              friction,
            }),
          ],
        },
      },
    };
  }

  function address(
    name: "racket" | "baseball",
    props: (IAutoMovieMotionHumanRacket.IPosition | IAutoMovieMotionHumanBaseball.IBattingStance) & IAddressLead,
    implement?: string,
  ): IAutoMovieMotionHumanPlay {
    const { address: stance, first, hand, manner, lift } = props;
    const other = first === "left" ? "right" : "left";
    const { step, feet, lean, tool, hands } = stance;
    const hold = props.hold ?? 0;
    const phases: IAutoMovieMotionHumanPhases.IPhase<string>[] = [
      { name: "stepStart", length: step[0], fixed: true },
      { name: "plant", length: step[1], fixed: true },
    ];
    const arms: IAutoMovieMotionHumanOperand<string>[] = [];
    if (lean !== undefined)
      arms.push(Trunk.bow({
        angle: lean, start: "start", end: "end",
        rise: { start: "start", end: "ready" }, fall: { start: "relax", end: "end" },
      }));
    if (tool !== undefined && implement !== undefined) {
      const path: IAutoMovieMotionHumanCustody.IKey<string>[] = [
        { time: "ready", pose: tool.pose },
      ];
      if (tool.waggle !== undefined) {
        const { seconds, pose } = tool.waggle;
        for (
          const [start, away, back] of
          [
            ["ready", "away1", "back1"],
            ["back1", "away2", "back2"],
          ] as const
        ) {
          phases.push(
            { name: start, length: seconds, fixed: true },
            { name: away, length: seconds, fixed: true },
          );
          path.push({ time: away, pose }, { time: back, pose: tool.pose });
        }
      }
      path.push({ time: "end", pose: tool.pose });
      arms.push(
        Custody.move({
          prop: implement,
          lead: hand,
          frame: tool.frame,
          path,
          support: {
            side: hand === "left" ? "right" : "left",
            site: tool.support,
            freedom: tool.freedom,
            start: "ready",
          },
        }),
      );
    } else if (hands !== undefined)
      for (const side of ["left", "right"] as const)
        arms.push(Reach.arm({
          side, shape: "fist", stages: [{
            type: "goal", start: "ready", end: "end",
            goal: { effector: { type: "hand", side, surface: "grip" }, target: hands[side], align: "frame" },
          }],
        }));
    phases.push(
      {
        name: tool?.waggle === undefined ? "ready" : "back2",
        length: hold,
        fixed: true,
        still: true,
      },
      { name: "relax", length: stance.recovery, fixed: true },
    );
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "feet", operation: "support" },
        parts: [
          { type: "inputs", name: "address", over: ["base"], chained: true },
        ],
        policy: { decisive: "ready" },
      },
      binding: {
        timing: { phases, ...(manner === undefined ? {} : { manner }) },
        operands: {
          feet: Base.support<string>({
            contacts: [
              { effector: { type: "foot", side: other }, end: "plant" },
              {
                effector: { type: "foot", side: first },
                start: "plant",
                target: feet[first],
                lift,
              },
              {
                effector: { type: "foot", side: other },
                start: "ready",
                target: feet[other],
                lift,
              },
            ],
            ends: "standing",
          }),
        },
        groups: { address: arms },
      },
    };
  }

  function splitStep(
    props: IAutoMovieMotionHumanRacket.ISplit & { hand: AutoMovieHumanSide },
  ): IAutoMovieMotionHumanPlay {
    const { feet, dip, takeoff, flight, absorb, settle } = props.split;
    const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
    const hands = props.implement === undefined
      ? []
      : [
          Custody.prepareCarry({
            prop: props.implement,
            sides: [props.hand],
            start: "start",
            end: "end",
          }),
        ];
    return {
      name: "racket",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "support", name: "hop" },
        parts: hands.length
          ? [{ type: "inputs", name: "racket", over: ["base"] }]
          : [],
        policy: { decisive: "landing" },
      },
      binding: {
        timing: {
          phases: [
            { name: "dip", length: dip.seconds },
            { name: "push", length: takeoff.seconds },
            { name: "takeoff", length: flight.seconds, fixed: true },
            { name: "landing", length: absorb.seconds },
            { name: "absorb", length: settle.seconds },
            { name: "ready", length: props.hold ?? 0, still: true },
          ],
          ...(props.manner === undefined ? {} : { manner: props.manner }),
        },
        operands: {
          hop: Base.support<string>({
            contacts: sides.flatMap(
              (side): IAutoMovieMotionHumanBase.ISupportContact<string>[] => [
                { effector: { type: "foot", side }, end: "takeoff" },
                {
                  effector: { type: "foot", side },
                  start: "landing",
                  target: feet[side],
                },
              ],
            ),
            flights: [{ start: "takeoff", end: "landing" }],
            keys: [
              { time: "push", posture: dip.posture },
              { time: "takeoff", posture: takeoff.posture },
              { time: "landing", posture: flight.posture },
              { time: "absorb", posture: absorb.posture },
              { time: "ready", posture: settle.posture },
            ],
            ends: "standing",
          }),
        },
        ...(hands.length ? { groups: { racket: hands } } : {}),
      },
    };
  }

  function racketStroke(props: IRacketStroke): IAutoMovieMotionHumanPlay {
    const { hand: side, implement, marks, manner } = props;
    const effector: IAutoMovieMotionHumanEffector = implement === undefined
      ? { type: "hand", side, surface: "palm" }
      : { type: "held", prop: implement, site: "face" };
    const times = ["ready", "strokeStart", "stroke", "strokeEnd"] as const;
    return {
      name: "racket",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "support", name: "steps" },
        parts: [
          {
            type: "input",
            operation: "reachArm",
            name: "swing",
            over: ["base"],
          },
        ],
        policy: { decisive: "stroke", family: props.kind },
      },
      binding: {
        timing: {
          phases: props.phases,
          ...(manner === undefined ? {} : { manner }),
        },
        operands: {
          steps: Base.support<string>(props.stance),
          swing: Reach.arm<string>({
            side,
            back: "end",
            ...(implement === undefined ? { shape: "fist" } : {}),
            stages: times.map((start) => ({
              type: "goal",
              start,
              ...(start === "strokeEnd" ? { end: "relax" } : { end: start }),
              goal: {
                effector,
                target: marks[start],
                align: "frame",
                track: "live",
                ...(implement === undefined ? { freedom: { type: "slab" as const, normal: { x: 0, y: 1, z: 0 } } } : {}),
              },
            })),
          }),
        },
      },
    };
  }

  /**
   * The two squats of the field: a catcher's full one on raised heels and an infielder's
   * parallel one on flat heels. The knees are Escamilla's (2001), and the trunks those of
   * Endo, Miura and Sakamoto (2020) and of Kasahara et al. (2024).
   */
  export const FIELDING_CROUCHES = {
    catcherCrouch: { knee: 150, pitch: 32.9 },
    groundBall: { knee: 100, pitch: 34.7 },
  } as const satisfies Record<"catcherCrouch" | "groundBall", IFieldingCrouch>;

  /** A supplied address, or the descent into a fielding position. */
  export type IBaseball =
    | (IAutoMovieMotionHumanBaseball.IBattingStance & IAddressLead)
    | ((
      | IAutoMovieMotionHumanBaseball.ICatcherCrouch
      | (Omit<IAutoMovieMotionHumanBaseball.IGroundBall, "grounder"> & (
          | { grounder: Throwing.IGrounder["grounder"] }
          | { grounder?: never; diameter: number }
        ))
    ) & {
      throwing: AutoMovieHumanSide;
      /** Seconds down into the position. */
      set: number;
      /** The squat; that of the position in {@link FIELDING_CROUCHES} when absent. */
      crouch?: IFieldingCrouch;
    });

  /** Keep the glove opposite the throwing hand and the stance down until relax. */
  export function baseball(props: IBaseball): IAutoMovieMotionHumanPlay {
    if (props.kind === "battingStance")
      return address("baseball", props, props.bat);
    const { throwing, set, hold, relax = set, manner } = props;
    const side = throwing === "left" ? "right" : "left";
    const catcher = props.kind === "catcherCrouch";
    const { knee, pitch } = props.crouch ?? FIELDING_CROUCHES[props.kind];
    if (!catcher && props.grounder !== undefined)
      return {
        ...Throwing.fieldGrounder({ side, set, hold, relax, knee, pitch, grounder: props.grounder }),
        name: "baseball",
      };
    const glove: IAutoMovieMotionFrameTarget = catcher
      ? {
          type: "proportional",
          of: { type: "root" },
          x: { metres: props.glove.x },
          y: { shares: { hipHeight: 1 }, metres: props.glove.y },
          z: { metres: props.glove.z },
          facing: { y: { x: 0, y: 0, z: 1 }, z: { x: 0, y: 1, z: 0 } },
        }
      : { type: "place", name: "floor" };
    const cover: IAutoMovieMotionFrameTarget = catcher
      ? {
          type: "place",
          name: "restSite",
          site: throwing === "left" ? "gripLeft" : "gripRight",
          carrier: `${throwing}Shoulder`,
        }
      : {
          type: "proportional",
          of: { type: "site", site: side === "left" ? "palmLeft" : "palmRight" },
          axes: "world",
          y: { metres: props.diameter },
        };
    const end = relax === 0 ? "end" : "relax";
    return {
      name: "baseball",
      law: {
        type: "human",
        timing: { type: "input" },
        base: Base.enteredStanding(),
        parts: [
          { type: "inputs", name: "field", over: ["base"], chained: true },
        ],
        policy: { decisive: "ready" },
      },
      binding: {
        timing: {
          phases: [
            { name: "set", length: set },
            { name: "ready", length: hold, still: true },
            ...(relax === 0 ? [] : [{ name: "relax", length: relax }]),
          ],
          ...(relax === 0 ? { names: { end: "relax" } } : {}),
          ...(manner === undefined ? {} : { manner }),
        },
        groups: {
          field: [
            Trunk.crouch({
              start: "start",
              end: "end",
              rise: { start: "start", end: "ready" },
              fall: relax === 0 ? 0 : { start: "relax", end: "end" },
              depth: {
                type: "knee",
                degrees: knee,
                heels: catcher ? "up" : "flat",
              },
              pitch,
            }),
            Reach.arm({
              side,
              shape: "flat",
              ...(relax === 0 ? {} : { back: "end" }),
              stages: [
                {
                  type: "goal",
                  start: "ready",
                  end,
                  goal: {
                    effector: {
                      type: "hand",
                      side,
                      surface: catcher ? "palm" : "middleTip",
                    },
                    target: glove,
                    align: catcher ? "frame" : "contact",
                    track: "frozen",
                  },
                },
              ],
            }),
            Reach.arm({
              side: throwing,
              shape: catcher ? "fist" : "flat",
              ...(relax === 0 ? {} : { back: "end" }),
              stages: [
                {
                  type: "goal",
                  start: "ready",
                  end,
                  goal: {
                    effector: {
                      type: "hand",
                      side: throwing,
                      surface: catcher ? "grip" : "palm",
                    },
                    target: cover,
                    align: catcher ? "frame" : "contact",
                    track: "live",
                  },
                },
              ],
            }),
          ],
        },
      },
    };
  }
}

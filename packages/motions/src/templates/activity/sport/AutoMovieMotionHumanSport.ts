import type {
  AutoMovieHumanSide,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanChestTrap,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieMotionHumanDive,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanForehand,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHeader,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRacket,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRelayPass,
  IAutoMovieMotionHumanThighTrap,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { playBallSport } from "../../../internal/ball-sport/playBallSport";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight as Flight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanTrunk as Trunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { playBaseballPosition } from "../../../internal/baseball/playBaseballPosition";
import { AutoMovieMotionHumanClearance as Clearance } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanClearance";
import { AutoMovieMotionHumanGrip as Grip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { playCourtStroke } from "../../../internal/racket-stroke/playCourtStroke";
import { playImplementAddress } from "../../../internal/racket-stroke/playImplementAddress";
import { playImplementHit } from "../../../internal/racket-stroke/playImplementHit";
import { playSplitStep } from "../../../internal/racket-stroke/playSplitStep";
import { AutoMovieMotionHumanReach as Reach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanWeapon as Weapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanCrossing } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanCrossing";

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

  /** Pivot on each stated heel and ball mark before the free sole returns. */
  export function hammerTurn({ pivot, windup, turns, recovery, implement, release }: IHammer): Play {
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
        { effector: { type: "foot", side: pivot, point: "heel" },
          kind: "pivot", target: turn.heel.target, start: heel, end: ball },
        { effector: { type: "foot", side: pivot, point: "ball" },
          kind: "pivot", target: turn.ball.target, start: ball, end: plant },
        { effector: { type: "foot", side: pivot }, start: plant, ...until },
        { effector: { type: "foot", side: free }, target: turn.plant.target, start: plant, ...until },
      );
    });
    phases.push({ name: finish, length: recovery.seconds, fixed: true });
    keys.push({ time: "end", posture: recovery.posture });
    if (release) names[finish] = "release";
    const arms: IAutoMovieMotionHumanOperand<string>[] = [];
    if (implement !== undefined) {
      const { hand, prop, support, freedom } = implement;
      const side = hand === "left" ? "right" : "left";
      arms.push(
        Custody.prepareCarry({ prop, sides: [hand], start: "start", end: release ? finish : "end" }),
        Grip.on({
          target: { type: "site", entity: prop, site: support }, side, freedom, time: "heel",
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
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "feet", operation: "support" },
        parts: arms.length === 0 ? [] : [{ type: "inputs", name: "arms", over: ["base"], chained: true }],
        policy: { decisive: release ? "release" : finish },
      },
      binding: {
        timing: { phases, names },
        operands: { feet: Base.support<string>({ contacts, keys, ends: "standing" }) },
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
  export function fosburyFlop(props: IFosburyFlop): Play {
    const { velocity, takeoffFoot, twists, arch, bar, mat, to, frequency, travel } = props;
    const flight = Flight.rotate({
      start: "flight", end: "touchdown", launch: velocity,
      land: to ?? mat, landing: "body", landingPlacement: to === undefined ? "height" : "frame",
      turns: { axis: "transverse", somersaults: -0.25, twists }, shape: arch,
    });
    return {
      name: "fosburyFlop",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "flightTakeoff", name: "push" },
        parts: [{ type: "inputs", name: "jump", over: ["base"], chained: true }],
        policy: { decisive: "touchdown" },
      },
      binding: {
        timing: {
          phases: [
            { name: "push", length: props.push, fixed: true, event: false },
            { name: "flight", length: { type: "operation", operation: flight }, fixed: true },
            { name: "touchdown", length: props.absorb, fixed: true },
          ],
        },
        operands: {
          push: Flight.takeoff({ start: "start", time: "flight", feet: takeoffFoot, launch: velocity }),
        },
        groups: {
          jump: [
            flight,
            Clearance.keep({
              start: "flight", end: "touchdown", obstacle: { type: "entity", entity: bar },
              regions: [
                "crown", "shoulderLeft", "shoulderRight", "upperBack", "lowerBack", "seat",
                "upperArmLeft", "upperArmRight", "elbowLeft", "elbowRight",
                "forearmLeft", "forearmRight", "handBackLeft", "handBackRight",
                "hipLeft", "hipRight", "thighOuterLeft", "thighOuterRight",
                "kneeLeft", "kneeRight", "calfLeft", "calfRight",
                "heelLeft", "heelRight", "soleLeft", "soleRight",
              ],
            }),
            Flight.land({
              time: "touchdown", end: "end", feet: "back",
              on: { kind: "prop", subject: mat.entity, point: mat.site, carries: false },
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
    hand?: AutoMovieHumanSide;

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

    /** Authored outgoing ball velocity in world metres per second. */
    velocity: IAutoMovieVector3;

    /** Optional forward hip hinge during the stroke in degrees. */
    lean?: number;
  }

  /**
   * Strike a real ball with a two-handed club or bat at the authored second.
   *
   * The lead hand drives the working face through the ball and the other hand
   * stays on its own grip. A full drive winds the trunk up and finishes the
   * turn. The ball leaves with the authored velocity.
   *
   * @param context The implement, the ball and the stroke.
   * @returns The stroke, decisive at `impact`.
   */
  export function implementHit(
    context: IAutoMovieMotionHumanActionContext<ImplementHit>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playImplementHit(context);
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
  export function parkourVault(props: AutoMovieMotionHumanCrossing.IVault): Play {
    const { clock, operation } = AutoMovieMotionHumanCrossing.prepareVault(props);
    return {
      name: "parkourVault",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "crossing", operation: "support" }, parts: [],
        policy: { decisive: "vaultStood" },
      },
      binding: {
        timing: { ...clock, names: { end: "vaultStood" } }, operands: { crossing: operation },
      },
    };
  }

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
  } & (
    | { on: string; legLength?: never }
    /** Greater trochanter to lateral malleolus in metres, Cavedon et al. (2019), Methods. */
    | { on?: never; legLength: number }
  ) & (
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
  export function athletics(props: ISprintStart): Play {
    const { front, landmarks: marks, line, drive, manner } = props;
    const rear = front === "left" ? "right" : "left";
    const plate = (which: "front" | "rear"): IAutoMovieMotionFrameTarget => {
      if (props.on !== undefined) return { type: "site", entity: props.on, site: which };
      const side = which === "front" ? front : rear;
      // Cavedon et al., PLOS ONE 14:e0213979, Methods, anthropometry-driven setting.
      const behind = which === "front" ? 0.6 : 0.6 + 0.45;
      return {
        type: "proportional", of: line,
        x: { from: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" } },
        z: { metres: -behind * props.legLength },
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
      { effector: { type: "foot", side: front }, target: plate("front"), start: "rearStep",
        ...(drive === undefined ? {} : { end: "end" }) },
      { effector: { type: "foot", side: rear }, target: plate("rear"), start: "onYourMarks",
        ...(drive === undefined ? {} : { end: "rearBlockOff" }) },
    ];
    for (const side of ["left", "right"] as const)
      contacts.push({
        effector: { type: "hand", side }, start: "onYourMarks",
        target: { type: "proportional", of: line, x: { shares: { shoulderHalfWidth: side === "left" ? 1 : -1 } } },
        ...(drive === undefined ? {} : { end: "release" }),
      });
    // Cavedon et al. (2019), Table 2. Use the displayed landmarks for included angles.
    const set: IAutoMovieMotionHumanBase.ISupportKey<string> = {
      time: "set", posture: props.set,
      angles: [
        { points: [marks.frontHip, marks.frontKnee, marks.frontAnkle], degrees: { type: "exact", value: 90 } },
        { points: [marks.rearHip, marks.rearKnee, marks.rearAnkle], degrees: { type: "range", minimum: 106, maximum: 128 } },
        { points: [marks.frontShoulder, marks.frontHip, marks.frontKnee], degrees: { type: "range", minimum: 37, maximum: 49 } },
      ],
      centre: {
        of: line,
        behind: {
          male: {
            key: "sprint.set.male", novice: 0.229, elite: 0.229, unit: "m",
            source: { type: "cited", citation: "Slawinski et al. (2010), set position centre behind start line, IAutoMovieMotionHumanAthletics." },
          },
          female: {
            key: "sprint.set.female", novice: 0.162, elite: 0.162, unit: "m",
            source: { type: "cited", citation: "Ciacci et al. (2017), set position centre behind start line, IAutoMovieMotionHumanAthletics." },
          },
        },
      },
    };
    const keys: IAutoMovieMotionHumanBase.ISupportKey<string>[] = [
      { time: "onYourMarks", posture: props.marks }, set,
    ];
    if (props.drive !== undefined) {
      phases.push(
        { name: "gun", length: props.reaction, fixed: true },
        { name: "release", length: props.rearOff - props.reaction },
        { name: "rearBlockOff", length: props.drive - props.rearOff },
      );
      keys.push({ ...set, time: "release" }, { time: "end", posture: props.exit });
    }
    return {
      name: "athletics",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "support", name: "blocks" },
        parts: [], policy: { decisive: "set" },
      },
      binding: {
        timing: {
          phases, names: { end: drive === undefined ? "gun" : "blockExit" },
          ...(manner === undefined ? {} : { manner }),
        },
        operands: { blocks: Base.support<string>({ contacts, keys, balance: "free" }) },
      },
    };
  }

  /**
   * Perform a team ball skill.
   *
   * `dribble`, `dig`, `set`, `ready` and `throwIn` need no ball.
   * `dribbleRelease`, `chestPass`, `bouncePass`, `setShot` and
   * `handballThrow` let a held ball go. The others are a high-hand contest
   * and the volleyball serve, spike, block, receive and set. A chest or bounce
   * pass may play over a walk or a run.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax`, with
   * the release of a thrown ball.
   *
   * @param context The skill, the ball and its target.
   * @returns The skill, decisive at its stroke or release.
   */
  export function ballSport(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playBallSport(context);
  }

  type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  /** Aim along a live frame or toward a fixed world point. Omission keeps the actor's heading. */
  export type ILine = IAutoMovieMotionFrameTarget | {
    kind: "point"; at: IAutoMovieVector3; frame: "world";
  };
  type Aimed<T> = Omit<T, "target"> & { target?: ILine };

  /** Strike with the instep at the measured peak of the forward swing. */
  export function kickBall(
    props: Aimed<IAutoMovieMotionHumanKickBall.IParams> & { foot: AutoMovieHumanSide },
  ): Play {
    return ballContact("kickBall", props, {
      phases: [
        { name: "ready", length: props.backswing },
        // Wesson (2002), cited in Kapidžić et al. (2014), J Hum Kinet 42:81.
        { name: "strokeStart", length: 0.1 },
        { name: "stroke", length: props.followThrough },
        { name: "strokeEnd", length: props.recovery },
      ],
      names: { strokeEnd: "relax" },
      ...(props.manner === undefined ? {} : { manner: props.manner }),
    }, {
      start: "strokeStart", limb: props.foot === "left" ? "leftLeg" : "rightLeg",
      effector: { type: "foot", side: props.foot, point: "instep" },
      impact: 1,
      peak: {
        key: "kickBall.instep", novice: 13.6, elite: 20.3, unit: "m/s", axis: "speed",
        source: { type: "cited", citation: "Kapidžić et al. (2014), J Hum Kinet 42:81 and Levanon and Dapena (1998), Med Sci Sports Exerc 30:917, foot speeds at ball contact." },
      },
    });
  }

  /** Drive the forehead to the back of the sphere while the feet stay planted. */
  export function header(props: Aimed<IAutoMovieMotionHumanHeader.IParams>): Play {
    return ballContact("header", props, {
      phases: [
        { name: "ready", length: props.impact, fixed: true },
        { name: "stroke", length: props.recovery },
      ],
      names: { end: "relax" },
      ...(props.manner === undefined ? {} : { manner: props.manner }),
    }, { start: "ready", effector: { type: "head", point: "forehead" } });
  }

  /** Meet the ball at the authored impact second with the held racket face. */
  export function forehand(
    props: Aimed<IAutoMovieMotionHumanForehand.IParams> & { hand: AutoMovieHumanSide },
  ): Play {
    // Landlinger et al. (2010), J Sports Sci Med 9:643, Tables 1–2.
    const swing = 0.26;
    return ballContact("forehand", props, {
      phases: [
        { name: "ready", length: props.impact - swing, fixed: true },
        { name: "strokeStart", length: swing, fixed: true },
        { name: "stroke", length: 0.065, fixed: true },
        { name: "strokeEnd", length: props.recovery, fixed: true },
      ],
      names: { stroke: "contact", strokeEnd: "relax" },
    }, {
      start: "strokeStart", limb: props.hand === "left" ? "leftArm" : "rightArm",
      effector: { type: "held", prop: props.tool, site: "face" }, impact: 1,
      peak: {
        key: "forehand.racket", novice: 31.1, elite: 33.1, unit: "m/s", axis: "speed",
        source: { type: "cited", citation: "Landlinger et al. (2010), J Sports Sci Med 9:643, Tables 1–2." },
      },
    }, props.hand);
  }

  function ballContact(
    name: string,
    { ball, speed, lift, target }: { ball: string; speed?: number; lift?: number; target?: ILine },
    timing: IAutoMovieMotionHumanPhases.ISequence<string, string>,
    delivery: Pick<IAutoMovieMotionHumanWeapon.IStrike<string>, "start" | "limb" | "peak" | "impact">
      & { effector: IAutoMovieMotionHumanEffector },
    hand?: AutoMovieHumanSide,
  ): Play {
    const centre = { type: "centre", entity: ball } as const;
    const toward: IAutoMovieMotionFrameTarget | undefined =
      target === undefined || "type" in target ? target
        : { type: "world", transform: { position: target.at, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const line: IAutoMovieMotionFrameTarget = toward === undefined
      ? { type: "proportional", of: { type: "root" }, axes: "heading",
          x: { from: centre }, y: { from: centre }, z: { from: centre } }
      : { type: "proportional", of: centre, axes: "world", toward };
    const hit: IAutoMovieMotionHumanOperand<string>[] = [
      Weapon.strike({
        ...delivery, time: "stroke", end: "end", tracking: "live", outcome: { type: "land" },
        target: {
          type: "proportional", of: line, z: { radii: { [ball]: -1 } },
          facing: { y: { x: 0, y: 0, z: -1 }, z: { x: 0, y: 1, z: 0 } },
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
        type: "human", timing: { type: "input" }, base: { type: "enteredStanding", props: {} },
        parts: [{ type: "inputs", name: "hit", over: ["base"], chained: true }],
        policy: { decisive: "stroke" },
      },
      binding: { timing, groups: { hit } },
    };
  }




  /** Bring the sternum to the authored contact and remove the ball's incoming normal speed. */
  export function chestTrap({ point, ball, impact, recovery }: IAutoMovieMotionHumanChestTrap): Play {
    return {
      name: "chestTrap",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "enteredStanding", props: {} },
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
              start: "start", end: "end",
              rise: { start: "start", end: "trap" }, fall: { start: "trap", end: "end" },
              within: [{
                effector: { type: "chest" },
                target: { type: "world", transform: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
              }],
            }),
            Custody.strike({
              prop: ball, time: "trap", effector: { type: "chest" },
              contact: "sphere", aim: { type: "deflect", restitution: 0 },
            }),
          ],
        },
      },
    };
  }

  /** Keep the opposite sole planted while the thigh receives the descending ball. */
  export function thighTrap(props: IAutoMovieMotionHumanThighTrap): Play {
    const { side, ball, share, gather, lift, receive, lower, settle } = props;
    const left = side === "left";
    return {
      name: "thighTrap",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [{ type: "input", name: "ball", operation: "custodyStrike", over: ["base"] }],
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
              { effector: { type: "foot", side }, start: "settle",
                target: { type: "site", site: left ? "soleLeft" : "soleRight" } },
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
            prop: ball, time: "trap", contact: "sphere",
            effector: { type: "segment", link: left ? "leftUpperLeg" : "rightUpperLeg", face: "front", share },
            aim: { type: "deflect", restitution: 0 },
          }),
        },
      },
    };
  }

  /** Turn a quarter about the forward axis and slide on the side that reaches the ground. */
  export function goalkeeperDive(props: IAutoMovieMotionHumanDive.IGoalkeeperDive): Play {
    const left = props.side === "left";
    return groundArrival("goalkeeperDive", props, left ? "leftSide" : "rightSide", {
      axis: "sagittal", somersaults: left ? 0.25 : -0.25,
    });
  }

  /** Pitch backwards and turn the selected hip down about the body's long axis. */
  export function slidingTackle(props: IAutoMovieMotionHumanDive.ISlidingTackle): Play {
    const left = props.side === "left";
    return groundArrival("slidingTackle", props, left ? "leftHip" : "rightHip", {
      axis: "transverse", somersaults: "hipFirst", twists: left ? props.lean : -props.lean,
    });
  }

  function groundArrival(
    name: "goalkeeperDive" | "slidingTackle",
    { feet, push, velocity, settle, friction }: IAutoMovieMotionHumanDive.IGroundArrival,
    part: "leftSide" | "rightSide" | "leftHip" | "rightHip",
    turns: IAutoMovieMotionHumanFlight.ITurns,
  ): Play {
    const flight = Flight.rotate({
      start: "flight", end: "touchdown", launch: velocity,
      landing: "body", turns, shape: "straight",
    });
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "flightTakeoff", name: "push" },
        parts: [{ type: "inputs", name: "arrival", over: ["base"], chained: true }],
        policy: { decisive: "touchdown" },
      },
      binding: {
        timing: {
          phases: [
            { name: "push", length: push, event: false, fixed: true },
            { name: "flight", length: { type: "operation", operation: flight }, fixed: true },
            { name: "touchdown", length: settle, fixed: true },
          ],
        },
        operands: {
          push: Flight.takeoff({ start: "start", time: "flight", feet, launch: velocity }),
        },
        groups: {
          arrival: [
            flight,
            Base.slide({ part, approach: "flight", start: "touchdown", end: "end", friction }),
          ],
        },
      },
    };
  }



  /**
   * Play a racket stroke, take a sporting address or hop into a split step.
   *
   * The strokes are a tennis serve, forehand, backhand or volley, a badminton
   * lunge or clear, a table-tennis topspin, a squash drive and a padel glass
   * return. The feet step to the stroke's base and the racket is drawn back,
   * swung through the contact point and recovered. A flying stroke takes off
   * and lands about the contact. The dominant hand swings when `hand` is
   * absent.
   *
   * `readyPosition` and `golfAddress` take the authored footprints and the
   * implement's authored pose. `splitStep` hops onto the wider stance.
   *
   * Events: `stepStart`, `plant`, `ready`, `strokeStart`, `stroke`,
   * `strokeEnd` and `relax`, with `takeoff` and `landing` for a flying stroke.
   *
   * @param context The stroke or address, the hand, the implement and the
   *   contact point.
   * @returns The stroke, decisive at `stroke`, the address, decisive at
   *   `ready`, or the split step, decisive at its landing.
   */
  export function racket(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const p: IAutoMovieMotionHumanRacket.IParams = context.params;
    if ("address" in p)
      return playImplementAddress(context, { ...p, family: "racket" });
    if (p.kind === "splitStep") return playSplitStep({ ...context, params: p });
    return playCourtStroke(context, { ...p, family: "racket" });
  }

  /** Each runner names the actual passing hand and the same meeting second. */
  export type IRelay = IAutoMovieMotionHumanRelayPass.IParams & {
    hand: AutoMovieHumanSide;
    /** Seconds at the handover, or the performer's handover.hold when omitted. */
    hold?: number;
  };

  /** The outgoing palm faces back with fingers down. The incoming runner follows it live. */
  export function relayPass(props: IRelay): Play {
    const { hand: side, partner, time, zone } = props;
    const receiving = props.role === "outgoing";
    const other = receiving ? side : props.partnerHand ?? side;
    const palm = other === "left" ? "palmLeft" : "palmRight";
    const target: IAutoMovieMotionFrameTarget = receiving ? {
      type: "proportional", of: { type: "root" },
      x: { metres: props.palm.x }, y: { shares: { hipHeight: 1 }, metres: props.palm.y },
      z: { metres: props.palm.z },
      facing: { y: { x: 0, y: 0, z: -1 }, z: { x: 0, y: -1, z: 0 } },
    } : { type: "site", entity: partner, site: palm };
    const effector: IAutoMovieMotionHumanEffector =
      !receiving && props.baton !== undefined && props.end !== undefined
        ? { type: "held", prop: props.baton, site: props.end }
        : { type: "hand", side, surface: receiving ? "palm" : "fist" };
    const travel: IAutoMovieMotionHumanPhases.Length = {
      type: "transport",
      reach: {
        type: "effector", limb: side === "left" ? "leftArm" : "rightArm",
        side, target, effector,
      },
    };
    const pass: IAutoMovieMotionHumanOperand<string>[] = [
      Reach.arm({
        side, start: "reach", back: "end", recourse: [],
        ...(receiving ? { shape: "flat" } : props.baton === undefined ? { shape: "fist" } : {}),
        stages: [{
          type: "goal", start: "pass", end: effector.type === "held" ? "pass" : "back",
          goal: { effector, target, align: receiving ? "frame" : "contact", track: "live" },
        }],
      }),
    ];
    if (zone !== undefined) {
      const world = (position: IAutoMovieVector3): IAutoMovieMotionFrameTarget => ({
        type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      });
      pass.push({
        type: "stayBetween",
        props: {
          target: !receiving && props.baton !== undefined ? { type: "root", entity: props.baton } : target,
          from: world(zone.from), to: world(zone.to), time: "pass",
        },
      });
    }
    if (!receiving && props.baton !== undefined)
      pass.push(Custody.transfer({
        prop: props.baton, time: "pass", to: { type: "hand", subject: partner, side: other },
      }));
    return {
      name: "relayPass",
      law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "pass", over: ["base"], chained: true }],
        policy: { decisive: "pass" },
      },
      binding: {
        timing: {
          phases: [
            { name: "running", event: false, fixed: true, length: { type: "film", time, before: travel } },
            { name: "reach", length: travel, fixed: true },
            { name: "pass", length: props.hold ?? { type: "default", key: "handover.hold" }, fixed: true },
            { name: "back", length: travel, fixed: true },
          ],
        },
        groups: { pass },
      },
    };
  }

  /**
   * Take a baseball fielding or batting position, hold it and stand again.
   *
   * - `catcherCrouch`: the deep squat on raised heels, the glove palm open
   *   toward the pitch at the authored place and the throwing fist hanging.
   * - `groundBall`: the parallel squat on flat heels, the glove's fingertips on
   *   the floor and the throwing palm over it. With `grounder`, the glove
   *   takes the rolling ball at `ready`.
   * - `battingStance`: the authored footprints and the bat's authored pose in
   *   both hands, or the authored hand frames without a bat.
   *
   * The throwing hand is the dominant one and the glove is on the other.
   *
   * Events: `set` at the start, `ready` at the position and `relax` as it
   * rises.
   *
   * @param context The position, the hold, the glove's place and the manner.
   * @returns The position, decisive at `ready`.
   */
  export function baseball(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const params: IAutoMovieMotionHumanBaseball.IParams = context.params;
    if (params.kind === "battingStance")
      return playImplementAddress(
        context,
        params.bat === undefined
          ? { ...params, family: "baseball" }
          : { ...params, family: "baseball", implement: params.bat },
      );
    return playBaseballPosition({ ...context, params });
  }
}

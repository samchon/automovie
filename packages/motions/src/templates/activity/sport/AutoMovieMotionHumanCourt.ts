import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionManner,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mirrorFacing } from "../../../internal/play/mirrorFacing";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanThrowing } from "./AutoMovieMotionHumanThrowing";

type Goal = IAutoMovieMotionHumanEffectorGoal;
type Operand = IAutoMovieMotionHumanOperand<string>;
const SIDES = ["left", "right"] as const;

/** Basketball actions with live hand targets and a shared clock for contact and flight. */
export namespace AutoMovieMotionHumanCourt {
  export type IStageCatch = IStageCatchOneHand | IStageCatchPaired;

  /** A one-hand reception using the ball's catching grip. */
  export interface IStageCatchOneHand {
    /** The action with one launch of the named ball. */
    partner: IAutoMovieMotionPerformance.IActionKey;

    /** Seconds to absorb the incoming motion and hold the ball. */
    give: number;

    /** A portable ball or rigid prop with a matching spherical one-hand grip. */
    ball: string;

    /** The free hand that catches the ball. */
    hand: AutoMovieHumanSide;

    /** Paired hands are specified by their own variant. */
    hands?: never;

    /**
     * Positive seconds after the launch, including any intervening rebound.
     *
     * @exclusiveMinimum 0
     */
    intercept: number;
  }

  /** A two-palm reception of a launched sphere. */
  export interface IStageCatchPaired extends Omit<
    IStageCatchOneHand,
    "hand" | "hands"
  > {
    /** The left and right palms that receive the ball together. */
    hands: readonly ["left", "right"];

    /** The paired reception uses both hands. */
    hand?: never;
  }

  /**
   * Catch a launched sports ball with one hand or two palms. One hand can
   * also receive a rigid prop by its round grip on a spherical collider.
   *
   * Stand with both feet planted, or play over a placed action that carries
   * the receiver and yields the catching arm and hand.
   *
   * The hand takes the ball at `contact`, and `secured` marks where the give
   * has absorbed the incoming motion. The intercept identifies the receiving
   * hands for the flight solver. A new throw can enter from `secured`.
   */
  export function stageCatch(props: IStageCatch): IAutoMovieMotionHumanPlay {
    return { ...AutoMovieMotionHumanThrowing.catchObject(props), name: "stageCatch" };
  }

  /**
   * Target the front rim arc with a hand during a dunk.
   *
   * The opening's +Z points toward the court. A lone palm meets the front
   * edge. Paired palms meet the edges 45 degrees either side, as on the
   * stock hoop. The performer's left faces the hoop's negative X. The goal
   * follows a moving rim.
   *
   * @param hoop The hoop's subject with a `rimOpening` site.
   * @param radius The radius in metres of the circle the hand targets.
   * @param side The hand to place.
   * @param hands The number of hands meeting the rim.
   * @returns The live hand goal for the selected place on the ring.
   * @see https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf
   */
  export function rimHand(
    hoop: string,
    radius: number,
    side: AutoMovieHumanSide,
    hands: 1 | 2,
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side },
      target: {
        type: "ring",
        of: { type: "site", entity: hoop, site: "rimOpening" },
        radius,
        share: hands === 1 ? 0.25 : side === "left" ? 0.375 : 0.125,
      },
      track: "live",
    };
  }


  /** Stage a planted stroke in seconds, stature shares and degrees. */
  export interface IStroke {
    prepare: number;
    attack: number;
    follow: number;
    hold: number;
    relax: number;
    depth: number;
    pitch: number;
    at: IAutoMovieVector3;
    manner?: IAutoMovieMotionManner;
  }

  /** Ball flight time starts at the stroke, independently of the preparation. */
  export interface IChestPass extends IStroke {
    prop: string;
    flightDuration: number;
    /**
     * Palm marks from the shoulder midpoint in arm lengths. X is additional
     * outward clearance beyond the ball, Y is up and Z is forward.
     */
    marks: Readonly<Record<"ready" | "stroke" | "strokeEnd", IAutoMovieVector3>>;
    /**
     * Where the left palm (+Y) and its fingers (+Z) point between the shoulders'
     * axes, mirrored for the right one. {@link PASS_PALM} when absent.
     */
    palm?: IAutoMovieMotionFrameTargetProportional.IFacing;
    /** A locomotion carrier supplies the support when passing on the move. */
    moving?: boolean;
  }

  /** Palms that press the ball from its two sides with the fingers forward. */
  export const PASS_PALM = {
    y: { x: -1, y: 0, z: 0 }, z: { x: 0, y: 0, z: 1 },
  } as const satisfies IAutoMovieMotionFrameTargetProportional.IFacing;

  /** Extend the held ball along the midline, then spread both palms after launch. */
  export function chestPass(props: IChestPass): IAutoMovieMotionHumanPlay {
    const arms: Operand[] = [];
    for (const side of SIDES) {
      const keys = props.marks;
      const facing = mirrorFacing(side, props.palm ?? PASS_PALM);
      function reach(held: boolean): Operand {
        return AutoMovieMotionHumanReach.arm({
          side, recourse: [], elbow: AutoMovieMotionHumanBend.arm(side, "hips", 1, 0),
          stages: [
            { type: "goal", goal: palm(side, keys.ready, facing, props.prop, held), start: "ready", end: "ready", touch: true },
            { type: "goal", goal: palm(side, keys.stroke, facing, props.prop, held), start: "stroke", end: "stroke", touch: true },
            { type: "goal", goal: palm(side, keys.strokeEnd, facing, props.prop, false), start: "strokeEnd", end: "relax" },
          ],
          back: "end",
        });
      }
      arms.push(
        AutoMovieMotionHumanCustody.holdsProp({ side, prop: props.prop, operation: reach(true), otherwise: reach(false) }),
        AutoMovieMotionHumanCustody.holdsProp({
          side, prop: props.prop,
          operation: AutoMovieMotionHumanHand.sequence({
            side, start: "ready", keys: [{
              time: "stroke", stop: true,
              digits: (["thumb", "index", "middle", "ring", "little"] as const).map((digit) =>
                ({ type: "pose", digit, flexion: [0, 0, 0] })),
            }],
          }),
          otherwise: AutoMovieMotionHumanHand.shape({ side, shape: "flat", start: "start" }),
        }),
      );
    }
    arms.push(AutoMovieMotionHumanCustody.prepareLaunch({
      prop: props.prop, sides: SIDES, holding: true, time: "stroke",
      aim: { type: "target", target: world(props.at), duration: props.flightDuration, tolerance: 0 },
    }));
    return stroke("chestPass", props, arms, {
      relaxed: ["stand", "ballSport", "walk"], names: { stroke: "release" },
      ...(props.moving === undefined ? {} : { moving: props.moving }),
    });
  }

  /** Shoulder-relative marks in arm lengths, with positive X outwards on either side. */
  export interface IContest extends IStroke {
    elbow: IAutoMovieVector3;
    ready: IAutoMovieVector3;
    raised: IAutoMovieVector3;
    /**
     * Where the left palm (+Y) and its fingers (+Z) point from the shoulder,
     * mirrored for the right one. {@link CONTEST_PALM} when absent.
     */
    palm?: IAutoMovieMotionFrameTargetProportional.IFacing;
  }

  /** An open palm held to the shooter with the fingers up. */
  export const CONTEST_PALM = {
    y: { x: 0, y: 0, z: 1 }, z: { x: 0, y: 1, z: 0 },
  } as const satisfies IAutoMovieMotionFrameTargetProportional.IFacing;

  /** Contest a shot with open palms above the shoulders and both feet planted. */
  export function highHandContest(props: IContest): IAutoMovieMotionHumanPlay {
    return stroke("highHandContest", props, SIDES.map((side) =>
      AutoMovieMotionHumanReach.arm({
        side, recourse: [], shape: "flat",
        elbow: {
          type: "pole",
          target: shoulderMark(side, props.elbow),
        },
        stages: [
          { type: "goal", goal: raised(side, props.ready, props.palm), start: "ready" },
          { type: "goal", goal: raised(side, props.raised, props.palm), start: "stroke", end: "relax" },
        ],
        back: "end",
      })), { relaxed: ["any"] });
  }

  /** Each release names the following recovery of the same hand. */
  export interface IDribble {
    ball: string;
    hand: AutoMovieHumanSide;
    count: number;
    period: number;
    contact: number;
    palm: IAutoMovieVector3;
    stroke: number;
  }

  /** Ride the descending ball and meet each rebound on the moving base. */
  export function dribble(props: IDribble): IAutoMovieMotionHumanPlay {
    const { hand: side, count, ball, period, contact, palm, stroke } = props;
    const pushes = Array.from({ length: count }, (_, index) => index + 1);
    const away = { type: "split", of: period, lead: contact, exact: true, take: "rest" } as const;
    function ride(lowered: number): Goal {
      return {
        effector: { type: "hand", side, surface: "palm" },
        freedom: { type: "sphere", normal: { x: 0, y: 1, z: 0 } },
        target: {
          type: "offset",
          of: {
            type: "proportional", of: { type: "root" },
            x: { metres: palm.x }, y: { shares: { hipHeight: 1 }, metres: palm.y },
            z: { metres: palm.z },
          },
          transform: { position: { x: 0, y: -lowered, z: 0 },rotation: { x: 0, y: 0, z: 1, w: 0 } },
        },
        align: "frame", track: "live",
      };
    }
    return {
      name: "dribble",
      law: {
        type: "human", timing: { type: "input" }, base: AutoMovieMotionHumanBase.entered(),
        parts: [{ type: "inputs", name: "dribble", over: ["base"], chained: true }],
        policy: {
          decisive: "release1",
          interrupts: cuts("held", ["stand", "walk", "run", "ballSport", "chestPass", "dribble"]),
        },
      },
      binding: {
        timing: { phases: [
          { name: "gather", length: away, fixed: true, event: false },
          ...pushes.flatMap((i) => [
            { name: "push" + i, length: contact, fixed: true },
            { name: "release" + i, length: away, fixed: true },
          ]),
          { name: "held", length: contact, fixed: true },
        ] },
        groups: { dribble: [
          AutoMovieMotionHumanReach.arm({
            side,
            stages: [
              ...pushes.flatMap((i) => [
                { type: "goal" as const, goal: ride(0), start: "push" + i },
                { type: "goal" as const, goal: ride(stroke), start: "release" + i },
              ]),
              { type: "goal", goal: ride(0), start: "held" },
            ],
          }),
          AutoMovieMotionHumanHand.shape({ side, shape: "flat", start: "start" }),
          ...pushes.map((i) => AutoMovieMotionHumanCustody.prepareLaunch({
            prop: ball, sides: [side], ...(i === 1 ? {} : { start: "push" + i }),
            time: "release" + i, aim: { type: "rebound", time: i === count ? "held" : "push" + (i + 1) },
          })),
        ] },
      },
    };
  }

  /** Keep the defender between the live attacker and the protected point. */
  export interface IGuard {
    opponent: string;
    protect: IAutoMovieMotionFrameTarget;
    gap: number;
    bias: number;
    reactionLag: number;
    gait: IAutoMovieMotionHumanBase.ITravel["gait"];
    armSwing: number;
    guarding: number;
    contest: number;
    recover: number;
    hand?: { side: AutoMovieHumanSide; goal: Goal };
  }

  /** Pace the opponent and turn the head toward the moving chest. */
  export function guard(props: IGuard): IAutoMovieMotionHumanPlay {
    const attacker: IAutoMovieMotionFrameTarget = { type: "root", entity: props.opponent };
    return {
      name: "guard",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "travel", name: "slide" },
        parts: [{ type: "inputs", name: "contest", over: ["base"] }],
        policy: { family: "walk" },
      },
      binding: {
        timing: { phases: [
          { name: "guarding", length: props.guarding, fixed: true, event: false },
          { name: "contest", length: props.contest, fixed: true, event: false },
          { name: "recover", length: props.recover, fixed: true, event: false },
        ] },
        operands: {
          slide: AutoMovieMotionHumanBase.travel({
            start: "start", end: "end",
            target: {
              type: "proportional", axes: "heading", toward: attacker,
              of: {
                type: "proportional", of: attacker, axes: "heading", toward: props.protect,
                x: { metres: props.bias }, z: { metres: props.gap },
              },
            },
            track: "pace", delay: props.reactionLag, facing: attacker,
            armSwing: props.armSwing, gait: props.gait,
          }),
        },
        groups: { contest: [
          AutoMovieMotionHumanLook.at({
            target: { type: "site", entity: props.opponent, site: "sternum" },
            recruit: "auto", track: "live", delay: props.reactionLag,
            start: "start", end: "end", fall: 0,
          }),
          ...(props.hand === undefined ? [] : [AutoMovieMotionHumanReach.arm({
            side: props.hand.side, shape: "flat", recourse: [],
            stages: [{ type: "goal", goal: props.hand.goal, start: "contest", end: "recover" }],
            back: "end",
          })]),
        ] },
      },
    };
  }

  /** A live hand target on each side of a stationary crouch. */
  export interface IBoxOut {
    hands: Readonly<Record<AutoMovieHumanSide, Goal>>;
    at?: IAutoMovieVector3;
    set: number;
    hold: number;
    relax: number;
    depth: number;
    pitch: number;
    manner?: IAutoMovieMotionManner;
  }

  /** Locate a moving opponent while the hands remain in the ready position. */
  export interface IReady extends IBoxOut {
    opponent?: string;
  }

  /** Seal space behind the planted player with the authored lateral arm goals. */
  export function boxOut(props: IBoxOut): IAutoMovieMotionHumanPlay {
    return stance("boxOut", props, {
      ...cuts("ready", ["rebound", "jump", "layup", "stageCatch", "ready", "walk", "run", "guard", "ballSport"]),
      ...cuts("relax", ["stand"]),
    });
  }

  /** Maintain a crouched entry when no recovery time is requested. */
  export function ready(props: IReady): IAutoMovieMotionHumanPlay {
    return stance("ready", props, cuts(0, ["any"]));
  }

  /** One jump with authored push, apex and landing. */
  export interface IJump {
    launch: IAutoMovieMotionHumanFlightCourse;
    depth: number;
    load: number;
    gather: number;
    recover: number;
    at: IAutoMovieVector3;
    manner?: IAutoMovieMotionManner;
  }

  /** The holding hand drives the ball, the other hand guides it. */
  export interface IShotArm {
    gather: Goal;
    lift: Goal;
    release: Goal;
    follow: Goal;
  }

  /** Shares of the same flight before release, through follow and until landing. */
  export interface IJumpShot extends IJump {
    prop: string;
    aim: IAutoMovieMotionHumanCustody.IAim;
    air: readonly [number, number, number];
    hands: Readonly<Record<AutoMovieHumanSide, { held: IShotArm; open: IShotArm }>>;
  }

  /** A layup can spring off one foot and carry entry velocity through flight. */
  export interface ILayup extends IJumpShot {
    feet: AutoMovieHumanSide | "both";
  }

  /** Shoot from a two-foot takeoff. */
  export function jumpShot(props: IJumpShot): IAutoMovieMotionHumanPlay {
    return shoot("jumpShot", "jumpShot", props, "both");
  }

  /** Lift the ball on the selected takeoff foot. */
  export function layup(props: ILayup): IAutoMovieMotionHumanPlay {
    return shoot("layup", "jump", props, props.feet);
  }

  /** Yield both arms to a live catch or reach toward the named ball positions. */
  export interface IRebound extends IJump {
    grab: number;
    arms: "yield" | Readonly<Record<AutoMovieHumanSide, { grab: Goal; secure: Goal }>>;
  }

  /** Jump to the rebound while keeping the landing on the same trajectory. */
  export function rebound(props: IRebound): IAutoMovieMotionHumanPlay {
    const { arms } = props;
    return jump("rebound", "rebound", props, "both", "grab", [
      ["flight", props.grab], ["grab", { after: props.grab }],
    ], arms === "yield" ? [] : SIDES.flatMap((side) => [
      AutoMovieMotionHumanReach.arm({
        side, recourse: [],
        stages: [
          { type: "goal", goal: arms[side].grab, start: "grab" },
          { type: "goal", goal: arms[side].secure, start: "touchdown" },
        ],
      }),
      AutoMovieMotionHumanHand.shape({ side, shape: "flat", start: "start" }),
    ]), arms === "yield");
  }
}

function shoot(
  name: "jumpShot" | "layup",
  family: "jumpShot" | "jump",
  props: AutoMovieMotionHumanCourt.IJumpShot,
  feet: AutoMovieHumanSide | "both",
): IAutoMovieMotionHumanPlay {
  const actions: Operand[] = [];
  for (const side of SIDES) {
    function arm(key: AutoMovieMotionHumanCourt.IShotArm, touch: boolean): Operand {
      return AutoMovieMotionHumanReach.arm({
        side, recourse: [],
        stages: [
          { type: "goal", goal: key.gather, start: "gather", ...(touch ? { touch: true as const } : {}) },
          { type: "goal", goal: key.lift, start: "flight", ...(touch ? { touch: true as const } : {}) },
          { type: "goal", goal: key.release, start: "release", ...(touch ? { touch: true as const } : {}) },
          { type: "goal", goal: key.follow, start: "follow" },
        ],
        ...(props.recover === 0 ? {} : { back: "end" }),
      });
    }
    actions.push(
      AutoMovieMotionHumanCustody.holdsProp({
        side, prop: props.prop,
        operation: arm(props.hands[side].held, true), otherwise: arm(props.hands[side].open, false),
      }),
      AutoMovieMotionHumanCustody.holdsProp({
        side, prop: props.prop,
        operation: AutoMovieMotionHumanHand.shape({ side, shape: "flat", start: "release" }),
        otherwise: AutoMovieMotionHumanHand.shape({ side, shape: "flat", start: "start" }),
      }),
    );
  }
  actions.push(AutoMovieMotionHumanCustody.prepareLaunch({
    prop: props.prop, sides: SIDES, holding: true, time: "release", aim: props.aim,
  }));
  return jump(name, family, props, feet, "release", [
    ["flight", props.air[0]], ["release", props.air[1]], ["follow", props.air[2]],
  ], actions, false);
}

function jump(
  name: "jumpShot" | "layup" | "rebound",
  family: "jumpShot" | "jump" | "rebound",
  props: AutoMovieMotionHumanCourt.IJump,
  feet: AutoMovieHumanSide | "both",
  decisive: "release" | "grab",
  air: readonly (readonly [string, number | { after: number }])[],
  actions: readonly Operand[],
  yields: boolean,
): IAutoMovieMotionHumanPlay {
  const { launch, depth, load, gather, recover, at, manner } = props;
  const flight = AutoMovieMotionHumanFlight.arc({
    start: "flight", end: "touchdown", launch, landing: "feet",
  });
  const whole = { type: "operation", operation: flight } as const;
  return {
    name,
    law: {
      type: "human", timing: { type: "input" },
      base: { type: "input", operation: "flightTakeoff", name: "push" },
      parts: [
        { type: "inputs", name: "jump", over: ["base"], chained: true, as: "body" },
        { type: "inputs", name: "arms", over: ["base", "body"], chained: true },
      ],
      policy: {
        family, decisive,
        ...(recover === 0 ? {} : {
          interrupts: cuts("touchdown", [
            "stand", "walk", "run", "ballSport", "chestPass", "dribble", "guard", "ready",
            "jump", "jumpShot", "layup", "rebound", "boxOut", "stageCatch",
          ]),
        }),
        ...(yields ? { yields: ["leftArm", "rightArm", "leftHand", "rightHand"] as const } : {}),
      },
    },
    binding: {
      timing: {
        phases: [
          { name: "load", length: load, event: false },
          { name: "gather", length: gather },
          ...air.map(([phase, share]): IAutoMovieMotionHumanPhases.IPhase => ({
            name: phase, fixed: true, event: phase !== "flight",
            length: typeof share === "number"
              ? { type: "part", of: whole, share }
              : {
                  type: "split", of: whole, exact: true, take: "rest",
                  lead: { type: "part", of: whole, share: share.after },
                },
          })),
          { name: "touchdown", length: recover, event: false },
        ],
        ...(manner === undefined ? {} : { manner }),
      },
      operands: {
        push: AutoMovieMotionHumanFlight.takeoff({
          start: "start", time: "flight", feet, launch, depth, arms: false,
        }),
      },
      groups: {
        jump: [
          flight,
          ...(recover === 0 ? [] : [AutoMovieMotionHumanFlight.land({ time: "touchdown", end: "end", feet })]),
        ],
        arms: [watch(world(at)), ...actions],
      },
    },
  };
}

function stance(
  name: "boxOut" | "ready",
  props: AutoMovieMotionHumanCourt.IReady,
  interrupts: Record<string, IAutoMovieMotionHumanInterruptRow[]>,
): IAutoMovieMotionHumanPlay {
  const { set, hold, relax, depth, pitch, hands, opponent, at, manner } = props;
  const gaze: Operand[] = opponent !== undefined
    ? [watch({ type: "site", entity: opponent, site: "sternum" }, "live")]
    : at === undefined ? [] : [watch(world(at))];
  return {
    name,
    law: {
      type: "human", timing: { type: "input" },
      base: AutoMovieMotionHumanBase.enteredStanding(),
      parts: [{ type: "inputs", name: "stance", over: ["base"], chained: true }],
      policy: {
        family: name, decisive: "ready",
        ...(gaze.length === 0 ? { yields: ["head"] as const } : {}),
        interrupts,
      },
    },
    binding: {
      timing: {
        phases: [
          { name: "set", length: set, event: false },
          { name: "ready", length: hold, still: true },
          ...(relax === 0 ? [] : [{ name: "relax", length: relax }]),
        ],
        ...(relax === 0 ? { names: { end: "relax" } } : {}),
        ...(manner === undefined ? {} : { manner }),
      },
      groups: { stance: [
        crouch(depth, pitch, relax !== 0),
        ...gaze,
        ...SIDES.map((side) => AutoMovieMotionHumanReach.arm({
          side, shape: "flat", recourse: [],
          stages: [{ type: "goal", goal: hands[side], start: "ready", end: relax === 0 ? "end" : "relax" }],
          ...(relax === 0 ? {} : { back: "end" }),
        })),
      ] },
    },
  };
}

function stroke(
  name: "chestPass" | "highHandContest",
  props: AutoMovieMotionHumanCourt.IStroke,
  arms: readonly Operand[],
  { relaxed, names, moving }: {
    /** The actions that may take over once the arms relax. */
    relaxed: readonly string[];

    /** Other names of the stroke's instants. */
    names?: Record<string, string>;

    /** Whether a locomotion carrier supplies the support. */
    moving?: boolean;
  },
): IAutoMovieMotionHumanPlay {
  const { prepare, attack, follow, hold, relax, depth, pitch, at, manner } = props;
  return {
    name,
    law: {
      type: "human", timing: { type: "input" },
      base: AutoMovieMotionHumanBase.enteredStanding(),
      parts: [{ type: "inputs", name: "stroke", over: ["base"], chained: true }],
      policy: {
        decisive: "stroke",
        interrupts: {
          ...cuts("stroke", ["stageCatch"]),
          ...cuts("relax", relaxed),
        },
      },
    },
    binding: {
      timing: {
        phases: [
          { name: "preparation", length: prepare, event: false },
          { name: "ready", length: 0, still: true },
          { name: "strokeStart", length: attack },
          { name: "stroke", length: follow },
          { name: "strokeEnd", length: hold, still: true },
          { name: "relax", length: relax },
        ],
        ...(names === undefined ? {} : { names }),
        ...(manner === undefined ? {} : { manner }),
      },
      groups: { stroke: [
        ...(moving ? [] : [crouch(depth, pitch, true)]),
        watch(world(at)),
        ...arms,
      ] },
    },
  };
}

function crouch(depth: number, pitch: number, rises: boolean): Operand {
  return AutoMovieMotionHumanTrunk.crouch({
    start: "start", end: "end",
    rise: { start: "start", end: "ready" },
    fall: rises ? { start: "relax", end: "end" } : 0,
    depth: { shares: { stature: depth } }, pitch,
  });
}

function watch(target: IAutoMovieMotionFrameTarget, track: "live" | "frozen" = "frozen"): Operand {
  return AutoMovieMotionHumanLook.at({ target, recruit: "head", track, start: "start", end: "end" });
}

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

function armLengths(share: number): IAutoMovieMotionFrameTargetProportional.IDistance {
  return { shares: { upperArm: share, forearm: share } };
}

function shoulderMark(
  side: AutoMovieHumanSide,
  mark: IAutoMovieVector3,
): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional",
    of: { type: "place", name: "shoulder", side },
    x: armLengths(side === "left" ? mark.x : -mark.x),
    y: armLengths(mark.y),
    z: armLengths(mark.z),
  };
}

function raised(
  side: AutoMovieHumanSide,
  mark: IAutoMovieVector3,
  palm: IAutoMovieMotionFrameTargetProportional.IFacing = AutoMovieMotionHumanCourt.CONTEST_PALM,
): Goal {
  return {
    effector: { type: "hand", side },
    target: {
      ...shoulderMark(side, mark),
      facing: mirrorFacing(side, palm),
    },
    track: "live",
  };
}

function palm(
  side: AutoMovieHumanSide,
  key: IAutoMovieVector3,
  facing: IAutoMovieMotionFrameTargetProportional.IFacing,
  ball: string,
  held: boolean,
): Goal {
  const outward = side === "left" ? 1 : -1;
  const pose: IAutoMovieMotionFrameTarget = {
    type: "proportional",
    of: {
      type: "between", axes: "root",
      a: { type: "place", name: "shoulder", side: "left" },
      b: { type: "place", name: "shoulder", side: "right" },
    },
    x: {
      ...armLengths(key.x * outward),
      ...(held ? {} : { radii: { [ball]: outward } }),
    },
    y: armLengths(key.y), z: armLengths(key.z),
    facing,
  };
  return {
    effector: { type: "hand", side },
    target: held ? { type: "proportional", of: pose, y: { radii: { [ball]: -1 } } } : pose,
    freedom: { type: "sphere", normal: { x: 0, y: 1, z: 0 } },
    track: "live",
  };
}

function cuts(
  start: number | string,
  targets: readonly string[],
): Record<string, IAutoMovieMotionHumanInterruptRow[]> {
  return Object.fromEntries(targets.map((target) => [
    target, [{ window: { start, end: 1 }, kind: "inertialize", entry: 0 }],
  ]));
}

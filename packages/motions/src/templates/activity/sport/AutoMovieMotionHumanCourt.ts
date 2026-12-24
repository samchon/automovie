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
import { COURT_REBOUND } from "../../../internal/sport/COURT_REBOUND";
import { COURT_SHOTS } from "../../../internal/sport/COURT_SHOTS";
import { COURT_STANCES } from "../../../internal/sport/COURT_STANCES";
import { COURT_STROKES } from "../../../internal/sport/COURT_STROKES";
import { courtShot } from "../../../internal/sport/courtShot";
import { stretchedArm } from "../../../internal/sport/stretchedArm";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFlight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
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
    return {
      ...AutoMovieMotionHumanThrowing.catchObject(props),
      name: "stageCatch",
    };
  }

  /**
   * Places on a rim, in turns from the hoop's +X by the front edge, its +Z: the front for a
   * lone hand, and 45 degrees to either side of it for a pair. The author's choice.
   */
  export const RIM_PLACES = { alone: 0.25, left: 0.375, right: 0.125 } as const;

  /**
   * Target the front rim arc with a hand during a dunk.
   *
   * The opening's +Z points toward the court. The performer's left faces the hoop's
   * negative X. The goal follows a moving rim.
   *
   * @param hoop The hoop's subject with a `rimOpening` site.
   * @param radius The radius in metres of the circle the hand targets.
   * @param side The hand to place.
   * @param hands The number of hands meeting the rim.
   * @param share Another place on the ring, in turns from the hoop's +X by its +Z.
   *   {@link RIM_PLACES} when absent.
   * @returns The live hand goal for the selected place on the ring.
   * @see https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf
   */
  export function rimHand(
    hoop: string,
    radius: number,
    side: AutoMovieHumanSide,
    hands: 1 | 2,
    share: number = RIM_PLACES[hands === 1 ? "alone" : side],
  ): IAutoMovieMotionHumanEffectorGoal {
    return {
      effector: { type: "hand", side },
      target: {
        type: "ring",
        of: { type: "site", entity: hoop, site: "rimOpening" },
        radius,
        share,
      },
      track: "live",
    };
  }

  /** The pace and the posture of a planted skill of both hands; its own form's when a part is absent. */
  export interface IStroke {
    /**
     * Seconds of the preparation, of the stroke, of its follow-through, of the hold and of
     * the way back. A chest pass takes 0.37, 0.24, 0.22, 0.3 and 0.34 and a contest 0.34,
     * 0.55, 0.22, 0.24 and 0.34 when they are absent.
     */
    prepare?: number;
    attack?: number;
    follow?: number;
    hold?: number;
    relax?: number;

    /** How far the hips sink, a share of the stature; 0.025 for a pass and 0.05 for a contest when absent. */
    depth?: number;

    /** Degrees the trunk leans forward; 6 for a pass and 7 for a contest when absent. */
    pitch?: number;

    /** Where the eyes go, which is also where a pass is aimed, in the world. */
    at: IAutoMovieVector3;
    manner?: IAutoMovieMotionManner;
  }

  /** Ball flight time starts at the stroke, independently of the preparation. */
  export interface IChestPass extends IStroke {
    prop: string;
    flightDuration: number;
    /**
     * Palm marks from the shoulder midpoint in arm lengths. X is additional
     * outward clearance beyond the ball, Y is up and Z is forward. From the chest
     * straight ahead to long arms when absent.
     */
    marks?: Readonly<Record<"ready" | "stroke" | "strokeEnd", IAutoMovieVector3>>;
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
    y: { x: -1, y: 0, z: 0 },
    z: { x: 0, y: 0, z: 1 },
  } as const satisfies IAutoMovieMotionFrameTargetProportional.IFacing;

  /**
   * Pass the held ball from the chest with both hands, and let the palms follow it.
   *
   * Ball, target and flight are enough on any body.
   *
   * Events: `ready`, `strokeStart`, `release`, `strokeEnd` and `relax`.
   *
   * @param props The ball, the target, the seconds of its flight and any part of the form.
   * @returns The pass, decisive as the ball leaves.
   */
  export function chestPass(props: IChestPass): IAutoMovieMotionHumanPlay {
    const arms: Operand[] = [];
    for (const side of SIDES) {
      const form = COURT_STROKES.chestPass;
      const keys = props.marks ??
        { ready: form.ready, stroke: form.stroke, strokeEnd: form.strokeEnd ?? form.stroke };
      const facing = mirrorFacing(side, props.palm ?? PASS_PALM);
      function reach(held: boolean): Operand {
        return AutoMovieMotionHumanReach.arm({
          side,
          recourse: [],
          elbow: AutoMovieMotionHumanBend.arm(side, "hips", 1, 0),
          stages: [
            {
              type: "goal",
              goal: palm(side, keys.ready, facing, props.prop, held),
              start: "ready",
              end: "ready",
              touch: true,
            },
            {
              type: "goal",
              goal: palm(side, keys.stroke, facing, props.prop, held),
              start: "stroke",
              end: "stroke",
              touch: true,
            },
            {
              type: "goal",
              goal: palm(side, keys.strokeEnd, facing, props.prop, false),
              start: "strokeEnd",
              end: "relax",
            },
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
              digits: (["thumb", "index", "middle", "ring", "little"] as const).map((
                digit,
              ) =>
                ({ type: "pose", digit, flexion: [0, 0, 0] })),
            }],
          }),
          otherwise: AutoMovieMotionHumanHand.shape({ side, shape: "flat", start: "start" }),
        }),
      );
    }
    arms.push(
      AutoMovieMotionHumanCustody.prepareLaunch({
        prop: props.prop,
        sides: SIDES,
        holding: true,
        time: "stroke",
        aim: {
          type: "target",
          target: world(props.at),
          duration: props.flightDuration,
          tolerance: 0,
        },
      }),
    );
    return stroke("chestPass", props, arms, {
      relaxed: ["stand", "ballSport", "walk"],
      names: { stroke: "release" },
      ...(props.moving === undefined ? {} : { moving: props.moving }),
    });
  }

  /**
   * Shoulder-relative marks in arm lengths, with positive X outwards on either side. Each
   * one is that of the raised hands of a contest when absent.
   */
  export interface IContest extends IStroke {
    /** Where the elbows point; out, down and a little ahead when absent. */
    elbow?: IAutoMovieVector3;

    /** The palms before they rise. */
    ready?: IAutoMovieVector3;

    /** The palms at their highest. */
    raised?: IAutoMovieVector3;
    /**
     * Where the left palm (+Y) and its fingers (+Z) point from the shoulder,
     * mirrored for the right one. {@link CONTEST_PALM} when absent.
     */
    palm?: IAutoMovieMotionFrameTargetProportional.IFacing;
  }

  /** An open palm held to the shooter with the fingers up. */
  export const CONTEST_PALM = {
    y: { x: 0, y: 0, z: 1 },
    z: { x: 0, y: 1, z: 0 },
  } as const satisfies IAutoMovieMotionFrameTargetProportional.IFacing;

  /**
   * Contest a shot with open palms above the head and both feet planted.
   *
   * The place of the shot is enough on any body.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax`.
   *
   * @param props The place of the shot and any part of the form.
   * @returns The contest, decisive as the hands are highest.
   */
  export function highHandContest(props: IContest): IAutoMovieMotionHumanPlay {
    const { elbow = { x: 0.35, y: -0.25, z: 0.15 } } = props;
    const { ready: low = COURT_STROKES.highHandContest.ready, raised: high = COURT_STROKES.highHandContest.stroke } = props;
    return stroke(
      "highHandContest",
      props,
      SIDES.map((side) =>
        AutoMovieMotionHumanReach.arm({
          side,
          recourse: [],
          shape: "flat",
          elbow: {
            type: "pole",
            target: shoulderMark(side, elbow),
          },
          stages: [
            {
              type: "goal",
              goal: raised(side, low, props.palm),
              start: "ready",
            },
            {
              type: "goal",
              goal: raised(side, high, props.palm),
              start: "stroke",
              end: "relax",
            },
          ],
          back: "end",
        }),
      ),
      { relaxed: ["any"] },
    );
  }

  /** The ball, the hand and how often it bounces. */
  export interface IDribble {
    ball: string;

    /** The hand that holds the ball as the action is entered. */
    hand: AutoMovieHumanSide;

    /**
     * Pushes to the floor.
     *
     * @type uint
     * @minimum 1
     */
    count: number;

    /** Seconds from one push to the next; 0.8 when absent. */
    period?: number;

    /** Seconds of it that the hand rides the ball; 0.3 when absent. */
    contact?: number;

    /**
     * Metres from the ground under the hips, of which Y counts from the height of the hips,
     * to the palm at its highest. A little outside the shoulder, half a thigh ahead and a
     * fifth above the hips when absent.
     */
    palm?: IAutoMovieVector3;

    /** Metres the hand rides the ball down; a fifth of the hips' height when absent. */
    stroke?: number;
  }

  /**
   * Bounce the held ball, ride it down and meet it again on the moving base.
   *
   * Events: `push1`, `release1`, `push2` and so on, and `held` as the last bounce comes back.
   *
   * @param props The ball, the hand, the count and any part of the form.
   * @returns The dribble over the stance or the run it is played on.
   */
  export function dribble(props: IDribble): IAutoMovieMotionHumanPlay {
    const { hand: side, count, ball, period = 0.8, contact = 0.3, palm, stroke } = props;
    const out: 1 | -1 = side === "left" ? 1 : -1;
    const pushes = Array.from({ length: count }, (_, index) => index + 1);
    const away = {
      type: "split",
      of: period,
      lead: contact,
      exact: true,
      take: "rest",
    } as const;
    function ride(down: boolean): Goal {
      return {
        effector: { type: "hand", side, surface: "palm" },
        freedom: { type: "sphere", normal: { x: 0, y: 1, z: 0 } },
        target: {
          type: "proportional", of: { type: "root" },
          x: palm === undefined ? { shares: { shoulderHalfWidth: 1.15 * out } } : { metres: palm.x },
          y: {
            shares: { hipHeight: (palm === undefined ? 1.2 : 1) - (down && stroke === undefined ? 0.2 : 0) },
            metres: (palm?.y ?? 0) - (down ? (stroke ?? 0) : 0),
          },
          z: palm === undefined ? { shares: { thigh: 0.5 } } : { metres: palm.z },
          // The palm lies on top of the ball.
          facing: { y: { x: 0, y: -1, z: 0 }, z: { x: 0, y: 0, z: 1 }, exact: "y" },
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
                { type: "goal" as const, goal: ride(false), start: "push" + i },
                { type: "goal" as const, goal: ride(true), start: "release" + i },
              ]),
              { type: "goal", goal: ride(false), start: "held" },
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

    /** Metres to the attacker; the length of the defender's own arm and hand when absent. */
    gap?: number;

    /** Metres to the side of the line between them; on the line when absent. */
    bias?: number;

    /** Seconds the defender answers late; 0.18 when absent. */
    reactionLag?: number;

    /** The steps; a slow slide when absent. */
    gait?: IAutoMovieMotionHumanBase.ITravel["gait"];

    /** How far the arms swing, a share of a walk's; 0.5 when absent. */
    armSwing?: number;

    /** Seconds the defender keeps pace. */
    guarding: number;

    /** Seconds of the contest after it and of the way back; 0.4 each when absent. */
    contest?: number;
    recover?: number;

    /** A hand raised against the ball during the contest; none when absent. */
    hand?: { side: AutoMovieHumanSide; goal: Goal };
  }

  /** Pace the opponent and turn the head toward the moving chest. */
  export function guard(props: IGuard): IAutoMovieMotionHumanPlay {
    const attacker: IAutoMovieMotionFrameTarget = {
      type: "root",
      entity: props.opponent,
    };
    const { gap, bias = 0, reactionLag = 0.18, gait = {
      froude: 0.08,
    }, armSwing = 0.5, contest = 0.4, recover = 0.4 } = props;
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
          { name: "contest", length: contest, fixed: true, event: false },
          { name: "recover", length: recover, fixed: true, event: false },
        ] },
        operands: {
          slide: AutoMovieMotionHumanBase.travel({
            start: "start", end: "end",
            target: {
              type: "proportional", axes: "heading", toward: attacker,
              of: {
                type: "proportional", of: attacker, axes: "heading", toward: props.protect,
                x: { metres: bias }, z: gap === undefined ? { shares: { upperArm: 1, forearm: 1, hand: 1 } } : { metres: gap },
              },
            },
            track: "pace", delay: reactionLag, facing: attacker, armSwing, gait,
          }),
        },
        groups: { contest: [
          AutoMovieMotionHumanLook.at({
            target: { type: "site", entity: props.opponent, site: "sternum" },
            recruit: "auto", track: "live", delay: reactionLag,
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
    /** Both hands; those of the stance's own form when absent. */
    hands?: Readonly<Record<AutoMovieHumanSide, Goal>>;

    /** Where the eyes go; the head is free for another action when absent. */
    at?: IAutoMovieVector3;

    /**
     * Seconds to sink, to stay and to rise again. When absent, a box-out takes 0.35, 1 and
     * 0.35 and a ready stance 0.3, 1 and 0.35. With a `relax` of zero the player stays low.
     */
    set?: number;
    hold?: number;
    relax?: number;

    /** How far the hips sink, a share of the stature; 0.12 to box out and 0.08 to be ready when absent. */
    depth?: number;

    /** Degrees the trunk leans forward; 18 to box out and 12 to be ready when absent. */
    pitch?: number;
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

  /** One jump. Each part of its form replaces that of the named skill. */
  export interface IJump {
    /** The flight; straight up by two fifths of the leg's length when absent. */
    launch?: IAutoMovieMotionHumanFlightCourse;

    /** Degrees the knees bend for the spring; 48 for a layup and 58 for the other jumps when absent. */
    depth?: number;

    /** Seconds to sink, to spring and to come to rest after the landing; about 0.15, 0.19 and 0.34 when absent. */
    load?: number;
    gather?: number;
    recover?: number;

    /** Where the eyes go, in the world. */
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

  /** The held ball, its aim and any part of the form. */
  export interface IJumpShot extends IJump {
    /** The ball, which one hand holds as the action is entered. That hand shoots and the other one guides. */
    prop: string;
    aim: IAutoMovieMotionHumanCustody.IAim;

    /** Shares of the flight before the release, through the follow and until the landing; 0.45, 0.25 and 0.3 when absent. */
    air?: readonly [number, number, number];

    /** Both arms, each for the case that it holds the ball and that it does not; those of the shot's form when absent. */
    hands?: Readonly<Record<AutoMovieHumanSide, { held: IShotArm; open: IShotArm }>>;
  }

  /** A layup can spring off one foot and carry entry velocity through flight. */
  export interface ILayup extends IJumpShot {
    /** The foot that springs, by custom the one opposite the shooting hand. */
    feet: AutoMovieHumanSide | "both";
  }

  /**
   * Shoot at the basket from a jump off both feet.
   *
   * The holding hand lifts the ball over the forehead, sends it off near the top of the
   * jump and turns over, while the other hand guides it from its side until it leaves.
   * Ball, aim and the place to look at are enough on any body and with either hand.
   *
   * Events: `gather`, `takeoff`, `release` and `follow`.
   *
   * @param props The ball, the aim and any part of the form.
   * @returns The shot, decisive at the release.
   */
  export function jumpShot(props: IJumpShot): IAutoMovieMotionHumanPlay {
    return shoot("jumpShot", "jumpShot", props, "both");
  }

  /**
   * Lay the ball up from a jump off one foot, with the free arm between it and a defender.
   *
   * Events: those of {@link jumpShot}.
   *
   * @param props The ball, the aim, the springing foot and any part of the form.
   * @returns The layup, decisive at the release.
   */
  export function layup(props: ILayup): IAutoMovieMotionHumanPlay {
    return shoot("layup", "jump", props, props.feet);
  }

  /** When and where the hands take the ball. */
  export interface IRebound extends IJump {
    /** The share of the flight at which the hands close; 0.48 when absent. */
    grab?: number;

    /**
     * Both hands at the grab and once the ball is secured. `yield` leaves the arms to a
     * catch played over the jump. When absent, the hands rise overhead with room for a
     * ball between them and pull it under the chin.
     */
    arms?: "yield" | Readonly<Record<AutoMovieHumanSide, { grab: Goal; secure: Goal }>>;
  }

  /**
   * Jump for a ball off the board, take it overhead and land with it under the chin.
   *
   * Events: `gather`, `takeoff` and `grab`.
   *
   * @param props The place of the ball and any part of the form.
   * @returns The jump, decisive at the grab.
   */
  export function rebound(props: IRebound): IAutoMovieMotionHumanPlay {
    const { arms, grab = COURT_REBOUND.grab } = props;
    const places = COURT_REBOUND.hands;
    const hands = (side: AutoMovieHumanSide): { grab: Goal; secure: Goal } => arms === undefined || arms === "yield"
      ? {
          grab: stretchedArm.goal(side, places.grab),
          secure: stretchedArm.goal(side, places.secure),
        }
      : arms[side];
    return jump(
      "rebound",
      "rebound",
      { ...spring(COURT_REBOUND), ...props },
      "both",
      "grab",
      [
        ["flight", grab],
        ["grab", { after: grab }],
      ],
      arms === "yield"
        ? []
        : SIDES.flatMap((side) => [
            AutoMovieMotionHumanReach.arm({
              side,
              recourse: [],
              stages: [
                { type: "goal", goal: hands(side).grab, start: "grab" },
                { type: "goal", goal: hands(side).secure, start: "touchdown" },
              ],
            }),
            AutoMovieMotionHumanHand.shape({
              side,
              shape: "flat",
              start: "start",
            }),
          ]),
      arms === "yield",
    );
  }
}

function shoot(
  name: "jumpShot" | "layup",
  family: "jumpShot" | "jump",
  props: AutoMovieMotionHumanCourt.IJumpShot,
  feet: AutoMovieHumanSide | "both",
): IAutoMovieMotionHumanPlay {
  const actions: Operand[] = [];
  const form = COURT_SHOTS[name];
  const jumped = { ...spring(form), ...props };
  const { air = form.air, hands } = props;
  for (const side of SIDES) {
    function arm(
      key: AutoMovieMotionHumanCourt.IShotArm | undefined,
      touch: boolean,
    ): Operand {
      if (key === undefined) return AutoMovieMotionHumanReach.arm({
        side, recourse: [], elbow: AutoMovieMotionHumanBend.arm(side, "hips", 1, 0),
        stages: courtShot(form, side, props.prop, touch),
        ...(jumped.recover === 0 ? {} : { back: "end" }),
      });
      return AutoMovieMotionHumanReach.arm({
        side,
        recourse: [],
        stages: [
          {
            type: "goal",
            goal: key.gather,
            start: "gather",
            ...(touch ? { touch: true as const } : {}),
          },
          {
            type: "goal",
            goal: key.lift,
            start: "flight",
            ...(touch ? { touch: true as const } : {}),
          },
          {
            type: "goal",
            goal: key.release,
            start: "release",
            ...(touch ? { touch: true as const } : {}),
          },
          { type: "goal", goal: key.follow, start: "follow" },
        ],
        ...(jumped.recover === 0 ? {} : { back: "end" }),
      });
    }
    actions.push(
      AutoMovieMotionHumanCustody.holdsProp({
        side,
        prop: props.prop,
        operation: arm(hands?.[side].held, true),
        otherwise: arm(hands?.[side].open, false),
      }),
      AutoMovieMotionHumanCustody.holdsProp({
        side,
        prop: props.prop,
        operation: AutoMovieMotionHumanHand.shape({
          side,
          shape: "flat",
          start: "release",
        }),
        otherwise: AutoMovieMotionHumanHand.shape({
          side,
          shape: "flat",
          start: "start",
        }),
      }),
    );
  }
  actions.push(
    AutoMovieMotionHumanCustody.prepareLaunch({
      prop: props.prop,
      sides: SIDES,
      holding: true,
      time: "release",
      aim: props.aim,
    }),
  );
  return jump(
    name,
    family,
    jumped,
    feet,
    "release",
    [
      ["flight", air[0]],
      ["release", air[1]],
      ["follow", air[2]],
    ],
    actions,
    false,
  );
}

/** The parts of a jump that a form decides, straight up by a share of the leg's length. */
type Spring = Required<Pick<AutoMovieMotionHumanCourt.IJump, "launch" | "depth" | "load" | "gather" | "recover">>;

function spring(
  form: { depth: number; seconds: { load: number; gather: number; recover: number } },
): Spring {
  return {
    launch: { type: "course", apex: { type: "leg-length", share: 0.4 } },
    depth: form.depth,
    ...form.seconds,
  };
}

function jump(
  name: "jumpShot" | "layup" | "rebound",
  family: "jumpShot" | "jump" | "rebound",
  props: AutoMovieMotionHumanCourt.IJump & Spring,
  feet: AutoMovieHumanSide | "both",
  decisive: "release" | "grab",
  air: readonly (readonly [string, number | { after: number }])[],
  actions: readonly Operand[],
  yields: boolean,
): IAutoMovieMotionHumanPlay {
  const { launch, depth, load, gather, recover, at, manner } = props;
  const flight = AutoMovieMotionHumanFlight.arc({
    start: "flight",
    end: "touchdown",
    launch,
    landing: "feet",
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
  const form = COURT_STANCES[name];
  const { depth = form.depth, pitch = form.pitch, hands, opponent, at, manner } = props;
  const { set = form.seconds.set, hold = form.seconds.hold, relax = form.seconds.relax } = props;
  const gaze: Operand[] = opponent !== undefined
    ? [watch({ type: "site", entity: opponent, site: "sternum" }, "live")]
    : at === undefined
      ? []
      : [watch(world(at))];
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
          stages: [{ type: "goal", goal: hands?.[side] ?? stretchedArm.goal(side, form.hand), start: "ready", end: relax === 0 ? "end" : "relax" }],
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
  const form = COURT_STROKES[name];
  const { depth = form.depth, pitch = form.pitch, at, manner } = props;
  const { prepare, attack, follow, hold, relax } = {
    ...form.seconds,
    ...props,
  };
  return {
    name,
    law: {
      type: "human",
      timing: { type: "input" },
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
      groups: {
        stroke: [
          ...(moving ? [] : [crouch(depth, pitch, true)]),
          watch(world(at)),
          ...arms,
        ],
      },
    },
  };
}

function crouch(depth: number, pitch: number, rises: boolean): Operand {
  return AutoMovieMotionHumanTrunk.crouch({
    start: "start",
    end: "end",
    rise: { start: "start", end: "ready" },
    fall: rises ? { start: "relax", end: "end" } : 0,
    depth: { shares: { stature: depth } },
    pitch,
  });
}

function watch(
  target: IAutoMovieMotionFrameTarget,
  track: "live" | "frozen" = "frozen",
): Operand {
  return AutoMovieMotionHumanLook.at({
    target,
    recruit: "head",
    track,
    start: "start",
    end: "end",
  });
}

function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

function armLengths(
  share: number,
): IAutoMovieMotionFrameTargetProportional.IDistance {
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
      type: "between",
      axes: "root",
      a: { type: "place", name: "shoulder", side: "left" },
      b: { type: "place", name: "shoulder", side: "right" },
    },
    x: {
      ...armLengths(key.x * outward),
      ...(held ? {} : { radii: { [ball]: outward } }),
    },
    y: armLengths(key.y),
    z: armLengths(key.z),
    facing,
  };
  return {
    effector: { type: "hand", side },
    target: held
      ? { type: "proportional", of: pose, y: { radii: { [ball]: -1 } } }
      : pose,
    freedom: { type: "sphere", normal: { x: 0, y: 1, z: 0 } },
    track: "live",
  };
}

function cuts(
  start: number | string,
  targets: readonly string[],
): Record<string, IAutoMovieMotionHumanInterruptRow[]> {
  return Object.fromEntries(
    targets.map((target) => [
      target,
      [{ window: { start, end: 1 }, kind: "inertialize", entry: 0 }],
    ]),
  );
}

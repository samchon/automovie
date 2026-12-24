import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPartIntercept,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { THROW_FORMS } from "../../../internal/sport/THROW_FORMS";
import type { ThrowStyle } from "../../../internal/sport/ThrowStyle";
import { throwStride } from "../../../internal/sport/throwStride";
import { throwSwing } from "../../../internal/sport/throwSwing";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanIntercept } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanIntercept";

/** Deliveries and receptions bound to the named actions of a performance. */
export namespace AutoMovieMotionHumanThrowing {
  export interface IThrow {
    side: AutoMovieHumanSide;
    ball?: string;
    release: IAutoMovieRigidTransform;
    velocity: IAutoMovieVector3;
    /** Seconds from the opening pose to release. */
    deliver: number;
    /** Seconds from release through recovery. */
    recover: number;
    /** Follow-through in metres. */
    follow: number;
  }

  /** Launch through a specified world frame with a specified velocity in m/s. */
  export function pass(props: IThrow): IAutoMovieMotionHumanPlay {
    return delivery("pass", {
      side: props.side,
      ...(props.ball === undefined ? {} : { prop: props.ball }),
      aim: { type: "velocity", velocity: props.velocity },
      swing: {
        start: "start",
        point: { type: "world", transform: props.release },
        follow: { metres: props.follow },
        end: "end",
      },
      approach: [
        { name: "deliver", length: props.deliver, fixed: true, event: false },
      ],
      recover: props.recover,
    });
  }

  /**
   * How the arm throws. A style alone is enough on any body and with either hand; each
   * other field replaces that part of the style.
   */
  export interface IForm {
    /**
     * The way to throw; `overarm` when absent.
     *
     * - `overarm`: from behind the head past the ear, for distance and for speed.
     * - `underarm`: a swing past the hip with a palm that ends upward.
     * - `toss`: a short lift from the waist.
     * - `windmill`: a full circle of the arm ahead, over the head and behind, with a stride.
     */
    style?: ThrowStyle;

    /** Seconds of the wind-up and of the stroke that follows it to the release. */
    seconds?: { windup?: number; deliver?: number };

    /**
     * Seconds from the release to the end; 0.4 when absent.
     *
     * @exclusiveMinimum 0
     */
    recover?: number;

    /**
     * Metres the foot opposite the throwing hand steps ahead before the release, and back
     * after it. When absent, `windmill` steps three quarters of the leg's length and the
     * other styles keep both feet where they stand.
     *
     * @exclusiveMinimum 0
     */
    stride?: number;

    /** A swing of the author's own in place of the style, on the phases of `approach`. */
    swing?: IAutoMovieMotionHumanCustody.ISwing<string>;

    /**
     * The phases up to the release of a swing of the author's own; its stages name them.
     * One phase `deliver` of 0.5 seconds when absent. A stride needs the phases `stride`
     * and `plant`.
     */
    approach?: readonly IAutoMovieMotionHumanPhases.IPhase[];
  }

  /** What is thrown, with which hand and where to. */
  export interface IDelivery extends IForm, Pick<
    IAutoMovieMotionHumanCustody.ILaunch<string>,
    "prop" | "attitude" | "from" | "aim"
  > {
    /** The throwing hand, which holds the thing as the action is entered. */
    side: AutoMovieHumanSide;
  }

  /**
   * Throw what the hand holds, such as a knife, a stone or a javelin.
   *
   * The shoulders turn back with the arm and round with the stroke, the hand opens at the
   * release and goes on along the flight. A thing loosed from the point of a held
   * launcher, such as a sling's pouch, leaves the launcher in the hand.
   *
   * Events: `back`, or `plant` when a foot steps, then `release` and `followed`; a
   * windmill passes `front` and `top` before.
   *
   * @param props The thing, the hand, the way to throw and the aim.
   * @returns The throw, decisive at the release.
   */
  export function throwObject(props: IDelivery): IAutoMovieMotionHumanPlay {
    return delivery("throwObject", props);
  }

  export interface IStyledThrow extends Omit<
    IDelivery,
    "prop" | "from" | "aim"
  > {
    ball: string;
    target: IAutoMovieMotionFrameTarget;

    /**
     * Elevation above horizontal in degrees. When absent, that of the style: 20 for
     * `overarm`, 40 for `underarm`, 50 for `toss` and 12 for `windmill`.
     */
    angle?: number;

    /** Optional admitted target radius in metres. */
    tolerance?: number;
  }

  /**
   * Throw a ball so that it comes to a target. The compiler finds the speed for the
   * elevation.
   *
   * Events: those of {@link throwObject}.
   *
   * @param props The ball, the target, the hand and the way to throw.
   * @returns The throw, decisive at the release.
   */
  export function throwBall(props: IStyledThrow): IAutoMovieMotionHumanPlay {
    const { ball, target, angle = THROW_FORMS[props.style ??
      "overarm"].elevation, tolerance, ...rest } = props;
    return delivery("throwBall", {
      ...rest,
      prop: ball,
      aim: {
        type: "angle",
        target,
        elevation: angle,
        ...(tolerance === undefined ? {} : { tolerance }),
      },
    });
  }

  export interface IStrideThrow extends Omit<
    IStyledThrow,
    "angle" | "target" | "tolerance" | "approach" | "seconds"
  > {
    target: IAutoMovieVector3;

    /** Release speed in m/s. */
    speed: number;

    /** Seconds from the lifted foot to its landing, and from there to the release; those of the style when absent. */
    strideSeconds?: number;
    plantSeconds?: number;
  }

  /**
   * Step into a throw of a stated speed and come back from the lunge after it.
   *
   * The foot opposite the hand steps ahead, by three fifths of the leg's length unless a
   * `stride` is stated, and lands as the arm is farthest behind.
   *
   * Events: `plant`, `release` and `followed`.
   *
   * @param props The ball, the target, the speed, the hand and the way to throw.
   * @returns The throw, decisive at the release.
   */
  export function strideThrow(props: IStrideThrow): IAutoMovieMotionHumanPlay {
    const { ball, target, speed, strideSeconds, plantSeconds, ...rest } = props;
    return delivery("strideThrow", {
      ...rest,
      prop: ball,
      aim: { type: "speed", point: target, speed },
      seconds: {
        ...(strideSeconds === undefined ? {} : { windup: strideSeconds }),
        ...(plantSeconds === undefined ? {} : { deliver: plantSeconds }),
      },
      ...(rest.swing === undefined ? {} : {
        approach: [
          { name: "stride", length: strideSeconds ?? 0.45, fixed: true, event: false },
          { name: "plant", length: plantSeconds ?? 0.15, fixed: true },
        ],
      }),
    }, rest.style === "windmill" ? undefined : { shares: { thigh: 0.6, shank: 0.6 } });
  }

  export interface ICatch {
    /** Omit for paired palms. */
    hand?: AutoMovieHumanSide;
    partner: IAutoMovieMotionPerformance.IActionKey;
    ball: string;
    /** The compiler’s launch-relative contact request. Omit for the earliest reachable meeting. */
    intercept?: IAutoMovieMotionHumanPartIntercept.IProps<string>["after"];
    /** Seconds spent absorbing the arriving ball. */
    give: number;
  }

  /** Time the approach from the same intercept used for the catch. */
  export function catchObject(props: ICatch): IAutoMovieMotionHumanPlay {
    const flight = {
      prop: props.ball,
      against: props.partner,
      ...(props.intercept === undefined ? {} : { after: props.intercept }),
      start: "start",
      time: "contact",
      end: "end",
    };
    const secured: readonly IAutoMovieMotionHumanInterruptRow[] = [
      { window: { start: "secured", end: 1 }, kind: "inertialize", entry: 0 },
    ];
    const approach: readonly IAutoMovieMotionHumanInterruptRow[] = [
      { window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 },
    ];
    return {
      name: "catchObject",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [
          {
            type: "input",
            name: "catch",
            operation: "intercept",
            over: ["base"],
          },
        ],
        policy: {
          family: "catchObject",
          decisive: "contact",
          accepts: { gesture: approach, look: approach },
          interrupts: {
            ballSport: secured,
            throwObject: secured,
            stand: secured,
            walk: secured,
          },
        },
      },
      binding: {
        timing: {
          phases: [
            {
              name: "approach",
              length: {
                type: "operation",
                operation: { type: "input", name: "catch" },
                end: "caught",
              },
              fixed: true,
              event: false,
            },
            { name: "contact", length: props.give, fixed: true },
          ],
          names: { end: "held" },
        },
        operands: {
          catch: props.hand === undefined
            ? AutoMovieMotionHumanIntercept.takePaired(flight)
            : AutoMovieMotionHumanIntercept.take({
                ...flight,
                side: props.hand,
              }),
        },
      },
    };
  }

  /** A fielding stance, its clock in seconds and its angles in degrees. */
  export interface IGrounder {
    side: AutoMovieHumanSide;
    set: number;
    hold: number;
    relax: number;
    knee: number;
    pitch: number;
    grounder: {
      partner: IAutoMovieMotionPerformance.IActionKey;
      ball: string;
      glove?: string;
      /** Seconds from the hit to the scheduled meeting, including any bounce. */
      after?: number;
    };
  }

  /** Receive the hit at the bottom of the crouch while the feet stay planted. */
  export function fieldGrounder(props: IGrounder): IAutoMovieMotionHumanPlay {
    const { grounder, side, knee, pitch, set, hold, relax } = props;
    const reception = {
      prop: grounder.ball,
      against: grounder.partner,
      side,
      time: "ready",
      ...(grounder.after === undefined ? {} : { after: grounder.after }),
    };
    return {
      name: "fieldGrounder",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "feet", operation: "stand" },
        parts: [
          {
            type: "input",
            name: "crouch",
            operation: "trunkCrouch",
            over: ["base"],
            as: "low",
          },
          {
            type: "input",
            name: "receive",
            operation: "intercept",
            over: ["base", "low"],
          },
        ],
        policy: {
          family: "baseball",
          decisive: "ready",
          interrupts: {
            any: [
              {
                window: { start: "ready", end: 1 },
                kind: "inertialize",
                entry: 0,
              },
            ],
          },
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "set", length: set, fixed: true },
            { name: "ready", length: hold, fixed: true, still: true },
            { name: "relax", length: relax, fixed: true },
          ],
        },
        operands: {
          feet: AutoMovieMotionHumanBase.stand({}),
          crouch: AutoMovieMotionHumanTrunk.crouch({
            start: "start",
            end: "end",
            rise: { start: "start", end: "ready" },
            fall: { start: "relax", end: "end" },
            depth: { type: "knee", degrees: knee, heels: "flat" },
            pitch,
          }),
          receive: grounder.glove === undefined
            ? AutoMovieMotionHumanIntercept.take(reception)
            : AutoMovieMotionHumanIntercept.takeGloved({
                ...reception,
                target: { type: "worn", prop: grounder.glove, site: "pocket" },
              }),
        },
      },
    };
  }

  function delivery(
    name: string, props: IDelivery, step?: IAutoMovieMotionFrameTargetProportional.IDistance,
  ): IAutoMovieMotionHumanPlay {
    const { side, style = "overarm", seconds, recover, stride, swing, approach, ...launch } = props;
    const stated = stride === undefined ? step : { metres: stride };
    const { approach: before, after, turns, ahead, swing: arm }: throwSwing.ISwung = swing === undefined
      ? throwSwing(THROW_FORMS[style], side, {
          ...seconds,
          ...(recover === undefined ? {} : { recover }),
          ...(stated === undefined ? {} : { ahead: stated }),
        })
      : {
          approach: approach ?? [{ name: "deliver", length: 0.5, fixed: true, event: false }],
          after: [{ name: "release", length: recover ?? 0.4, fixed: true }],
          swing,
          turns: [],
          ...(stated === undefined ? {} : { ahead: stated }),
        };
    const cuts: readonly IAutoMovieMotionHumanInterruptRow[] = [
      { window: { start: "release", end: 1 }, kind: "inertialize", entry: 0 },
    ];
    const turned = turns.length > 0;
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: ahead === undefined
          ? AutoMovieMotionHumanBase.entered()
          : { type: "input", name: "stride", operation: "footwork" },
        parts: [
          ...(turned ? [{ type: "inputs", name: "shoulders", over: ["base"], chained: true, as: "turned" } as const] : []),
          {
            type: "input",
            name: "launch",
            operation: "custodyLaunch",
            as: "delivery",
            over: turned ? ["base", "turned"] : ["base"],
          },
          {
            type: "inputs",
            name: "release",
            over: turned ? ["base", "turned", "delivery"] : ["base", "delivery"],
          },
        ],
        policy: {
          family: "throwObject",
          decisive: "release",
          interrupts: ahead === undefined ? { stand: cuts } : { any: cuts },
        },
      },
      binding: {
        timing: { phases: [...before, ...after] },
        operands: {
          ...(ahead === undefined ? {} : { stride: throwStride(side === "left" ? "right" : "left", ahead) }),
          launch: AutoMovieMotionHumanCustody.prepareLaunch({
            ...launch,
            swing: arm,
            sides: [side],
            time: "release",
          }),
        },
        groups: {
          ...(turned ? { shoulders: turns } : {}),
          release: launch.from === undefined
            ? [
                AutoMovieMotionHumanHand.shape({
                  side,
                  shape: "flat",
                  start: "release",
                }),
              ]
            : [],
        },
      },
    };
  }
}

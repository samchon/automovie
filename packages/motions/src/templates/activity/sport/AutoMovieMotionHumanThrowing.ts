import type {
  IAutoMovieMotionHumanPartIntercept,
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanIntercept } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanIntercept";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";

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
      approach: [{ name: "deliver", length: props.deliver, fixed: true, event: false }],
      recover: props.recover,
    });
  }

  /** The swing carries the style, including any windmill stages before release. */
  export interface IDelivery extends Pick<
    IAutoMovieMotionHumanCustody.ILaunch<string>,
    "prop" | "attitude" | "from" | "aim"
  > {
    side: AutoMovieHumanSide;
    swing: IAutoMovieMotionHumanCustody.ISwing<string>;
    /** Phases up to the release. Swing stages reference their names. */
    approach: readonly IAutoMovieMotionHumanPhases.IPhase[];
    /** Recovery in seconds. */
    recover: number;
  }

  /** Retain the implement on release. A striding swing names stride and plant in its approach. */
  export function throwObject(props: IDelivery & { stride?: number }): IAutoMovieMotionHumanPlay {
    const { stride, ...rest } = props;
    return delivery("throwObject", rest, stride);
  }

  export interface IStyledThrow extends Omit<IDelivery, "prop" | "from" | "aim"> {
    ball: string;
    target: IAutoMovieMotionFrameTarget;
    /** Elevation above horizontal in degrees. */
    angle: number;
    /** Optional admitted target radius in metres. */
    tolerance?: number;
  }

  /** Let the compiler solve speed to reach the target at the given elevation. */
  export function throwBall(props: IStyledThrow): IAutoMovieMotionHumanPlay {
    const { ball, target, angle, tolerance, ...rest } = props;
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

  export interface IStrideThrow extends Omit<IStyledThrow, "angle" | "target" | "approach"> {
    target: IAutoMovieVector3;
    /** Release speed in m/s. */
    speed: number;
    /** Distance in metres, then seconds to plant and from plant to release. */
    stride: number;
    strideSeconds: number;
    plantSeconds: number;
  }

  /** Plant the opposite foot and recover from the lunge after release. */
  export function strideThrow(props: IStrideThrow): IAutoMovieMotionHumanPlay {
    const { ball, target, speed, stride, strideSeconds, plantSeconds, ...rest } = props;
    return delivery("strideThrow", {
      ...rest,
      prop: ball,
      aim: { type: "speed", point: target, speed },
      approach: [
        { name: "stride", length: strideSeconds, fixed: true, event: false },
        { name: "plant", length: plantSeconds, fixed: true },
      ],
    }, stride);
  }

  function delivery(name: string, props: IDelivery, stride?: number): IAutoMovieMotionHumanPlay {
    const { side, approach, recover, ...launch } = props;
    const cuts: readonly IAutoMovieMotionHumanInterruptRow[] = [
      { window: { start: "release", end: 1 }, kind: "inertialize", entry: 0 },
    ];
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: stride === undefined
          ? AutoMovieMotionHumanBase.entered()
          : { type: "input", name: "stride", operation: "stepLunge" },
        parts: [
          { type: "input", name: "launch", operation: "custodyLaunch", over: ["base"], as: "delivery" },
          { type: "inputs", name: "release", over: ["base", "delivery"] },
        ],
        policy: {
          family: "throwObject",
          decisive: "release",
          interrupts: stride === undefined ? { stand: cuts } : { any: cuts },
        },
      },
      binding: {
        timing: { phases: [...approach, { name: "release", length: recover, fixed: true }] },
        operands: {
          ...(stride === undefined ? {} : {
            stride: AutoMovieMotionHumanStep.lunge({
              side: side === "left" ? "right" : "left",
              travel: stride, start: "stride", time: "plant", recover: "release", back: "end",
            }),
          }),
          launch: AutoMovieMotionHumanCustody.prepareLaunch({
            ...launch, sides: [side], time: "release",
          }),
        },
        groups: {
          release: launch.from === undefined
            ? [AutoMovieMotionHumanHand.shape({ side, shape: "flat", start: "release" })]
            : [],
        },
      },
    };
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
      start: "start", time: "contact", end: "end",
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
        parts: [{ type: "input", name: "catch", operation: "intercept", over: ["base"] }],
        policy: {
          family: "catchObject",
          decisive: "contact",
          accepts: { gesture: approach, look: approach },
          interrupts: { ballSport: secured, throwObject: secured, stand: secured, walk: secured },
        },
      },
      binding: {
        timing: {
          phases: [
            {
              name: "approach",
              length: { type: "operation", operation: { type: "input", name: "catch" }, end: "caught" },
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
            : AutoMovieMotionHumanIntercept.take({ ...flight, side: props.hand }),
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
    const reception = { prop: grounder.ball, against: grounder.partner, side, time: "ready",
      ...(grounder.after === undefined ? {} : { after: grounder.after }) };
    return {
      name: "fieldGrounder",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", name: "feet", operation: "stand" },
        parts: [
          { type: "input", name: "crouch", operation: "trunkCrouch", over: ["base"], as: "low" },
          { type: "input", name: "receive", operation: "intercept", over: ["base", "low"] },
        ],
        policy: {
          family: "baseball",
          decisive: "ready",
          interrupts: { any: [{ window: { start: "ready", end: 1 }, kind: "inertialize", entry: 0 }] },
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
            start: "start", end: "end",
            rise: { start: "start", end: "ready" },
            fall: { start: "relax", end: "end" },
            depth: { type: "knee", degrees: knee, heels: "flat" },
            pitch,
          }),
          receive: grounder.glove === undefined
            ? AutoMovieMotionHumanIntercept.take(reception)
            : AutoMovieMotionHumanIntercept.takeGloved({
                ...reception, target: { type: "worn", prop: grounder.glove, site: "pocket" },
              }),
        },
      },
    };
  }
}

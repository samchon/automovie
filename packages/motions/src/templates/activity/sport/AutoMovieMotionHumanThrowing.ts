import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanIntercept } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanIntercept";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Deliveries and receptions bound to the named actions of a performance. */
export namespace AutoMovieMotionHumanThrowing {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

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
  export function pass(props: IThrow): IPlay {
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
  export function throwObject(props: IDelivery & { stride?: number }): IPlay {
    const { stride, ...rest } = props;
    return delivery("throwObject", rest, stride);
  }

  export interface IStyledThrow extends Omit<IDelivery, "prop" | "from" | "aim"> {
    ball: string;
    target: IAutoMovieMotionFrameTarget;
    /** Elevation above horizontal in degrees. */
    angle: number;
  }

  /** Let the compiler solve speed to reach the target at the given elevation. */
  export function throwBall(props: IStyledThrow): IPlay {
    const { ball, target, angle, ...rest } = props;
    return delivery("throwBall", {
      ...rest,
      prop: ball,
      aim: { type: "angle", target, elevation: angle },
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
  export function strideThrow(props: IStrideThrow): IPlay {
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

  function delivery(name: string, props: IDelivery, stride?: number): IPlay {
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
          ? { type: "entered", props: {} }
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
              travel: stride, start: "stride", time: "plant", back: "end",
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
    partner: IAutoMovieMotionPerformance.IActionKey;
    ball: string;
    /** Requested seconds after launch, or the earliest reachable meeting. */
    intercept?: number;
    /** Seconds spent absorbing the arriving ball. */
    give: number;
  }

  /** Time the approach from the same two-palm intercept used for the catch. */
  export function catchObject(props: ICatch): IPlay {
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
        base: { type: "entered", props: {} },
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
        },
        operands: {
          catch: AutoMovieMotionHumanIntercept.takePaired({
            prop: props.ball,
            against: props.partner,
            ...(props.intercept === undefined ? {} : { after: props.intercept }),
            start: "start", time: "contact", end: "end",
          }),
        },
      },
    };
  }
}

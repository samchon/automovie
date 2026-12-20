import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanRepeatBetween,
  IAutoMovieMotionHumanTravelLeaf,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChainCore } from "../human/chain/AutoMovieMotionHumanChainCore";

/** Reaches for a placed handle, mechanism or insertion socket. */
export namespace AutoMovieMotionHumanAffordance {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  /** Take the named handle and follow its carrier without acquiring the door. */
  export function openDoor(props: Required<IAutoMovieMotionHumanTravelLeaf.IParams>): IPlay {
    const { door, handle, duration, hand: side } = props;
    const target: IAutoMovieMotionFrameTarget = { type: "site", entity: door, site: handle };
    return {
      name: "openDoor",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "gripOn", name: "handle" }],
        policy: {
          family: "openDoor", decisive: "held", yields: ["head"],
          interrupts: { walk: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }] },
        },
      },
      binding: {
        timing: {
          phases: [
            {
              name: "reach", event: false,
              length: {
                type: "aimed",
                reach: { type: "effector", limb: side === "left" ? "leftArm" : "rightArm", side, target },
                target: { type: "grip", target, side },
              },
            },
            { name: "held", length: { type: "at", time: duration } },
          ],
        },
        operands: {
          handle: {
            type: "gripOn",
            props: {
              target, side, start: "start", time: "held", take: false,
              recourse: ["lean", "step"], digits: { open: "closure" },
            },
          },
        },
      },
    };
  }

  export interface IInsertion {
    type: "insert";
    prop: string;
    tip: string;
    socket: IAutoMovieMotionFrameTarget;
    side: AutoMovieHumanSide;
    depth?: number;
    withdraw: boolean;
  }

  export interface IDrive extends Pick<IAutoMovieMotionHumanGrip.IDrive, "target" | "effector" | "mechanism"> {
    type: "drive";
    /** Close the hand around a handle before motion. Omit closure for a button. */
    grip: boolean;
  }

  /** Work an articulation or place a held tip in a socket. */
  export function operate(props: (IInsertion | IDrive) & {
    manner?: IAutoMovieMotionManner;
    balance?: NonNullable<IPlay["binding"]>["balance"];
  }): IPlay {
    const { reach, stroke, parts } = props.type === "insert" ? insert(props) : drive(props);
    const grip = props.type === "drive" && props.grip;
    const cuts: readonly IAutoMovieMotionHumanInterruptRow[] = [
      { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    ];
    return {
      name: "operate",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "operation" }],
        policy: {
          family: "operate", decisive: "strokeEnd", interrupts: { stand: cuts, walk: cuts },
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "reach", length: reach, event: false },
            ...(grip ? [{
              name: "ready", length: { type: "default", key: "grip.closure" }, still: true,
            } as const] : []),
            { name: "strokeStart", length: stroke },
            { name: "relax", length: reach },
          ],
          names: {
            ...(grip ? {} : { strokeStart: ["ready"] }),
            relax: ["strokeEnd", "stroke"],
          },
          ...(props.manner === undefined ? {} : { manner: props.manner }),
        },
        groups: { operation: parts },
        ...(props.balance === undefined ? {} : { balance: props.balance }),
      },
    };
  }

  interface IOperation {
    reach: IAutoMovieMotionHumanPhasesAimed;
    stroke: IAutoMovieMotionHumanOperationLength;
    parts: readonly IAutoMovieMotionHumanOperand[];
  }

  function drive({ target, effector, mechanism, grip }: IDrive): IOperation {
    const side = effector.side;
    return {
      reach: {
        type: "aimed",
        reach: { type: "effector", limb: side === "left" ? "leftArm" : "rightArm", side, target, effector },
        target: grip ? { type: "grip", target, side, mechanism: mechanism.type } : 0,
      },
      stroke: {
        type: "operation",
        operation: { type: "gripDrive", props: { target, effector, mechanism, time: "start", holdEnd: "end" } },
      },
      parts: [{
        type: "gripDrive",
        props: {
          target, effector, mechanism, time: "ready", driveStart: "strokeStart",
          holdEnd: "strokeEnd", release: "relax", end: "end",
        },
      }],
    };
  }

  function insert({ prop, tip, side, depth, socket, withdraw }: IInsertion): IOperation {
    const home: IAutoMovieMotionFrameTarget = {
      type: "within", of: socket, ...(depth === undefined ? {} : { depth }),
    };
    const mouth: IAutoMovieMotionHumanEffectorGoal = {
      effector: { type: "held", prop, site: tip }, target: socket, align: "contact",
    };
    const stroke: IAutoMovieMotionHumanRepeatBetween = {
      type: "between", from: mouth, to: { ...mouth, target: home },
    };
    return {
      reach: {
        type: "aimed", reach: { type: "frames", from: { type: "site", entity: prop, site: tip }, to: socket },
        target: 0,
      },
      stroke: {
        type: "operation",
        operation: {
          type: "of", props: { stroke, count: 1, start: "start", end: "end", events: "home" },
        },
        ...(withdraw ? {} : { end: "home1" }),
      },
      parts: withdraw ? [
        {
          type: "reachArm",
          props: {
            side,
            stages: [
              { type: "goal", goal: mouth, start: "ready" },
              { type: "stroke", stroke, count: 1, start: "strokeStart", end: "strokeEnd" },
              { type: "goal", goal: mouth, start: "strokeEnd", end: "relax" },
            ],
            back: "end",
          },
        },
        { type: "custodyCarry", props: { prop, sides: [side], start: "start", end: "end" } },
      ] : [{
        type: "custodyPlace",
        props: {
          prop, side, target: { type: "rest", on: home }, via: tip,
          stages: [{ type: "goal", goal: mouth, start: "ready", end: "strokeStart" }],
          start: "start", time: "strokeEnd", holdEnd: "relax", end: "end",
        },
      }],
    };
  }
}

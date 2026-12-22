import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesAimed,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanRepeatBetween,
  IAutoMovieMotionHumanTravelLeaf,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { reachLength } from "../../internal/play/reachLength";
import type { AutoMovieMotionHumanChainCore } from "../human/chain/AutoMovieMotionHumanChainCore";

/** Reaches for a placed handle, mechanism or insertion socket. */
export namespace AutoMovieMotionHumanAffordance {
  export type IPlay = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  /** Take the named handle and follow its carrier without acquiring the door. */
  export function openDoor(
    props: Required<IAutoMovieMotionHumanTravelLeaf.IParams> & {
      /** Seconds or steady pace from entry to the handle. Omit for compiler aimed reach timing. */
      reach?: IAutoMovieMotionHumanReachTiming;
    },
  ): IPlay {
    const { door, handle, duration, hand: side } = props;
    const target: IAutoMovieMotionFrameTarget = { type: "site", entity: door, site: handle };
    const aimed: IAutoMovieMotionHumanPhasesAimed = {
      type: "aimed",
      reach: { type: "effector", limb: side === "left" ? "leftArm" : "rightArm", side, target },
      target: { type: "grip", target, side },
    };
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
            { name: "reach", event: false, length: reachLength(props.reach, aimed) },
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
    /**
     * Whether the held prop comes back out of the socket, or stays seated while
     * the hand lets go and backs away `retreat` metres along the socket axis.
     */
    outcome: { type: "withdraw" } | { type: "seat"; retreat: number };
    /** Seconds or steady pace from entry to the socket mouth. Omit for compiler aimed timing. */
    reach?: IAutoMovieMotionHumanReachTiming;
    /**
     * Seconds for the insertion stroke. Omit for compiler operation timing.
     *
     * @exclusiveMinimum 0
     */
    stroke?: number;
    /**
     * Linear insertion speed along the socket axis in metres per second.
     *
     * @exclusiveMinimum 0
     */
    speed?: number;
    /**
     * Full insert-and-withdraw cycle period in seconds for the insertion operation.
     *
     * @exclusiveMinimum 0
     */
    cycleSeconds?: number;
    /** Seconds or steady pace to withdraw the hand after the stroke. Omit to match `reach`. */
    relax?: IAutoMovieMotionHumanReachTiming;
  }

  export interface IDrive extends Pick<IAutoMovieMotionHumanGrip.IDrive, "target" | "effector" | "mechanism"> {
    type: "drive";
    /** Seconds or steady pace from entry to the target. Omit for compiler aimed timing. */
    reach?: IAutoMovieMotionHumanReachTiming;
    /**
     * Seconds to close the hand around a handle before driving. Omit to press
     * without a grip, as on a button.
     *
     * @minimum 0
     */
    gripClosed?: number;
    /**
     * Seconds to drive the mechanism through its travel. Omit for compiler operation timing.
     *
     * @exclusiveMinimum 0
     */
    stroke?: number;
    /** Seconds or steady pace to withdraw the hand after releasing. Omit to match `reach`. */
    relax?: IAutoMovieMotionHumanReachTiming;
  }

  /** Work an articulation or place a held tip in a socket. */
  export function operate(props: (IInsertion | IDrive) & {
    manner?: IAutoMovieMotionManner;
    balance?: NonNullable<IPlay["binding"]>["balance"];
  }): IPlay {
    const { reach, stroke, parts } = props.type === "insert" ? insert(props) : drive(props);
    const gripClosed: number | undefined = props.type === "drive" ? props.gripClosed : undefined;
    const approachLength: IAutoMovieMotionHumanPhases.Length = reachLength(props.reach, reach);
    const relaxLength: IAutoMovieMotionHumanPhases.Length = props.relax === undefined
      ? approachLength
      : reachLength(props.relax, reach);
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
            { name: "reach", length: approachLength, event: false },
            ...(gripClosed === undefined ? [] : [{
              name: "ready", length: gripClosed, still: true,
            } as const]),
            { name: "strokeStart", length: props.stroke ?? stroke },
            { name: "relax", length: relaxLength },
          ],
          names: {
            ...(gripClosed === undefined ? { strokeStart: ["ready"] } : {}),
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

  function drive({ target, effector, mechanism, gripClosed }: IDrive): IOperation {
    const side = effector.side;
    return {
      reach: {
        type: "aimed",
        reach: { type: "effector", limb: side === "left" ? "leftArm" : "rightArm", side, target, effector },
        target: gripClosed === undefined ? 0 : { type: "grip", target, side, mechanism: mechanism.type },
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

  function insert({ prop, tip, side, depth, socket, outcome, speed, cycleSeconds }: IInsertion): IOperation {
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
          type: "of",
          props: {
            stroke, count: 1, start: "start", end: "end", events: "home",
            ...(speed === undefined ? {} : { speed }),
            ...(cycleSeconds === undefined ? {} : { cycleSeconds }),
          },
        },
        ...(outcome.type === "withdraw" ? {} : { end: "home1" }),
      },
      parts: outcome.type === "withdraw" ? [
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
          // The stage at the mouth is where the stroke into the socket starts.
          setback: 0, retreat: outcome.retreat,
          start: "start", time: "strokeEnd", holdEnd: "relax", end: "end",
        },
      }],
    };
  }
}

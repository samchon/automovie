import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHoldHandles,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSupportTransfer,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody as Custody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase as Base } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Approach, grip and move a carrier with the walking body. */
export namespace AutoMovieMotionHumanCarrier {
  type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  export interface IApproachCart {
    cart: string;
    left?: string;
    right?: string;
    /** Authored floor station from which both handles must be reachable. */
    station: IAutoMovieMotionFrameTarget;
    steps: IAutoMovieMotionHumanWalkParams.ISteps;
    /** Seconds from the closing footfall to the closed grips. */
    reach: number;
  }

  /** Close both hands at the cart after the last approach footfall. */
  export function approachCart(p: IApproachCart): Play {
    return {
      name: "approachCart",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "walk", operation: "travel" },
        parts: [{ type: "inputs", name: "hands", over: ["base"] }],
        policy: { decisive: "handlesOn" },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: { type: "operation", operation: { type: "input", name: "walk" } }, fixed: true },
            { name: "reachHandles", length: p.reach, fixed: true },
          ],
          names: { end: "handlesOn" },
        },
        operands: { walk: Base.travel({ target: p.station, steps: p.steps, start: "start", end: "reachHandles" }) },
        groups: { hands: handles(p.cart, p, { start: "reachHandles", time: "end" }) },
      },
    };
  }

  /** Keep the two hands on their respective moving handles between transitions. */
  export function holdHandles(p: IAutoMovieMotionHumanHoldHandles): Play {
    return {
      name: "holdHandles",
      law: {
        type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "hands", over: ["base"] }],
        policy: { decisive: "handlesOn" },
      },
      binding: {
        timing: {
          phases: [
            { name: "reach", length: p.transition, fixed: true },
            { name: "held", length: p.duration - 2 * p.transition, fixed: true },
            { name: "letGo", length: p.transition, fixed: true },
          ],
          names: { held: "handlesOn", letGo: "handlesOff" },
        },
        groups: { hands: handles(p.on, p, { start: "start", time: "held", release: "letGo", back: "end" }) },
      },
    };
  }

  function handles(
    entity: string,
    sites: { left?: string; right?: string },
    window: { start: string; time: string; release?: string; back?: string },
  ): IAutoMovieMotionHumanOperand<string>[] {
    return (["left", "right"] as const).map((side) => ({
      type: "gripOn",
      props: {
        ...window, side, take: false,
        target: { type: "site", entity, site: sites[side] ?? `${side}Handle` },
      },
    }));
  }

  /** Preserve both docking surfaces until the compiler can admit their corner trajectories. */
  export function supportTransfer(
    value: IAutoMovieMotionHumanSupportTransfer,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return {
      success: false, value: null,
      errors: [{
        domain: "motion", severity: "error", kind: "service", performer: "", instance: 0,
        act: "supportTransfer", axis: "docking", path: "supportTransfer.docking",
        value, feasible: null, expected: "Two level surfaces maintaining the requested docking relation",
        reason: "Foot destinations alone cannot establish deck level or corner drift through trailing touchdown.",
        fix: "Supply compiler support for the measured docking interval before scheduling this transfer.",
      }],
    };
  }

  /** The destination of the walker and carrier, with independent stepping and resistance inputs. */
  export interface IParams extends IAutoMovieMotionHumanCustody.IMeasurePush {
    to: IAutoMovieVector3;
    arrival: IAutoMovieRigidTransform;
    steps: IAutoMovieMotionHumanWalkParams.ISteps;
    /** Seconds remaining at the handles after the closing footfall. */
    settle?: number;
    /** Keep the grip after the stop. */
    retain?: boolean;
    /** Seconds for the transition after the last handle window. */
    blend?: number;
  }

  export type IPushCart = Omit<IParams, "direction" | "to"> & { to?: IAutoMovieVector3 };

  /** Preserve the entry offset relative to the cart unless a separate floor mark is authored. */
  export function pushCart(p: IPushCart): Play {
    return transport("pushCart", { ...p, direction: "push" }, p.to === undefined
      ? {
          type: "kept", of: { type: "root" }, from: { type: "root", entity: p.carrier },
          to: { type: "world", transform: p.arrival },
        }
      : floorMark(p.to));
  }

  /** Move both bodies to their paired marks on the same travel clock. */
  export function push(p: IParams): Play {
    return transport("push", p, floorMark(p.to));
  }

  function floorMark(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  }

  function transport(name: string, p: Omit<IParams, "to">, target: IAutoMovieMotionFrameTarget): Play {
    const { carrier, handles, direction, resistance, arrival, steps, settle = 0, retain } = p;
    const facing = direction === "pull" ? "entry" : "path";
    const stop = settle === 0 ? "end" : "stop";
    return {
      name,
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "walk", operation: "travel" },
        parts: [{ type: "input", name: "load", operation: "custodyPush", over: ["base"] }],
        policy: { decisive: "stop" },
      },
      binding: {
        timing: {
          phases: [
            { name: "roll", length: { type: "operation", operation: { type: "input", name: "walk" } }, fixed: true },
            ...(settle === 0 ? [] : [{ name: "stop", length: settle, fixed: true }]),
          ],
          names: { end: [...(settle === 0 ? ["stop"] : []), ...(retain ? [] : ["release"])] },
        },
        ...(p.blend === undefined ? {} : {
          interrupts: retain
            ? { stand: [{ window: { start: "end", end: 1 }, kind: "inertialize", entry: 0, blend: p.blend, keep: ["grip"] }] }
            : {
                stand: [{ window: { start: "release", end: 1 }, kind: "inertialize", entry: 0, blend: p.blend }],
                walk: [{ window: { start: "release", end: 1 }, kind: "inertialize", entry: 0, blend: p.blend }],
              },
        }),
        operands: {
          walk: Base.travel({ steps, target, facing, arrivalFacing: facing, start: "roll", end: stop }),
          load: Custody.push({
            carrier, handles, direction, resistance, start: "roll", end: stop,
            path: [
              { time: "roll", pose: { type: "root", entity: carrier } },
              { time: stop, pose: arrival },
            ],
            ...(retain ? {} : { release: "end" }),
          }),
        },
      },
    };
  }
}

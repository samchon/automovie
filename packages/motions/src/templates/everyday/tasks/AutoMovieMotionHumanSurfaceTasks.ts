import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPhasesDefault,
  IAutoMovieMotionHumanTraceCircle,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrace } from "../../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Hand work on a level surface with both feet planted. */
export namespace AutoMovieMotionHumanSurfaceTasks {
  export interface IWipe {
    /** Patch centre with +Y pointing out of the surface. */
    on: IAutoMovieMotionFrameTarget;
    hand: AutoMovieHumanSide;
    /** Complete circles, starting at the near edge. */
    count: number;
    radius: IAutoMovieMotionHumanTraceCircle["radius"];
    /** Palm speed in metres per second. */
    speed: number | IAutoMovieMotionHumanPhasesDefault;
    approachSeconds: number;
    recoverSeconds: number;
    manner?: IAutoMovieMotionManner;
    balance?: IAutoMovieMotionHumanBalance;
  }

  /** Approach the near edge, wipe in contact and return the arm to rest. */
  export function wipe(p: IWipe): Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding"> {
    const trace = AutoMovieMotionHumanTrace.along({
      effector: { type: "hand", side: p.hand, surface: "palm" },
      frame: p.on,
      path: { type: "circle", radius: p.radius, turns: p.count, start: "near" },
      contact: { type: "slab", of: p.on, normal: { x: 0, y: -1, z: 0 } },
      start: "strokeStart", end: "strokeEnd", speed: p.speed,
    });
    const { effector, frame, path, contact, start, end } = trace.props;
    return {
      name: "wipe",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "stand", name: "stance" },
        parts: [{ type: "inputs", name: "wipe", over: ["base"] }],
        policy: {
          decisive: "strokeStart",
          ...(p.balance === undefined ? {} : { balance: p.balance }),
        },
      },
      binding: {
        timing: {
          phases: [
            { name: "approach", length: p.approachSeconds, event: false },
            { name: "strokeStart", length: AutoMovieMotionHumanTrace.length(trace) },
            { name: "strokeEnd", length: p.recoverSeconds },
          ],
          names: { strokeStart: "ready", strokeEnd: "relax" },
          ...(p.manner === undefined ? {} : { manner: p.manner }),
        },
        operands: { stance: AutoMovieMotionHumanBase.stand() },
        groups: {
          wipe: [AutoMovieMotionHumanReach.arm<string>({
            side: p.hand, back: "end", recourse: ["lean"],
            stages: [{
              type: "trace", effector, frame, path, align: "contact",
              ...(contact === undefined ? {} : { contact }), start, end,
            }],
          })],
        },
      },
    };
  }
}

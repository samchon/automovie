import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanMartialArt,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand as Hand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Solo forms entered from quiet standing and recovered on the original footprints. */
export namespace AutoMovieMotionHumanMartialArt {
  type Key = Omit<IAutoMovieMotionHumanBase.ISupportKey<string>, "time">;

  /** Lead sole destination, clearance in metres and timed changes of bearing in seconds. */
  export interface IStep {
    lead: AutoMovieHumanSide;
    target: IAutoMovieMotionFrameTarget;
    lift: number;
    shift: number;
    enter: number;
    ready: Key;
    exit: number;
    settle: number;
    manner?: IAutoMovieMotionManner;
    /** Seconds for a cut to standing or the next form from relax. */
    blend?: number;
  }

  export interface IBeat extends Key {
    /** Seconds from the preceding key. */
    seconds: number;
  }

  type Simple = "horseStance" | "frontStance" | "wingChunStance";
  type Linked = Exclude<IAutoMovieMotionHumanMartialArt.Kind, Simple | "chokuZuki" | "taiChiPush">;

  /** The two punch postures include the opposite fist's withdrawal to its chamber. */
  export type IForm = IStep & (
    | { kind: Simple; hold: number; hands: IAutoMovieMotionHumanHand.Shape }
    | { kind: "chokuZuki"; count: number; extend: number; pause: number; left: Key; right: Key }
    | { kind: "taiChiPush"; push: number; draw: number; extended: Key }
    | { kind: Linked; hands: IAutoMovieMotionHumanHand.Shape; outward: IBeat; inward: IBeat }
  );

  /** Step out, hold or transfer weight on the planted soles, then step back. */
  export function martialArt(
    p: IForm,
  ): Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding"> {
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "shift", length: p.shift, event: false },
      { name: "step", length: p.enter },
    ];
    const keys: IAutoMovieMotionHumanBase.ISupportKey<string>[] = [{ ...p.ready, time: "ready" }];
    if (p.kind === "chokuZuki") {
      for (const i of Array.from({ length: p.count }).keys()) {
        const stroke = `stroke${i + 1}`;
        const posture = i % 2 === 0 ? p.right : p.left;
        phases.push(
          { name: i === 0 ? "ready" : `draw${i}`, length: p.extend },
          { name: stroke, length: p.pause, still: true },
        );
        keys.push(
          { ...posture, time: stroke, stop: true },
          { ...posture, time: i + 1 === p.count ? "relax" : `draw${i + 1}`, stop: true },
        );
      }
    } else if (p.kind === "taiChiPush") {
      phases.push({ name: "ready", length: p.push }, { name: "stroke", length: p.draw });
      keys.push({ ...p.extended, time: "stroke" }, { ...p.ready, time: "relax" });
    } else if ("hold" in p) {
      phases.push({ name: "ready", length: p.hold, still: true });
      keys.push({ ...p.ready, time: "relax" });
    } else {
      const { seconds: push, ...outward } = p.outward;
      const { seconds: draw, ...inward } = p.inward;
      phases.push({ name: "ready", length: push }, { name: "stroke", length: draw });
      keys.push({ ...outward, time: "stroke" }, { ...inward, time: "relax" });
    }
    phases.push({ name: "relax", length: p.exit }, { name: "returned", length: p.settle });
    keys.push({ time: "end", posture: "entered" });
    const shape = p.kind === "chokuZuki" ? "fist" : p.kind === "taiChiPush" ? "flat" : p.hands;
    const foot = { type: "foot", side: p.lead, point: "sole" } as const;
    const cut: IAutoMovieMotionHumanInterruptRow = {
      kind: "inertialize", window: { start: "relax", end: 1 }, entry: 0,
      ...(p.blend === undefined ? {} : { blend: p.blend }),
    };
    return {
      name: "martialArt",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "stance", operation: "support" },
        parts: [{ type: "inputs", name: "hands", over: ["base"] }],
        policy: { decisive: "ready" },
      },
      binding: {
        family: p.kind,
        timing: { phases, ...(p.manner === undefined ? {} : { manner: p.manner }) },
        ...(p.blend === undefined ? {} : { interrupts: { stand: [cut], martialArt: [cut] } }),
        operands: {
          stance: Base.support<string>({
            keys, ends: "standing",
            contacts: [
              { effector: { type: "foot", side: p.lead === "left" ? "right" : "left", point: "sole" } },
              { effector: foot, end: "step", lift: p.lift },
              { effector: foot, target: p.target, start: "ready", end: "relax", lift: p.lift },
              { effector: foot, start: "returned", lift: p.lift,
                target: { type: "site", site: p.lead === "left" ? "soleLeft" : "soleRight" } },
            ],
          }),
        },
        groups: {
          hands: (["left", "right"] as const).map((side) =>
            Hand.shape({ side, shape, start: "start", end: "end" })),
        },
      },
    };
  }
}

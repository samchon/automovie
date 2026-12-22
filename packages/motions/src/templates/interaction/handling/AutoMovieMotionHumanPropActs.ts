import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPushPull,
  IAutoMovieMotionHumanRelease,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody as Custody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanBase as Base } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Open a hand, move a load or press it in place. */
export namespace AutoMovieMotionHumanPropActs {
  type Play = Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">;

  export interface IRelease extends IAutoMovieMotionHumanRelease.IParams {
    hand: AutoMovieHumanSide;
    /** Seconds before the grip opens. */
    before: number;
    /** Seconds of continued performance after release. */
    after: number;
  }

  /** A held object inherits hand velocity. A launcher adds speed along the projectile's own line. */
  export function release({ hand, prop, launch, before, after }: IRelease): Play {
    const parts: IAutoMovieMotionHumanOperand<string>[] = [];
    if (prop !== undefined || launch === undefined)
      parts.push(Custody.prepareLaunch({
        ...(prop === undefined ? {} : { prop }),
        sides: [hand], time: "open", aim: { type: "inherit" },
      }));
    if (launch !== undefined)
      parts.push(Custody.loose({ ...launch, side: hand, time: "open" }));
    return {
      name: "release",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "release", over: ["base"] }],
        policy: { decisive: "open" },
      },
      binding: {
        timing: {
          phases: [
            { name: "before", length: before, event: false, fixed: true },
            { name: "open", length: after, fixed: true },
          ],
        },
        groups: { release: parts },
      },
    };
  }

  /**
   * Handle forces of cart pushing and pulling, newtons, at the three levels
   * measured by Lett and McGill (2006), Ergonomics 49(9), 895-908.
   */
  export const FORCES = { LIGHT: 45.5, MODERATE: 222.5, HEAVY: 400.5 } as const;

  /** The clock to enter pressure and recover from it, in seconds. */
  export type IPushPull = {
    set: number;
    recover: number;
    blend?: number;
  } & (IAutoMovieMotionHumanPushPull.IPress | (IAutoMovieMotionHumanPushPull.ITravel & {
    steps: IAutoMovieMotionHumanWalkParams.ISteps;
  }));

  /** Declare the handle load independently of the performer's authored steps. */
  export function pushPull(p: IPushPull): Play {
    const start = p.moves === false ? "press" : "roll";
    const route = p.moves === false ? undefined : Base.travel({
      target: { type: "world", transform: { position: p.to, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      facing: p.way === "pull" ? "entry" : "path",
      arrivalFacing: p.way === "pull" ? "entry" : "path",
      steps: p.steps, start, end: "release",
    });
    const cut: IAutoMovieMotionHumanInterruptRow = {
      window: { start: "release", end: 1 }, kind: "inertialize", entry: 0,
      ...(p.blend === undefined ? {} : { blend: p.blend }),
    };
    return {
      name: "pushPull",
      law: {
        type: "human", timing: { type: "input" },
        base: route === undefined ? { type: "enteredStanding", props: {} }
          : { type: "input", name: "travel", operation: "travel" },
        parts: [{ type: "input", name: "load", operation: "custodyPush", over: ["base"] }],
        policy: { decisive: p.moves === false ? "press" : "release" },
      },
      binding: {
        timing: {
          phases: [
            { name: "set", length: p.set, fixed: true, event: false },
            {
              name: start, fixed: true,
              length: p.moves === false ? p.duration
                : { type: "operation", operation: { type: "input", name: "travel" } },
            },
            { name: "release", length: p.recover, fixed: true },
          ],
        },
        operands: {
          ...(route === undefined ? {} : { travel: route }),
          load: Custody.push({
            carrier: p.prop, direction: p.way,
            handles: [
              { side: "left", site: p.left ?? "left" },
              { side: "right", site: p.right ?? "right" },
            ],
            resistance: { type: "force", newtons: p.force },
            contact: p.moves === false ? "palm" : "grip",
            set: "start", start, end: "release", release: "release",
          }),
        },
        ...(p.blend === undefined ? {} : { interrupts: { stand: [cut], walk: [cut] } }),
      },
    };
  }
}

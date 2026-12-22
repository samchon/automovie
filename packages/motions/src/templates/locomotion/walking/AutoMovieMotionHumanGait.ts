import type {
  IAutoMovieMotionHumanApproach,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import { AutoMovieMotionHumanStep } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanPace as Pace } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanPace";
import { AutoMovieMotionHumanProxemics as Proxemics } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanProxemics";

/** Routes whose clock runs from the same travel operation that places the feet. */
export namespace AutoMovieMotionHumanGait {
  export type IStrideRow = Omit<IAutoMovieMotionHumanWalkParams, "pace"> &
    Required<Pick<IAutoMovieMotionHumanWalkParams, "stride" | "armSwing">>;
  export type ICarriageRow = Omit<IAutoMovieMotionHumanWalkParams, "pace"> &
    Required<Pick<IAutoMovieMotionHumanWalkParams, "elbows" | "armSwing">>;
  export type IRunRow = Omit<IAutoMovieMotionHumanRun.IParams, "pace">;
  export type IPursuit = Omit<IAutoMovieMotionHumanApproach.IParams, "from" | "at" | "track">;

  /** Keep the authored heel elevation and swing throughout the approach. */
  export function tiptoe(
    props: IAutoMovieMotionHumanWalkParams & {
      gait: NonNullable<IAutoMovieMotionHumanBase.IRoute["gait"]> & { heels: number };
    },
  ): IAutoMovieMotionHumanPlay {
    return travel("tiptoe", AutoMovieMotionHumanStep.prepareWalk(props));
  }

  /** Walk at `Pace.SLOW` with the performer's authored stride and swing. */
  export function stroll(props: IStrideRow): IAutoMovieMotionHumanPlay {
    return travel("stroll", AutoMovieMotionHumanStep.prepareWalk({ ...props, pace: Pace.SLOW }));
  }

  /** Walk at `Pace.FAST`, which keeps a walking support pattern. */
  export function hurry(props: IStrideRow): IAutoMovieMotionHumanPlay {
    return travel("hurry", AutoMovieMotionHumanStep.prepareWalk({ ...props, pace: Pace.FAST }));
  }

  /** Walk at `Pace.SLOW` on the shortened step and reduced swing stated. */
  export function trudge(props: IStrideRow): IAutoMovieMotionHumanPlay {
    return travel("trudge", AutoMovieMotionHumanStep.prepareWalk({ ...props, pace: Pace.SLOW }));
  }

  /** Walk at `Pace.NORMAL` with the authored elbow bend and arm swing. */
  export function swagger(props: ICarriageRow): IAutoMovieMotionHumanPlay {
    return travel("swagger", AutoMovieMotionHumanStep.prepareWalk({ ...props, pace: Pace.NORMAL }));
  }

  /** Take the route at `Pace.JOG`. */
  export function jog(props: IRunRow): IAutoMovieMotionHumanPlay {
    return travel("jog", AutoMovieMotionHumanStep.prepareWalk({ ...props, pace: Pace.JOG }), "run");
  }

  /** Take the route at `Pace.SPRINT`. */
  export function sprint(props: IRunRow): IAutoMovieMotionHumanPlay {
    return travel("sprint", AutoMovieMotionHumanStep.prepareWalk({ ...props, pace: Pace.SPRINT }), "run");
  }

  /** Run to the destination, respecting any intermediate floor points. */
  export function run(props: IAutoMovieMotionHumanRun.IParams): IAutoMovieMotionHumanPlay {
    return travel("run", AutoMovieMotionHumanStep.prepareWalk(props), "run");
  }

  /** Close the requested distance to the named target. */
  export function approach(props: IAutoMovieMotionHumanApproach.IParams): IAutoMovieMotionHumanPlay {
    return travel("approach", AutoMovieMotionHumanStep.approach(props));
  }

  /** Match pace from behind at `Proxemics.SOCIAL`. */
  export function follow(props: IPursuit): IAutoMovieMotionHumanPlay {
    return travel("follow", AutoMovieMotionHumanStep.approach({
      ...props, from: "behind", at: Proxemics.SOCIAL, track: "pace",
    }));
  }

  /** Match pace on the target's left at `Proxemics.PERSONAL`. */
  export function escort(props: IPursuit): IAutoMovieMotionHumanPlay {
    return travel("escort", AutoMovieMotionHumanStep.approach({
      ...props, from: "left", at: Proxemics.PERSONAL, track: "pace",
    }));
  }

  /** Stop in front of the target at `Proxemics.FACE_TO_FACE`. */
  export function confront(props: IPursuit): IAutoMovieMotionHumanPlay {
    return travel("confront", AutoMovieMotionHumanStep.approach({
      ...props, from: "front", at: Proxemics.FACE_TO_FACE,
    }));
  }

  /** Walk to the requested floor position and turn to the arrival heading. */
  export function walk(props: IAutoMovieMotionHumanWalkParams): IAutoMovieMotionHumanPlay {
    return travel("walk", AutoMovieMotionHumanStep.prepareWalk(props));
  }

  function travel(
    name: string,
    { operation }: ReturnType<typeof AutoMovieMotionHumanStep.prepareWalk>,
    family: "run" | "walk" = "walk",
  ): IAutoMovieMotionHumanPlay {
    const moving: readonly IAutoMovieMotionHumanInterruptRow[] = [
      { window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 },
    ];
    const settled: readonly IAutoMovieMotionHumanInterruptRow[] = [
      { window: { start: "lastFootfall", end: 1 }, kind: "inertialize", entry: 0 },
    ];
    return {
      name,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "input", operation: "travel", name: "route" },
        parts: [],
        policy: {
          family,
          yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
          interrupts: {
            any: settled, walk: moving, run: moving, jump: moving,
            ...(family === "walk"
              ? { stand: moving, approach: moving }
              : {
                  stand: settled, dunk: moving, fosburyFlop: moving,
                  slidingTackle: moving, goalkeeperDive: moving,
                }),
          },
        },
      },
      binding: {
        timing: {
          phases: [{
            name: "travel",
            length: { type: "operation", operation: { type: "input", name: "route" } },
            fixed: true,
            event: false,
          }],
        },
        operands: { route: operation },
      },
    };
  }
}

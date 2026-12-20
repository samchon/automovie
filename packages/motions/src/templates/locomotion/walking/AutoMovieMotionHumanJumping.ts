import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanJump,
  IAutoMovieMotionHumanJumpAirborne,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanFlight as Flight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Leaps from a stance or a walk onto a chosen spot. */
export namespace AutoMovieMotionHumanJumping {
  export interface IJump extends Omit<IAutoMovieMotionHumanJump.IParams, "rotation"> {
    /** The foot bearing the last push. */
    foot: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule;
    /** Rise in metres above the launch support. */
    apex: number;
    /** Time on the launch foot before takeoff, seconds. */
    push: number;
    /** Time to absorb the landing and stand, seconds. */
    recover: number;
    /** Signed turns and the body shape maintained between closing and opening. */
    rotation?: IAutoMovieMotionHumanJumpAirborne.IRotation & {
      shape: "straight" | IAutoMovieMotionHumanExerciseKey.IShape;
    };
  }

  /** Leave one foot, clear both feet at the apex and settle over the world mark. */
  export function jump(
    props: IJump,
  ): Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding"> {
    const { to, on, foot, apex, rotation, manner } = props;
    const land: IAutoMovieMotionFrameTarget = {
      type: "world", transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const launch: IAutoMovieMotionHumanFlightCourse = {
      type: "course", start: "support", end: land, apex,
    };
    const arc = {
      start: "takeoff", end: "touchdown", launch, land, landing: "feet",
    } as const;
    const flight = rotation === undefined
      ? Flight.arc(arc)
      : Flight.rotate({
          ...arc, shape: rotation.shape,
          turns: {
            somersaults: (rotation.way === "backward" || rotation.way === "right" ? -1 : 1)
              * (rotation.somersault ?? 0),
            axis: rotation.way === "left" || rotation.way === "right" ? "sagittal" : "transverse",
            ...(rotation.twist === undefined ? {} : { twists: rotation.twist }),
          },
        });
    return {
      name: "jump",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", name: "push", operation: "flightTakeoff" },
        parts: [{ type: "inputs", name: "leap", over: ["base"], chained: true }],
        policy: { decisive: "takeoff" },
      },
      binding: {
        timing: {
          phases: [
            { name: "push", length: props.push, event: false },
            { name: "takeoff", length: { type: "operation", operation: flight }, fixed: true },
            { name: "touchdown", length: props.recover },
          ],
          names: { end: "settled" },
          ...(manner === undefined ? {} : { manner }),
        },
        operands: { push: Flight.takeoff({ start: "start", time: "takeoff", feet: foot, launch }) },
        groups: {
          leap: [
            flight,
            Flight.land({
              time: "touchdown", end: "end", feet: "both",
              ...(on === undefined ? {} : { on: { kind: "prop", subject: on } }),
            }),
          ],
        },
      },
    };
  }
}

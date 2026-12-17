import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRepeat,
  IAutoMovieMotionHumanTool,
  IAutoMovieMotionHumanTraceCircle,
} from "@automovie/interface";

import { faceHumanToolWork } from "./faceHumanToolWork";

/**
 * State where a tool's face meets its work, the cycle it repeats there and how
 * long the cycles last.
 *
 * Without a measured period, a screwdriver turns on a 0.7 s cycle.
 *
 * @see Leventhal et al. 2010, J Hand Surg Am 35:1097: a hammer's 70 degree windup
 * @see Petrič et al. 2017, Front Comput Neurosci 11:45: hammering at 2 Hz
 * @see Starke and Baber 2017, PLOS ONE 12:e0173281, experiment 5: sawing at 2 Hz
 *   with strokes of half the forearm
 * @see Bano, Mallick and Khan 2013, Int J Ergonomics 4:1: a comfortable 60 degree
 *   turn, 30 each way
 */
export function declareHumanToolStroke({
  tool,
  prop,
  on,
  count = 4,
}: Pick<
  IAutoMovieMotionHumanTool.ICycles,
  "tool" | "prop" | "on" | "count"
>): IHumanToolStroke {
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop,
    site: "face",
  };
  const work: IAutoMovieMotionFrameTarget = faceHumanToolWork(tool, on);
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector,
    target: work,
    align: "contact",
  };
  switch (tool) {
    case "hammer":
      return {
        goal,
        stroke: { type: "pivot", goal: work, about: "wrist", angle: 70 },
        count,
        length: 0.5 * count,
      };
    case "saw": {
      const sloped: IAutoMovieMotionHumanEffectorGoal = {
        ...goal,
        tolerance: { rotation: { type: "angle", degrees: 20 } },
      };
      return {
        goal: sloped,
        stroke: {
          type: "between",
          from: { ...sloped, target: alongSaw(work, -0.25) },
          to: { ...sloped, target: alongSaw(work, 0.25) },
        },
        count,
        length: 0.5 * count,
      };
    }
    case "screwdriver":
      return {
        goal,
        stroke: { type: "twist", effector, angle: 30 },
        count,
        length: 0.7 * count,
      };
    case "stir": {
      const spoon: IAutoMovieMotionHumanEffectorHeld = {
        ...effector,
        axis: { from: "grip", to: "face" },
      };
      const rim: IAutoMovieMotionFrameTargetSite = {
        type: "site",
        ...(on.type === "site" ? { entity: on.entity } : {}),
        site: "rim",
      };
      const bowl: IAutoMovieMotionFrameTarget = {
        type: "between",
        a: on,
        b: rim,
        axes: "world",
      };
      const circle: IAutoMovieMotionHumanTraceCircle = {
        type: "circle",
        radius: { site: rim, measure: "radius", share: 0.5 },
      };
      return {
        goal: {
          effector: spoon,
          target: { type: "proportional", of: bowl, pitch: 90 },
          align: "frame",
        },
        stroke: { type: "trace", effector: spoon, path: circle, frame: bowl },
        count,
        length: {
          type: "operation",
          operation: {
            type: "traceAlong",
            props: {
              effector: spoon,
              path: { ...circle, turns: count },
              frame: bowl,
              start: "start",
              end: "end",
            },
          },
        },
      };
    }
  }
}

/** A tool's contact with the work and the cycles repeated on it. */
export interface IHumanToolStroke {
  /** The contact the cycles start from. */
  goal: IAutoMovieMotionHumanEffectorGoal;

  /** One cycle. */
  stroke: IAutoMovieMotionHumanRepeat.IStroke;

  /** How many cycles. */
  count: number;

  /** How long all the cycles last. */
  length: IAutoMovieMotionHumanPhases.Length;
}

/** A point of the cut a share of the forearm along the blade. */
function alongSaw(
  of: IAutoMovieMotionFrameTarget,
  forearm: number,
): IAutoMovieMotionFrameTarget {
  return { type: "proportional", of, z: { shares: { forearm } } };
}

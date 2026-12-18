import type {
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanTool,
} from "@automovie/interface";

import type { HumanToolPhase } from "./HumanToolPhase";
import { declareHumanToolStroke } from "./declareHumanToolStroke";
import type { IHumanToolStroke } from "./IHumanToolStroke";

/** Bring a held tool to its work, repeat its cycles and return the arm. */
export function declareHumanToolArm(
  props: IAutoMovieMotionHumanTool.ICycles,
): IAutoMovieMotionHumanPartReachArm<HumanToolPhase | "end"> {
  const { goal, stroke, count }: IHumanToolStroke = declareHumanToolStroke(props);
  return {
    type: "reachArm",
    props: {
      side: props.side,
      stages: [
        { type: "goal", goal, start: "ready" },
        {
          type: "stroke",
          stroke,
          effector: goal.effector,
          count,
          start: "ready",
          end: "recover",
          events: "contact",
        },
      ],
      back: "end",
    },
  };
}

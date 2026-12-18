import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTool,
} from "@automovie/interface";

import type { HumanToolPhase } from "./HumanToolPhase";
import { declareHumanToolStroke } from "./declareHumanToolStroke";
import type { IHumanToolStroke } from "./IHumanToolStroke";

/** Time the approach, the cycles and the return of work with a held tool. */
export function declareHumanToolClock(
  props: Omit<IAutoMovieMotionHumanTool.ICycles, "side">,
): IAutoMovieMotionHumanPhases.ISequence<HumanToolPhase> {
  const { goal, ...cycles }: IHumanToolStroke = declareHumanToolStroke(props);
  const face: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: props.prop,
    site: "face",
  };
  return {
    phases: [
      {
        name: "approach",
        length: {
          type: "aimed",
          reach: { type: "frames", from: face, to: goal.target },
          target: 0,
        },
        event: false,
      },
      {
        name: "ready",
        length: {
          type: "operation",
          operation: {
            type: "of",
            props: {
              ...cycles,
              effector: goal.effector,
              start: "start",
              end: "end",
            },
          },
        },
      },
      {
        name: "recover",
        length: {
          type: "transport",
          reach: { type: "frames", from: face, to: goal.target },
        },
      },
    ],
    ...(props.manner === undefined ? {} : { manner: props.manner }),
  };
}

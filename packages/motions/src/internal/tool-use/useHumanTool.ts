import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTool,
  IAutoMovieMotionHumanUseTool,
} from "@automovie/interface";

import { actWithHolder } from "../prop-custody/actWithHolder";
import { resolveRelativeHumanReferencePoint } from "../reference-frames/resolveRelativeHumanReferencePoint";
import { TOOL_USE } from "./TOOL_USE";
import { declareHumanToolArm } from "./declareHumanToolArm";
import { declareHumanToolClock } from "./declareHumanToolClock";

/** Work with the tool this occurrence names. */
export function useHumanTool(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>,
): ReturnType<typeof TOOL_USE> {
  const { hand, ...params }: IAutoMovieMotionHumanUseTool.IParams = context.params;
  const props: Omit<IAutoMovieMotionHumanTool.ICycles, "side"> = {
    ...params,
    on: resolveRelativeHumanReferencePoint(context, params.on),
  };
  return TOOL_USE(context, {
    timing: declareHumanToolClock(props),
    groups: [
      [
        {
          type: "custodyTool",
          props: {
            prop: props.prop,
            ...(hand === undefined ? {} : { side: hand }),
            tip: "face",
            from: "grip",
          },
        },
        actWithHolder(props.prop, hand, (side) =>
          declareHumanToolArm({ ...props, side })),
        actWithHolder(props.prop, hand, (side) => ({
          type: "custodyCarry",
          props: { prop: props.prop, sides: [side], start: "start", end: "end" },
        })),
      ],
    ],
  });
}

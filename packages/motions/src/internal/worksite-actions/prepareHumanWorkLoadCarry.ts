import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import type { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareWorkLoadCarry } from "./prepareWorkLoadCarry";

/**
 * Plan the rigid load course on each holder's shared clock.
 *
 * @see https://stacks.cdc.gov/view/cdc/213018
 * @see https://www.ferno.com/product/paraguard%E2%84%A2-excel-rescue-stretcher?hl=en-us
 * @see https://github.com/blender/blender/blob/2cf106e232cc15a1ce7848a16ec3a9c09bcc17ed/source/blender/blenkernel/intern/constraint.cc#L1137-L1142
 */
export function prepareHumanWorkLoadCarry(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICarryWorkLoad>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const {
    load, frame, departure, arrival, holders, route, travelSeconds, settleSeconds,
  }: AutoMovieMotionHumanTasks.ICarryWorkLoad = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<AutoMovieMotionHumanTasks.WorkCarryInstant>, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "carry", length: travelSeconds, fixed: true },
        { name: "carried", length: settleSeconds, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<AutoMovieMotionHumanTasks.WorkCarryInstant> = timing.value;
  const entered: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!entered.success || !planted.success) return withContactWarnings({
    success: false, value: null,
    errors: [...(entered.success ? [] : entered.errors), ...(planted.success ? [] : planted.errors)],
  }, timing, entered, planted);
  // The holders stay on the entered stance unless a route walks them.
  return withContactWarnings(
    prepareWorkLoadCarry[route === undefined ? "entered" : "travel"](context, {
      clocks: [phases],
      operands: [
        ...(route === undefined ? [] : [{
          type: "travel" as const,
          props: { ...route, armSwing: 0, start: "carry" as const, end: "carried" as const },
        }]),
        {
          type: "custodyShare",
          props: {
            prop: load,
            frame,
            holders,
            path: [
              { time: "carry", pose: departure },
              { time: "carried", pose: arrival },
            ],
          },
        },
      ],
    }),
    timing,
    entered,
    planted,
  );
}

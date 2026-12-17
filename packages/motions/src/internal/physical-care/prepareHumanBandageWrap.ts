import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPhases,
  type AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { compileMotionFoundation } from "../motion-compiler/composition/compileMotionFoundation";
import { prepareHumanBaseWithPart } from "../part-composition/prepareHumanBaseWithPart";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";
import { prepareBandageWrapping } from "./prepareBandageWrapping";

/**
 * Follow a staged limb with the held roll's material site.
 *
 * @see https://www.stjohn.org.nz/first-aid/first-aid-library/immediate-first-aid1/dressings-and-bandages/
 */
export function prepareHumanBandageWrap(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IWrapBandage>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { roll, site, limb, path, seconds }: AutoMovieMotionHumanTasks.IWrapBandage = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<"start" | "wrap" | "wrapped" | "end">, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "wrap", length: seconds, fixed: true },
        { name: "wrapped", length: 0, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<"start" | "wrap" | "wrapped" | "end"> = timing.value;
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: roll,
    site,
  };
  const holder: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(
    context,
    effector,
  );
  if (!holder.success)
    return prepareHumanBaseWithPart<"wrap" | "wrapped">(context, {
      clocks: [phases],
      parts: [compileMotionFoundation("entered")(context, phases), holder],
    });
  // A refused carry publishes only its prefix, without the timing findings.
  return prepareBandageWrapping(context, {
    clocks: [phases],
    operands: [
      {
        type: "custodyCarry",
        get props(): IAutoMovieMotionHumanPartCustodyCarry<"start" | "wrap" | "wrapped" | "end">["props"] {
          return {
            prop: roll,
            sides: [holder.value],
            start: "start",
            end: "end",
          };
        },
      },
      {
        type: "traceAlong",
        get props(): IAutoMovieMotionHumanPartTraceAlong<"start" | "wrap" | "wrapped" | "end">["props"] {
          return { start: "wrap", end: "wrapped", frame: limb, effector, path };
        },
      },
    ],
    ...(timing.warnings === undefined ? {} : { assemblyWarnings: timing.warnings }),
    get interrupts(): ReturnType<typeof prepareRepeatGripCut> {
      return prepareRepeatGripCut("wrapBandage");
    },
  });
}

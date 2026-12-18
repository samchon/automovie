import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesSplit,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";
import { measurePhaseMember } from "./measurePhaseMember";

/** One side of a whole cut after its lead, which never takes more than `most` of it. */
export function measurePhaseSplit(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: IAutoMovieMotionHumanPhasesSplit,
): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
  const most: number = length.most ?? 1;
  if (!(most > 0 && most <= 1))
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.most`,
      value: most,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: "the lead takes a share of the whole above 0 and up to 1",
      fix: "give the greatest share as a fraction of the whole",
    }, context.offset);
  const whole: ReturnType<typeof measurePhaseMember> = measurePhaseMember(
    context,
    `${axis}.of`,
    length.of,
  );
  if (!whole.success) return whole;
  const lead: ReturnType<typeof measurePhaseMember> = measurePhaseMember(
    context,
    `${axis}.lead`,
    length.lead,
  );
  if (!lead.success) return withContactWarnings(lead, whole);
  const cut: number = Math.min(lead.value.duration, most * whole.value.duration);
  return withContactWarnings<IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null>>(
    {
      success: true,
      value: {
        duration: length.take === "lead" ? cut : whole.value.duration - cut,
        uses: [...whole.value.uses, ...lead.value.uses],
      },
    },
    whole,
    lead,
  );
}

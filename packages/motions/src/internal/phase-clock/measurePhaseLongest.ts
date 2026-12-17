import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesLongest,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";
import { measurePhaseMember } from "./measurePhaseMember";

/** The longest of several lengths, with everything any of them read. */
export function measurePhaseLongest(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: IAutoMovieMotionHumanPhasesLongest,
): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
  if (length.of.length === 0)
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.of`,
      value: 0,
      reason: "there is no length to compare",
      fix: "give at least one length",
    }, context.offset);
  const warnings: IAutoMovieMotionError[] = [];
  const measured: IPhaseTimingMeasured[] = [];
  for (const [i, member] of length.of.entries()) {
    const each: ReturnType<typeof measurePhaseMember> = measurePhaseMember(
      context,
      `${axis}.of[${i}]`,
      member,
    );
    warnings.push(...(each.warnings ?? []));
    if (!each.success) return { ...each, ...notices() };
    measured.push(each.value);
  }
  return {
    success: true,
    value: {
      duration: Math.max(...measured.map(({ duration }) => duration)),
      uses: measured.flatMap(({ uses }) => uses),
    },
    ...notices(),
  };

  function notices(): { warnings?: IAutoMovieMotionError[] } {
    return warnings.length === 0 ? {} : { warnings };
  }
}

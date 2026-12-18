import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { gripWidth } from "../grip/gripWidth";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { entersOneFooted } from "../motion-compiler/composition/entersOneFooted";
import type { IHumanOperationScope } from "../motion-compiler/timing/IHumanOperationScope";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { settleHumanQuantity } from "../seeded-variation/settleHumanQuantity";
import { varyAccuracy as varyHumanAccuracy } from "../motion-compiler/variation/varyAccuracy";
import { varyTransport as varyHumanTransport } from "../motion-compiler/variation/varyTransport";
import type { AnchoredPhaseLength } from "./AnchoredPhaseLength";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";
import { admitPhaseDuration } from "./admitPhaseDuration";
import { measurePhaseEntered } from "./measurePhaseEntered";
import { measurePhaseLongest } from "./measurePhaseLongest";
import { measurePhaseMember } from "./measurePhaseMember";
import { measurePhaseOperation } from "./measurePhaseOperation";
import { measurePhaseSided } from "./measurePhaseSided";
import { measurePhaseSplit } from "./measurePhaseSplit";
import { measurePhaseTravel } from "./measurePhaseTravel";
import { readPacedPhaseLength } from "./readPacedPhaseLength";
import { readScaledPhaseLength } from "./readScaledPhaseLength";

/**
 * A length's seconds other than an anchored phase's: as given; the
 * performer's time for an aimed or a free-space movement; or a declared
 * quantity settled for the performer, with everything it read. A negative
 * second is refused on its axis.
 *
 * A range drawn again in one sequence, such as each beat of a ladder climb,
 * is another trial of the same quantity: `repeat` numbers it, so each
 * occurrence takes its own instance scatter while the performer's style share
 * stays the same.
 *
 * @param context The action's context.
 * @param axis The length's axis.
 * @param length The length.
 * @param repeat Earlier phases of the sequence that drew the same range.
 * @param scope What a timed operation reads besides the entry.
 * @returns The seconds and the variation reads they made.
 */
export function measurePhaseLength(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: Exclude<IAutoMovieMotionHumanPhases.Length, AnchoredPhaseLength>,
  repeat: number = 0,
  scope?: IHumanOperationScope,
): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
  if (typeof length === "number")
    return measured(admitPhaseDuration(axis, length));
  if (typeof length !== "object" || length === null)
    return refuseHumanMotion({
      kind: "parameter",
      axis,
      value: length,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
      reason: `a phase length must be a number of seconds or a timed length, not ${String(length)}`,
      fix: "give the phase a length of 0 or more seconds or a timed movement",
    });
  if (length.type === "operation")
    return measurePhaseOperation(context, axis, length, scope);
  if (
    length.type === "default" ||
    length.type === "range" ||
    length.type === "between" ||
    length.type === "choice" ||
    length.type === "latency" ||
    length.type === "anticipation" ||
    length.type === "fault" ||
    length.type === "scattered"
  ) {
    const settled: ReturnType<typeof settleHumanQuantity> = settleHumanQuantity(
      context,
      axis,
      length,
      repeat,
    );
    return settled.success
      ? withContactWarnings(
          measured(
            admitPhaseDuration(axis, settled.value.value),
            settled.value.uses,
          ),
          settled,
        )
      : settled;
  }
  if (length.type === "longest") return measurePhaseLongest(context, axis, length);
  if (length.type === "split") return measurePhaseSplit(context, axis, length);
  if (length.type === "entered") return measurePhaseEntered(context, axis, length);
  if (length.type === "sided") return measurePhaseSided(context, axis, length);
  if (length.type === "oneFooted") {
    const taken: "then" | "otherwise" = entersOneFooted(context)
      ? "then"
      : "otherwise";
    return measurePhaseMember(context, `${axis}.${taken}`, length[taken]);
  }
  if (length.type === "part") {
    const share: ReturnType<typeof settleHumanQuantity> =
      typeof length.share === "number"
        ? { success: true, value: { value: length.share, uses: [] } }
        : settleHumanQuantity(context, `${axis}.share`, length.share);
    if (!share.success) return share;
    // Every phase that divides the whole reads its first draw.
    const whole: IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> =
      measurePhaseMember(context, `${axis}.of`, length.of);
    return whole.success
      ? withContactWarnings(
          measured(
            admitPhaseDuration(axis, whole.value.duration * share.value.value),
            [...whole.value.uses, ...share.value.uses],
          ),
          share,
          whole,
        )
      : withContactWarnings(whole, share);
  }
  if (length.type === "paced")
    return measured(readPacedPhaseLength(context, axis, length));
  if (length.type === "scaled")
    return measured(readScaledPhaseLength(context, axis, length));
  if (length.type === "action-tempo")
    return measured(admitPhaseDuration(axis, length.seconds * (context.tempo ?? 1)));
  if (length.type === "parameter") {
    const value: unknown = Reflect.get(context.params, length.name);
    return typeof value === "number"
      ? measured(admitPhaseDuration(axis, value))
      : refuseHumanMotion({
          performer: context.subject,
          kind: "parameter",
          axis: length.name,
          value,
          feasible: { kind: "range", minimum: 0, maximum: null, unit: "s" },
          reason: `a phase takes its length from the parameter "${length.name}", which holds no number of seconds`,
          fix: "give the action this parameter in seconds",
        }, context.offset);
  }
  const travel: ReturnType<typeof measurePhaseTravel> = measurePhaseTravel(
    context,
    length.reach,
  );
  if (!travel.success) return travel;
  const width: ReturnType<typeof gripWidth> =
    length.type === "transport"
      ? { success: true, value: 0 }
      : typeof length.target === "number"
        ? { success: true, value: length.target }
        : gripWidth(context, length.target);
  if (!width.success) return withContactWarnings(width, travel);
  const movement: IAutoMovieMotionHumanVariation.IAccuracy = {
    distance: travel.value,
    target: width.value,
  };
  const timed: ReturnType<typeof varyHumanAccuracy> =
    length.type === "aimed"
      ? varyHumanAccuracy(context, movement)
      : varyHumanTransport(context, movement);
  return withContactWarnings<IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null>>(
    timed.success
      ? {
          ...timed,
          value: { duration: timed.value.duration, uses: timed.value.uses },
        }
      : timed,
    travel,
    width,
  );

  function measured(
    duration: IAutoMovieResult<number, IAutoMovieMotionError, null>,
    uses: readonly IAutoMovieMotionHumanVariation.IUse[] = [],
  ): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
    return duration.success
      ? { ...duration, value: { duration: duration.value, uses } }
      : duration;
  }
}

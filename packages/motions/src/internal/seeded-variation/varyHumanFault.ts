import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSkill,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanQuantitySettled } from "./IHumanQuantitySettled";
import { readHumanVariationRange } from "./readHumanVariationRange";
import { varyQuantity as varyHumanQuantity } from "../motion-compiler/variation/varyQuantity";

/**
 * How strongly a declared fault shows: its weight at the performer's skill in
 * the share of occurrences its chance gives, and none in the others.
 */
export function varyHumanFault(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  props: IAutoMovieMotionHumanVariation.IFaultProps,
): IAutoMovieResult<IHumanQuantitySettled, IAutoMovieMotionError, null> {
  const declared: readonly IAutoMovieMotionHumanVariation.IFault[] =
    (props.discipline ?? context.discipline)?.faults ?? [];
  const fault: IAutoMovieMotionHumanVariation.IFault | undefined =
    declared.find(
      ({ key }: IAutoMovieMotionHumanVariation.IFault): boolean =>
        key === props.key,
    );
  if (fault === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.key`,
      value: props.key,
      feasible: {
        kind: "alternatives",
        values: declared.map(
          ({ key }: IAutoMovieMotionHumanVariation.IFault): string => key,
        ),
      },
      reason: `the discipline declares no fault "${props.key}"`,
      fix: "declare the fault in the discipline's faults, or name a declared one",
    }, context.offset);
  const skill: IAutoMovieMotionHumanSkill = props.skill ?? context.skill;
  const weight: number = varyHumanQuantity(context, {
    range: { ...fault.weight, style: 1 },
    skill,
  }).value;
  const chance: number =
    fault.chance === undefined
      ? 1
      : readHumanVariationRange(skill, fault.chance);
  const appears: boolean =
    context.random(`variation/${props.key}/chance`).float(0) < chance;
  const value: number = appears ? Math.min(1, Math.max(0, weight)) : 0;
  return {
    success: true,
    value: {
      value,
      uses: [
        { key: `${props.key}.weight`, value, source: fault.weight.source },
        {
          key: `${props.key}.chance`,
          value: chance,
          source: (fault.chance ?? fault.weight).source,
        },
      ],
    },
  };
}

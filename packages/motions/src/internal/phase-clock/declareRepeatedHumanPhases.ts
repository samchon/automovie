import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

import type { IRepeatedHumanPhase } from "./IRepeatedHumanPhase";

/** Number the phases and keys of repeated legs between their bookends. */
export function declareRepeatedHumanPhases<Value>(
  props: IAutoMovieMotionHumanPhases.IRepeatedSpec<Value>,
): IAutoMovieMotionHumanPhases.IRepeatedTiming<Value> {
  const legs: readonly IRepeatedHumanPhase<Value>[] = Array.from(
    { length: props.count },
    (_, index: number): IRepeatedHumanPhase<Value>[] => props.steps.map(
      (
        step: IAutoMovieMotionHumanPhases.IRepeatedStep<Value>,
      ): IRepeatedHumanPhase<Value> => ({
        ...step,
        leave: `${step.leave}${index + 1}`,
        arrive: `${step.arrive}${index + 1}`,
        hold: (step.seconds === 0 ? props.hold : undefined) ?? step.hold ?? 0,
      }),
    ),
  ).flat();
  const end: IAutoMovieMotionHumanPhases.IPhase =
    typeof props.end === "string" ? { name: props.end, length: 0 } : props.end;
  const keys: IAutoMovieMotionHumanPhases.IRepeatedKey<Value>[] =
    props.first === undefined
      ? []
      : [{ time: legs[0]!.leave, value: props.first }];
  for (const [index, leg] of legs.entries()) {
    if (leg.seconds !== 0 || keys.length === 0)
      keys.push({ time: leg.arrive, value: leg.key });
    if (leg.hold !== 0)
      keys.push({
        time: legs[index + 1]?.leave ?? props.release?.name ?? end.name,
        value: leg.key,
      });
  }
  if (props.last !== undefined && props.release !== undefined)
    keys.push({ time: end.name, value: props.last });
  return {
    timing: {
      type: "sequence",
      props: {
        phases: [
          props.enter,
          ...legs.flatMap(
            (
              leg: IRepeatedHumanPhase<Value>,
            ): IAutoMovieMotionHumanPhases.IPhase[] => [
              {
                name: leg.leave,
                length: leg.seconds,
                ...(leg.fixed === undefined ? {} : { fixed: leg.fixed }),
              },
              { name: leg.arrive, length: leg.hold, still: true },
            ],
          ),
          ...(props.release === undefined ? [] : [props.release]),
          end,
        ],
        ...(props.manner === undefined ? {} : { manner: props.manner }),
      },
    },
    keys,
  };
}

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { PLANNED_EVENTS_ON_REFUSAL } from "./PLANNED_EVENTS_ON_REFUSAL";
import { admitHumanParts } from "./admitHumanParts";
import { composeHumanPreparation } from "./composeHumanPreparation";

/** Return a composed action or its independently admitted parts and findings. */
export function prepareHumanAuthoringResult(
  context: Pick<IAutoMovieMotionHumanActionContext, "subject"> &
    Partial<Pick<IAutoMovieMotionHumanActionContext, "body">>,
  props: IAutoMovieMotionHumanAuthoring.IPrepareResult,
  binding?: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "accepts" | "yields" | "family" | "balance" | "balanceWindow" | "physicalWindow" | "decisive">,
  publish?: <T>(value: T) => T,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  let keeping: boolean = true;
  const kept: IAutoMovieMotionHumanPreparedPart[] = [];
  for (const part of [props.base, ...props.parts]) {
    if (!("success" in part)) {
      if (keeping) kept.push(part);
      continue;
    }
    if (part.warnings !== undefined) warnings.push(...part.warnings);
    if (keeping && part.value !== null) kept.push(part.value);
    if (!part.success) {
      errors.push(...part.errors);
      keeping = false;
    }
  }
  const metadata: Pick<ReturnType<typeof prepareHumanAuthoringResult>, "warnings"> =
    warnings.length === 0 ? {} : { warnings };
  const [base, ...parts]: readonly IAutoMovieMotionHumanPreparedPart[] = kept;
  if (base === undefined)
    return { success: false, value: null, errors, ...metadata };
  const admitted: ReturnType<typeof admitHumanParts> =
    admitHumanParts(context, { phases: props.phases, base, parts });
  if (keeping && admitted.success) {
    const override: string | undefined = binding?.decisive;
    const value: IAutoMovieMotionHumanPrepared = composeHumanPreparation(
      {
        ...props,
        ...(override === undefined ? {} : { decisive: override }),
        base,
        parts,
      },
      binding,
      true,
      publish,
    );
    if (
      (override ??
      props.decisive) === undefined ||
      value.decisive !== undefined
    )
      return { success: true, value, ...metadata };
    return {
      success: false,
      value,
      errors: [
        toHumanMotionError({
          kind: "parameter",
          axis: "decisive",
          value: override ?? props.decisive,
          feasible: {
            kind: "alternatives",
            values: value.events.map(
              (event: IAutoMovieMotionEvent): string => event.name,
            ),
          },
          reason: `the act names no event "${override ?? props.decisive}"`,
          fix: "name the decisive instant by one of the act's events",
        }),
      ],
      ...metadata,
    };
  }
  if (!admitted.success) errors.push(...admitted.errors);
  if (admitted.value === null)
    return { success: false, value: null, errors, ...metadata };
  const {
    decisive: _decisive, interrupts: _interrupts, ...retained
  }: IAutoMovieMotionHumanAuthoring.IPrepareResult = props;
  const [keptBase, ...keptParts]: readonly [
    IAutoMovieMotionHumanPreparedPart, ...IAutoMovieMotionHumanPreparedPart[],
  ] = admitted.value;
  const value: IAutoMovieMotionHumanPrepared = composeHumanPreparation(
    {
      ...retained,
      phases: { end: props.phases.end, events: (): [] => [] },
      base: keptBase,
      parts: keptParts,
    },
    binding,
    false,
    publish,
  );
  Object.defineProperty(value, PLANNED_EVENTS_ON_REFUSAL, {
    value: props.phases.events(),
  });
  return { success: false, value, errors, ...metadata };
}

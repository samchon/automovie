import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { mean } from "./mean";
import { prepareRideSite } from "./prepareRideSite";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Prepare the world frame a carried base rides at a film second: the site, the
 * midpoint frame of two foot sites, or either averaged over one period of the
 * carrier's cycle centred on the second. The average is a fixed eight-point
 * midpoint rule over the period, positions arithmetically and rotations by
 * the normalised sum on one hemisphere, so it is a pure function of the
 * second.
 */
export function prepareRideFrame(
  context: IAutoMovieMotionHumanActionContext,
  scope: IAutoMovieMotionEntityReader.IScope,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): IAutoMovieResult<(t: number) => IAutoMovieRigidTransform, IAutoMovieMotionError, null> {
  if (props.average !== true)
    return { success: true, value: prepareRideSite(scope, props) };
  const entity: string = props.site.entity ?? context.subject;
  const cycle: IAutoMovieMotionCycle | undefined = context
    .entity?.(entity)
    ?.cycle("stride");
  if (cycle === undefined)
    return refuseHumanMotion({
      kind: "participant",
      axis: "average",
      value: "stride",
      reason: `${entity} publishes no stride cycle to average over`,
      fix: "name a cycle the carrier's plan publishes, or ride the site as it moves",
    }, context.offset);
  const stride: IAutoMovieMotionCycle = cycle;
  const site: (t: number) => IAutoMovieRigidTransform = prepareRideSite(
    scope,
    props,
  );
  const SAMPLES: number = 8;
  const ratios: readonly number[] = Array.from(
    { length: SAMPLES },
    (_: unknown, i: number): number => (i + 0.5) / SAMPLES - 0.5,
  );
  function sample(t: number): IAutoMovieRigidTransform {
    const period: number = stride.period(t);
    // A carrier at rest has an infinite period: nothing to average over.
    if (period === Infinity) return site(t);
    return mean(
      ratios.map((ratio: number): IAutoMovieRigidTransform =>
        site(t + period * ratio),
      ),
    );
  }
  return { success: true, value: sample };
}

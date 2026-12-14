import type { HumanSampledTrajectorySpans } from "./HumanSampledTrajectorySpans";
import type { IPrepareHumanSampledTrajectoryProps } from "./IPrepareHumanSampledTrajectoryProps";
import { prepareHumanSampledTrajectoryLayResult } from "./prepareHumanSampledTrajectoryLayResult";

export function prepareHumanSampledTrajectoryLay(
  props: IPrepareHumanSampledTrajectoryProps,
  clock: HumanSampledTrajectorySpans,
  fixed?: readonly (readonly (readonly number[])[])[],
): (t: number) => number[] {
  return prepareHumanSampledTrajectoryLayResult(props, clock, fixed).value;
}

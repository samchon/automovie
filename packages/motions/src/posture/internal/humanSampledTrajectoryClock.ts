import { HUMAN_SAMPLED_GAP } from "./HUMAN_SAMPLED_GAP";
import type {
  HumanSampledTrajectoryClockBands as Clock,
} from "./HumanSampledTrajectoryClockBands";
import type {
  IPrepareHumanSampledTrajectoryProps,
} from "./IPrepareHumanSampledTrajectoryProps";

function clock(
  props: Omit<IPrepareHumanSampledTrajectoryProps, "sample">,
): Clock {
  const { start, end } = props;
  const gap: number = HUMAN_SAMPLED_GAP;
  if (end - start <= gap) return [[start]];
  function inside(times: readonly number[]): number[] {
    return times
      .filter((t: number): boolean => t > start + gap && t < end - gap)
      .sort((a: number, b: number): number => a - b)
      .filter(
        (t: number, i: number, all: number[]): boolean =>
          i === 0 || t - all[i - 1]! > gap,
      );
  }
  const breaks: number[] = [start, ...inside(props.breaks ?? []), end];
  const marks: number[] = inside(props.marks ?? []);
  return breaks.slice(1).map((end, i): number[] => {
    const start: number = breaks[i]!;
    return [
      start,
      ...marks.filter(
        (t: number): boolean => t > start + gap && t < end - gap,
      ),
      end,
    ];
  });
}

export { clock as humanSampledTrajectoryClock };

import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { prepareHumanAdaptiveKnots } from "./prepareHumanAdaptiveKnots";
import type { IPrepareHumanAdaptiveKnotsKnots } from "./IPrepareHumanAdaptiveKnotsKnots";
import { HUMAN_SAMPLED_GAP } from "./HUMAN_SAMPLED_GAP";
import type { IPrepareHumanSampledTrajectoryProps } from "./IPrepareHumanSampledTrajectoryProps";
import type { IPrepareHumanSampledTrajectoryKnot } from "./IPrepareHumanSampledTrajectoryKnot";
import { joinHumanSampledKnots } from "./joinHumanSampledKnots";
import { humanSampledKnotLimit } from "./humanSampledKnotLimit";

/*
 * Prepare a value solved in preparation as a knot trajectory over an interval, its
 * knots placed by AutoKnots (Vitenti et al. 2024, arXiv:2412.13423;
 * `prepareHumanAdaptiveKnots`) to the call site's own requirement, so no knot
 * is placed by a fixed rule. Two kinds of second are forced knots: a mark,
 * where a contact changes but the value runs on (a toe-off under a lowering
 * pelvis), which the trajectory passes without stopping; and a break, where the
 * value's own rule changes (a foot's pivot at its toe-off), at which the trajectory
 * is split, so no trajectory reaches across it. AutoKnots fills each stretch
 * between two forced knots, and each piece between two breaks is the shared
 * minimum-jerk path through all its knots (`prepareHumanKnotTrajectory`, Flash and
 * Hogan 1985, J. Neurosci. 5(7):1688), at rest at its two ends. A read takes
 * the piece its second lies in and holds the interval's end values outside it.
 * Forced knots nearer than `GAP` to each other or to an end are one, and an
 * interval no longer than `GAP` holds the value at its start.
 * Parameter props: The interval, its forced knots, the value, the tolerance and the
 * knot limit.
 * Returns: The value at a second.
 */
export function prepareHumanSampledTrajectory(
  props: IPrepareHumanSampledTrajectoryProps,
): (t: number) => number[] {
  const { from: start, to: end }: IPrepareHumanSampledTrajectoryProps = props;
  const gap: number = HUMAN_SAMPLED_GAP;
  if (end - start <= gap) {
    const held: readonly number[] = props.sample(start);
    return (): number[] => [...held];
  }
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
  const pieces: IPiece[] = breaks
    .slice(1)
    .map((end: number, i: number): IPiece => {
      const start: number = breaks[i]!;
      const forced: number[] = [
        start,
        ...marks.filter(
          (t: number): boolean => t > start + gap && t < end - gap,
        ),
        end,
      ];
      const knots: IPrepareHumanSampledTrajectoryKnot[] = forced
        .slice(1)
        .flatMap(
          (b: number, j: number): IPrepareHumanSampledTrajectoryKnot[] => {
            const a: number = forced[j]!;
            const placed: IPrepareHumanAdaptiveKnotsKnots =
              prepareHumanAdaptiveKnots({
                from: a,
                to: b,
                evaluate: props.sample,
                tolerance: props.tolerance,
                maxKnots: humanSampledKnotLimit(b - a, props.step),
              });
            const stretch = placed.times.map(
              (time: number, k: number): IPrepareHumanSampledTrajectoryKnot => ({
                seconds: time,
                position: placed.values[k]!,
              }),
            );
            return j === 0 ? stretch : stretch.slice(1);
          },
        );
      return { end, trajectory: joinHumanSampledKnots(knots) };
    });
  const last: IPiece = pieces[pieces.length - 1]!;
  // A break belongs to the piece it starts, whose first knot is the value there.
  const find = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    pieces.length,
    (index: number): number => pieces[index]!.end,
  );
  return (t: number): number[] => {
    const within: number = Math.min(end, Math.max(start, t));
    return (pieces[find(within)] ?? last).trajectory(within);
  };
}

/*
 * One piece of a sampled trajectory, between two of its breaks.
 */
interface IPiece {
  /*
   * The second the piece ends at.
   */
  end: number;

  /*
   * Its trajectory through all its knots.
   */
  trajectory: (t: number) => number[];
}

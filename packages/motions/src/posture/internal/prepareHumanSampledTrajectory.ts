import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { prepareHumanAdaptiveKnots } from "./prepareHumanAdaptiveKnots";
import type { IPrepareHumanAdaptiveKnotsKnots } from "./IPrepareHumanAdaptiveKnotsKnots";
import { HUMAN_SAMPLED_GAP } from "./HUMAN_SAMPLED_GAP";
import type { IPrepareHumanSampledTrajectoryProps } from "./IPrepareHumanSampledTrajectoryProps";
import type { IPrepareHumanSampledTrajectoryKnot } from "./IPrepareHumanSampledTrajectoryKnot";
import { joinHumanSampledKnots } from "./joinHumanSampledKnots";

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
): (seconds: number) => number[] {
  const { from, to }: IPrepareHumanSampledTrajectoryProps = props;
  const gap: number = HUMAN_SAMPLED_GAP;
  if (to - from <= gap) {
    const held: readonly number[] = props.sample(from);
    return (): number[] => [...held];
  }
  function inside(seconds: readonly number[]): number[] {
    return seconds
      .filter((t: number): boolean => t > from + gap && t < to - gap)
      .sort((a: number, b: number): number => a - b)
      .filter(
        (t: number, i: number, all: number[]): boolean =>
          i === 0 || t - all[i - 1]! > gap,
      );
  }
  const breaks: number[] = [from, ...inside(props.breaks ?? []), to];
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
      const knots: IPrepareHumanSampledTrajectoryKnot[] = [];
      forced.slice(1).forEach((b: number, j: number): void => {
        const a: number = forced[j]!;
        const placed: IPrepareHumanAdaptiveKnotsKnots =
          prepareHumanAdaptiveKnots({
            from: a,
            to: b,
            evaluate: props.sample,
            tolerance: props.tolerance,
            maxKnots: humanSampledKnotLimit(b - a, props.step),
          });
        placed.times.forEach((seconds: number, k: number): void => {
          if (j === 0 || k > 0)
            knots.push({ seconds, position: placed.values[k]! });
        });
      });
      return { to: end, trajectory: joinHumanSampledKnots(knots) };
    });
  const last: IPiece = pieces[pieces.length - 1]!;
  function endAt(index: number): number {
    return pieces[index]!.to;
  }
  return (seconds: number): number[] => {
    const t: number = Math.min(to, Math.max(from, seconds));
    const index: number = AutoMovieEngineKeyframeSearch.firstAtOrAfter(
      pieces.length,
      endAt,
      t,
    );
    return (pieces[index] ?? last).trajectory(t);
  };
}

/*
 * The most knots a stretch may take for its spacing to come down to a step
 * and no further: AutoKnots starts from six uniform knots and halves a
 * sub-interval at a time, so its spacings are the stretch's fifth halved `k`
 * times, and the limit is the knots of the fewest halvings that bring that
 * spacing to the step or under it, `5 * 2^k + 1`.
 * Parameter width: The stretch's length, seconds.
 * Parameter step: The finest spacing asked, seconds.
 * Returns: The knot limit.
 */
export function humanSampledKnotLimit(width: number, step: number): number {
  const halvings: number = Math.max(
    0,
    Math.ceil(Math.log2(width / (INITIAL_SPANS * step)) - 1e-9),
  );
  return INITIAL_SPANS * 2 ** halvings + 1;
}

/*
 * The sub-intervals of AutoKnots' six uniform starting knots.
 */
const INITIAL_SPANS: number = 5;

/*
 * One piece of a sampled trajectory, between two of its breaks.
 */
interface IPiece {
  /*
   * The piece's last second.
   */
  to: number;

  /*
   * Its trajectory through all its knots.
   */
  trajectory: (seconds: number) => number[];
}

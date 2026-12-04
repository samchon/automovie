import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type {
  HumanSampledTrajectoryClockBands as Clock,
} from "./HumanSampledTrajectoryClockBands";
import type {
  IPrepareHumanAdaptiveKnotsKnots,
} from "../../internal/posture-curves/IPrepareHumanAdaptiveKnotsKnots";
import type {
  IPrepareHumanSampledTrajectoryKnot,
} from "../../internal/posture-curves/IPrepareHumanSampledTrajectoryKnot";
import type {
  IPrepareHumanSampledTrajectoryProps,
} from "./IPrepareHumanSampledTrajectoryProps";
import { humanSampledKnotLimit } from "./humanSampledKnotLimit";
import { joinHumanSampledKnots } from "../../internal/posture-curves/joinHumanSampledKnots";
import { prepareHumanAdaptiveKnots } from "../../internal/posture-curves/prepareHumanAdaptiveKnots";

function lay(
  props: IPrepareHumanSampledTrajectoryProps,
  clock: Clock,
  fixed?: readonly (readonly (readonly number[])[])[],
): (t: number) => number[] {
  const { start, end }: IPrepareHumanSampledTrajectoryProps = props;
  if (clock[0]!.length === 1) {
    const held: readonly number[] = fixed?.[0]?.[0] ?? [...props.sample(start)];
    return (): number[] => [...held];
  }
  let previous: readonly number[] | undefined;
  const pieces: IPiece[] = clock.map((forced, i): IPiece => {
    const knots: IPrepareHumanSampledTrajectoryKnot[] = forced
      .slice(1)
      .flatMap(
        (b: number, j: number): IPrepareHumanSampledTrajectoryKnot[] => {
          const a: number = forced[j]!;
          const placed: IPrepareHumanAdaptiveKnotsKnots =
            prepareHumanAdaptiveKnots({
              start: a,
              end: b,
              evaluate: (t: number): readonly number[] => {
                if (t === a) {
                  const start: readonly number[] | undefined = fixed?.[i]?.[j] ?? previous;
                  if (start !== undefined) return start;
                }
                if (t === b && fixed !== undefined) return fixed[i]![j + 1]!;
                return props.sample(t);
              },
              tolerance: props.tolerance,
              maxKnots: humanSampledKnotLimit(b - a, props.step),
            });
          previous = placed.values.at(-1)!;
          const stretch = placed.times.map(
            (time: number, k: number): IPrepareHumanSampledTrajectoryKnot => ({
              time,
              position: placed.values[k]!,
            }),
          );
          return j === 0 ? stretch : stretch.slice(1);
        },
      );
    return { end: forced.at(-1)!, trajectory: joinHumanSampledKnots(knots) };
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

export { lay as prepareHumanSampledTrajectoryLay };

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

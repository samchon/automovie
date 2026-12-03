import type {
  HumanSampledTrajectoryClockBands as Clock,
} from "./HumanSampledTrajectoryClockBands";
import type {
  IPrepareHumanSampledTrajectoryProps,
} from "./IPrepareHumanSampledTrajectoryProps";
import {
  humanSampledTrajectoryClock as clock,
} from "./humanSampledTrajectoryClock";
import {
  prepareHumanSampledTrajectoryLay as lay,
} from "./prepareHumanSampledTrajectoryLay";

/*
 * Prepare independent trajectories that read the same exact state. Each
 * track retains its own breaks, marks and adaptive tolerances. At a forced
 * endpoint all tracks starting or ending there share the state.
 */
export function prepareHumanSampledTracks<T>(
  tracks: readonly ISampledTrack<T>[],
  sample: (t: number) => T,
): ((t: number) => number[])[] {
  const clocks: readonly Clock[] = tracks.map(clock);
  const fixed: number[][][][] = clocks.map((pieces) =>
    pieces.map((piece) => new Array<number[]>(piece.length)),
  );
  const demands = new Map<number, IForcedKnot[]>();
  for (const [track, pieces] of clocks.entries())
    for (const [piece, seconds] of pieces.entries())
      for (const [knot, time] of seconds.entries()) {
        const demand: IForcedKnot = { track, piece, knot };
        const readers: IForcedKnot[] | undefined = demands.get(time);
        if (readers === undefined) demands.set(time, [demand]);
        else readers.push(demand);
      }
  // Put each exact value directly in every trajectory's forced knot slots.
  for (const [time, readers] of Array.from(demands).sort(
    ([a], [b]): number => a - b,
  )) {
    const state: T = sample(time);
    let read: number = -1;
    let position: number[] = [];
    for (const { track, piece, knot } of readers) {
      if (track !== read) {
        position = [...tracks[track]!.value(state)];
        read = track;
      }
      fixed[track]![piece]![knot] = position;
    }
  }
  return tracks.map((track, index) =>
    lay(
      { ...track, sample: (t) => track.value(sample(t)) },
      clocks[index]!,
      fixed[index],
    ),
  );
}

interface ISampledTrack<
  T,
> extends Omit<IPrepareHumanSampledTrajectoryProps, "sample"> {
  value(state: T): number[];
}

interface IForcedKnot {
  track: number;
  piece: number;
  knot: number;
}

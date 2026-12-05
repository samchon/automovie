import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { rankHumanTrack } from "./rankHumanTrack";

/** Bind input and posture references, then retain authored order within each evaluator rank. */
export function orderHumanTracks(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  inputs: readonly IAutoMovieMotionHumanPreparedInput[],
): IAutoMovieMotionHumanPreparedTrack[] {
  const ranked: readonly IRanked[] = tracks.map(
    (track: IAutoMovieMotionHumanPreparedTrack): IRanked => ({
      track,
      rank: rankHumanTrack(track),
    }),
  );
  const slots: Map<string, number> = new Map();
  let slot: number = 0;
  tracks.forEach((track: IAutoMovieMotionHumanPreparedTrack): void => {
    if (track.type === "posture") {
      const name: string = track.name;
      if (!slots.has(name)) slots.set(name, slot);
      ++slot;
    }
  });
  let sources: Map<string, number> | undefined;
  let nextInput: number = 0;
  return [0, 1, 2].flatMap(
    (rank: number): IAutoMovieMotionHumanPreparedTrack[] =>
      ranked
        .filter((entry: IRanked): boolean => entry.rank === rank)
        .map(
          ({ track }: IRanked): IAutoMovieMotionHumanPreparedTrack =>
            "input" in track && track.input !== undefined
              ? {
                  ...track,
                  source: inputSlot(track.input),
                }
              : track.type === "posture"
                ? { ...track, slot: slots.get(track.name) ?? -1 }
                : track.type === "goals"
                  ? { ...track, slot: slots.get(track.of) ?? -1 }
                  : track,
        ),
  );

  function inputSlot(name: string): number {
    const first: Map<string, number> = (sources ??= new Map());
    const found: number | undefined = first.get(name);
    if (found !== undefined) return found;
    while (nextInput < inputs.length) {
      const index: number = nextInput++;
      const key: string = inputs[index]!.name;
      if (!first.has(key)) first.set(key, index);
      if (key === name) return index;
    }
    return -1;
  }
}

interface IRanked {
  track: IAutoMovieMotionHumanPreparedTrack;
  rank: ReturnType<typeof rankHumanTrack>;
}

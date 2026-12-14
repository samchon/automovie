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
  const ranks: IAutoMovieMotionHumanPreparedTrack[][] = [[], [], []];
  let slots: Map<string, number> | undefined;
  let slot: number = 0;
  for (const track of tracks) {
    if (track.type !== "posture") continue;
    slots ??= new Map();
    if (!slots.has(track.name)) slots.set(track.name, slot);
    ++slot;
  }
  let sources: Map<string, number> | undefined;
  let nextInput: number = 0;
  for (const track of tracks) {
    const rank: IAutoMovieMotionHumanPreparedTrack[] = ranks[rankHumanTrack(
      track,
    )]!;
    if ("input" in track && track.input !== undefined)
      rank.push({ ...track, source: inputSlot(track.input) });
    else if (track.type === "posture")
      rank.push({ ...track, slot: slots?.get(track.name) ?? -1 });
    else if (track.type === "goals")
      rank.push({ ...track, slot: slots?.get(track.of) ?? -1 });
    else rank.push(track);
  }
  return ranks[0]!.concat(ranks[1]!, ranks[2]!);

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

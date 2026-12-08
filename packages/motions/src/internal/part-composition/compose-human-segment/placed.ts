import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { retimeHumanPart } from "../../prepared-motion-travel/retimeHumanPart";
import type { ISegment } from "./ISegment";

/**
 * An action's tracks and inputs on film seconds, its inputs and postures named
 * apart from every other action's. Tracks that run to its end hold there.
 *
 * The tracks come apart from the rest of the motion: a placement installed
 * after the action is first shown replaces only them.
 */
export function placed(
  { entry, offset }: Pick<ISegment, "entry" | "offset">,
  { inputs, end: duration }: Pick<IAutoMovieMotionHumanPrepared, "inputs" | "end">,
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
): IAutoMovieMotionHumanPreparedPart {
  const end: number = offset + duration;
  function name(input: string): string {
    return `${entry}:${input}`;
  }
  return prepareHumanPart({
    inputs: inputs.map(
      (
        input: IAutoMovieMotionHumanPreparedInput,
      ): IAutoMovieMotionHumanPreparedInput => ({
        ...input,
        name: name(input.name),
      }),
    ),
    tracks: retimeHumanPart(prepareHumanPart({ tracks }), {
      offset,
      scale: 1,
      sourceEnd: duration,
      targetEnd: duration,
    }).tracks.map(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): IAutoMovieMotionHumanPreparedTrack => ({
        ...track,
        ...("input" in track && track.input !== undefined
          ? { input: name(track.input) }
          : {}),
        ...(track.type === "posture" ? { name: name(track.name) } : {}),
        ...(track.type === "goals" ? { of: name(track.of) } : {}),
        end: track.end >= end - 1e-9 ? Infinity : track.end,
      }),
    ),
  });
}

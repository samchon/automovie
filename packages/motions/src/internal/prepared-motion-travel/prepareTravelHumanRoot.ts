import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanTravel } from "./IHumanTravel";
import type { IPrepareTravelHumanRootMoving as IMoving } from "./IPrepareTravelHumanRootMoving";
import { prepareTravelHumanCurve } from "./prepareTravelHumanCurve";
import { prepareTravelHumanInput } from "./prepareTravelHumanInput";

/**
 * How far the root can move between any two seconds of a span: the sum of what
 * each root track moves it, an input's turn carrying the farthest place it can
 * hold there. A weighted root track and a posture
 * read by the second are not bounded, so their travel is infinite.
 */
export function prepareTravelHumanRoot(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  speeds: readonly IHumanInputSpeed[],
): (start: number, end: number) => IHumanTravel {
  const own: readonly IMoving[] = tracks.flatMap(
    (track: IAutoMovieMotionHumanPreparedTrack): IMoving[] => {
      if (
        (track.type === "posture" && track.channels.includes("root")) ||
        (track.type === "root" &&
          (track.weight !== undefined || track.mask !== undefined))
      )
        return [{ start: track.start, end: track.end, bound: undefined }];
      if (track.type !== "root") return [];
      const read: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
        track.position,
      );
      return [
        {
          start: track.start,
          end: track.end,
          bound: {
            input: prepareTravelHumanInput(speeds, track.input),
            position: prepareTravelHumanCurve(track.position),
            rotation: prepareTravelHumanCurve(track.rotation),
            held: (t: number): number => AutoMovieCoreVector3.length(read(t)),
          },
        },
      ];
    },
  );
  return (start: number, end: number): IHumanTravel => {
    let place: number = 0;
    let turn: number = 0;
    for (const track of own) {
      if (track.end <= start || end < track.start) continue;
      if (track.bound === undefined) return { place: Infinity, turn: Infinity };
      const input: IHumanTravel = track.bound.input(start, end);
      const path: number = track.bound.position(start, end);
      place +=
        path +
        input.place +
        (input.turn === 0
          ? 0
          : input.turn * (track.bound.held(start) + path));
      turn += track.bound.rotation(start, end) + input.turn;
    }
    return { place, turn };
  };
}

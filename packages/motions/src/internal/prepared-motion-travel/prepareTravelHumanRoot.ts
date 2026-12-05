import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";
import type { IHumanTravel } from "./IHumanTravel";
import { prepareTravelHumanCurve } from "./prepareTravelHumanCurve";
import { prepareTravelHumanInput } from "./prepareTravelHumanInput";

/**
 * How far the root can move over a span: the sum of what each root track moves
 * it, an input's turn carrying the place it holds. A weighted root track and a posture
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
            held: (t: number): number => AutoMovieEngineVector3.length(read(t)),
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
      place +=
        track.bound.position(start, end) +
        input.place +
        (input.turn === 0 ? 0 : input.turn * track.bound.held(start));
      turn += track.bound.rotation(start, end) + input.turn;
    }
    return { place, turn };
  };
}

/**
 * A track that moves the root.
 */
interface IMoving {
  /** Its window's first second. */
  start: number;

  /** Its last. */
  end: number;

  /** What bounds its travel over a span; unbounded when absent. */
  bound: IBound | undefined;
}

/**
 * What bounds a track's travel.
 */
interface IBound {
  /** Its input's travel. */
  input: (start: number, end: number) => IHumanTravel;

  /** Its place's travel, metres. */
  position: (start: number, end: number) => number;

  /** Its rotation's, radians. */
  rotation: (start: number, end: number) => number;

  /** How far from its input it holds the root at a second, metres. */
  held: (t: number) => number;
}

import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareTravelHumanCurve } from "./prepareTravelHumanCurve";

/**
 * How far a joint's own tracks can turn it over a span, radians: three angles
 * turn it by no more than their sum, at most the square root of three times
 * their vector's length (Cauchy and Schwarz). A weight blends along one arc of
 * at most half a turn. An aim or a level has a live target, so it is not
 * bounded.
 */
export function prepareTravelHumanJoint(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  bone: AutoMovieHumanoidBone,
): (start: number, end: number) => number {
  const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
  const axes: number = Math.sqrt(3) * Math.PI;
  const own: readonly ITurning[] = tracks.flatMap(
    (track: IAutoMovieMotionHumanPreparedTrack): ITurning[] => {
      if (
        (track.type === "posture" && track.channels.includes(channel)) ||
        (track.type === "aim" &&
          track.chain.some(
            (link: IAutoMovieMotionHumanPreparedAim.ILink): boolean =>
              link.bone === bone,
          )) ||
        (track.type === "level" && track.bone === bone)
      )
        return [{ start: track.start, end: track.end, turn: undefined }];
      if (track.type !== "joint" || track.bone !== bone) return [];
      const angles: (start: number, end: number) => number =
        prepareTravelHumanCurve(track.angles);
      const weight: (start: number, end: number) => number =
        track.weight === undefined
          ? (): number => 0
          : prepareTravelHumanCurve(track.weight);
      const mask: (start: number, end: number) => number =
        track.mask === undefined
          ? (): number => 0
          : prepareTravelHumanCurve(track.mask);
      return [
        {
          start: track.start,
          end: track.end,
          turn: (start: number, end: number): number =>
            (axes * angles(start, end)) / 180 +
            Math.PI * (weight(start, end) + mask(start, end)),
        },
      ];
    },
  );
  return (start: number, end: number): number => {
    let turn: number = 0;
    for (const track of own) {
      if (track.end <= start || end < track.start) continue;
      if (track.turn === undefined) return Infinity;
      turn += track.turn(start, end);
    }
    return turn;
  };
}

/**
 * A track that turns the joint.
 */
interface ITurning {
  /** Its window's first second. */
  start: number;

  /** Its last. */
  end: number;

  /** How far it can turn the joint over a span, radians; unbounded when absent. */
  turn: ((start: number, end: number) => number) | undefined;
}

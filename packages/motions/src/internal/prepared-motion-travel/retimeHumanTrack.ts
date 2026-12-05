import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanFollow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionWeaponContact,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IHumanRetiming } from "../action-admission/IHumanRetiming";
import { retimeHumanCurve } from "./retimeHumanCurve";
import { retimeHumanFits } from "./retimeHumanFits";
import { retimeHumanSpan } from "./retimeHumanSpan";
import { retimeHumanTrackBase } from "./retimeHumanTrackBase";

/**
 * A track moved in time, each of its curves by the chain rule and a posture
 * read at the second it stands for.
 */
export function retimeHumanTrack(
  track: IAutoMovieMotionHumanPreparedTrack,
  retiming: IHumanRetiming,
): IAutoMovieMotionHumanPreparedTrack {
  const { offset, scale }: IHumanRetiming = retiming;
  switch (track.type) {
    case "root":
    case "prop":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        position: retimeHumanCurve(track.position, offset, scale),
        rotation: retimeHumanCurve(track.rotation, offset, scale),
      };
    case "joint":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        angles: retimeHumanCurve(track.angles, offset, scale),
      };
    case "limb":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        ...(track.inputFollow === undefined
          ? {}
          : {
              inputFollow: {
                ...track.inputFollow,
                weight: retimeHumanCurve(track.inputFollow.weight, offset, scale),
              },
            }),
        position: retimeHumanCurve(track.position, offset, scale),
        rotation: retimeHumanCurve(track.rotation, offset, scale),
        swivel: retimeHumanCurve(track.swivel, offset, scale),
        twist: retimeHumanCurve(track.twist, offset, scale),
      };
    case "compression":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        depth: retimeHumanCurve(track.depth, offset, scale),
      };
    case "posture":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        ...(track.balanceWindow === undefined || track.balanceWindow === null
          ? {}
          : {
              balanceWindow: {
                ...retimeHumanSpan(track.balanceWindow, retiming),
                ...(track.balanceWindow.phase === undefined
                  ? {}
                  : {
                      phase: retimeHumanSpan(track.balanceWindow.phase, retiming),
                    }),
                ramp: {
                  in: scale * track.balanceWindow.ramp.in,
                  out: scale * track.balanceWindow.ramp.out,
                },
              },
            }),
        ...(track.physicalWindow === undefined || track.physicalWindow === null
          ? {}
          : { physicalWindow: retimeHumanSpan(track.physicalWindow, retiming) }),
        ...(track.legsStill === undefined
          ? {}
          : {
              legsStill: {
                start: offset + scale * track.legsStill.start,
                end: offset + scale * track.legsStill.end,
              },
            }),
        ...(track.follows === undefined
          ? {}
          : {
              follows: track.follows.map(
                (
                  follow: IAutoMovieMotionHumanFollow,
                ): IAutoMovieMotionHumanFollow =>
                  retimeHumanSpan(follow, retiming),
              ),
            }),
        ...(track.still === undefined
          ? {}
          : {
              still: {
                start: offset + scale * track.still.start,
                end: offset + scale * track.still.end,
              },
            }),
        ...retimePlaced(track, retiming),
        ...retimeStop(track, retiming),
        ...retimeReads(track, retiming),
      };
    case "goals":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming),
        ...(track.fits === undefined
          ? {}
          : { fits: retimeHumanFits(track.fits, retiming) }),
      };
    case "aim":
    case "level":
      return { ...track, ...retimeHumanTrackBase(track, retiming) };
  }
}

/** The complete and channel-specific reads under a time placement. */
function retimeReads(
  reads: IAutoMovieMotionHumanPreparedPosture.IReads,
  retiming: IHumanRetiming,
): IAutoMovieMotionHumanPreparedPosture.IReads {
  const { prepareRead }: IAutoMovieMotionHumanPreparedPosture.IReads = reads;
  return {
    read: retimeRead(reads.read, retiming),
    ...(prepareRead === undefined
      ? {}
      : {
          prepareRead: (
            channels: readonly AutoMovieMotionHumanChannel[],
          ): IAutoMovieMotionHumanPreparedPosture["read"] =>
            retimeRead(prepareRead.call(reads, channels), retiming),
        }),
  };
}

/**
 * A posture's reader, read at the second it stands for.
 */
function retimeRead(
  read: IAutoMovieMotionHumanPreparedPosture["read"],
  { offset, scale }: IHumanRetiming,
): IAutoMovieMotionHumanPreparedPosture["read"] {
  return (
    ...[t, projection, evaluation]: Parameters<typeof read>
  ): IAutoMovieMotionHumanPosture =>
    read((t - offset) / scale, projection, evaluation);
}

/**
 * What a posture writes over the pose displayed, at the second it stands for.
 */
function retimePlaced(
  { placed }: IAutoMovieMotionHumanPreparedPosture,
  { offset, scale }: IHumanRetiming,
): Pick<IAutoMovieMotionHumanPreparedPosture, "placed"> {
  return placed === undefined
    ? {}
    : {
        placed: (t: number, pose: IAutoMoviePose): IAutoMoviePose | undefined =>
          placed((t - offset) / scale, pose),
      };
}

/**
 * A posture's readers under its stops, read at the second it stands for.
 */
function retimeStop(
  { stop }: IAutoMovieMotionHumanPreparedPosture,
  retiming: IHumanRetiming,
): Pick<IAutoMovieMotionHumanPreparedPosture, "stop"> {
  return stop === undefined
    ? {}
    : {
        stop: (
          contacts: readonly IAutoMovieMotionWeaponContact[],
        ): IAutoMovieMotionHumanPreparedPosture.IReads =>
          retimeReads(stop(contacts), retiming),
      };
}

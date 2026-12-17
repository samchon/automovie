import type {
  IAutoMovieMotionHumanFollow,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanRetiming } from "../action-admission/IHumanRetiming";
import { retimeHumanCurve } from "./retimeHumanCurve";
import { retimeHumanFits } from "./retimeHumanFits";
import { retimeHumanSpan } from "./retimeHumanSpan";
import { retimeHumanTrackBase } from "./retimeHumanTrackBase";
import { retimeHumanTrackPlaced as retimePlaced } from "./retimeHumanTrackPlaced";
import { retimeHumanTrackReads as retimeReads } from "./retimeHumanTrackReads";
import { retimeHumanTrackStop as retimeStop } from "./retimeHumanTrackStop";

/**
 * A track moved in time, each of its curves by the chain rule and a posture
 * read at the second it stands for.
 */
export function retimeHumanTrack(
  track: IAutoMovieMotionHumanPreparedTrack,
  retiming: IHumanRetiming,
  onLoss?: () => void,
): IAutoMovieMotionHumanPreparedTrack {
  const { offset, scale }: IHumanRetiming = retiming;
  switch (track.type) {
    case "root":
    case "prop":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming, onLoss),
        position: retimeHumanCurve(track.position, offset, scale, onLoss),
        rotation: retimeHumanCurve(track.rotation, offset, scale, onLoss),
      };
    case "joint":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming, onLoss),
        angles: retimeHumanCurve(track.angles, offset, scale, onLoss),
      };
    case "limb":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming, onLoss),
        ...(track.inputFollow === undefined
          ? {}
          : {
              inputFollow: {
                ...track.inputFollow,
                weight: retimeHumanCurve(track.inputFollow.weight, offset, scale, onLoss),
              },
            }),
        position: retimeHumanCurve(track.position, offset, scale, onLoss),
        rotation: retimeHumanCurve(track.rotation, offset, scale, onLoss),
        ...(track.wrist === undefined
          ? {}
          : { wrist: retimeHumanCurve(track.wrist, offset, scale, onLoss) }),
        swivel: retimeHumanCurve(track.swivel, offset, scale, onLoss),
        twist: retimeHumanCurve(track.twist, offset, scale, onLoss),
      };
    case "compression":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming, onLoss),
        depth: retimeHumanCurve(track.depth, offset, scale, onLoss),
      };
    case "posture":
      return {
        ...track,
        ...retimeHumanTrackBase(track, retiming, onLoss),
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
        ...retimeHumanTrackBase(track, retiming, onLoss),
        ...(track.fits === undefined
          ? {}
          : { fits: retimeHumanFits(track.fits, retiming) }),
      };
    case "aim":
    case "level":
      return { ...track, ...retimeHumanTrackBase(track, retiming, onLoss) };
  }
}

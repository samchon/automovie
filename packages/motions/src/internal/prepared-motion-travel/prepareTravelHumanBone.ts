import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePrepareChainConstants,
} from "@automovie/interface";

import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";
import type { IHumanLimbTravel } from "./IHumanLimbTravel";
import type { IHumanTravel } from "./IHumanTravel";
import type { IHumanTravelSpan } from "./IHumanTravelSpan";
import { prepareTravelHumanJoint } from "./prepareTravelHumanJoint";
import { prepareTravelHumanLimb } from "./prepareTravelHumanLimb";
import { prepareTravelHumanRoot } from "./prepareTravelHumanRoot";

/**
 * How far a bone can move over a span: its parent's travel, the turn of its own
 * joint and the lever its parent's turn has on it, or its limb's closing where
 * a limb track closes it. The motion bound of an articulated chain (fcl
 * ae86ecde, `tbv_motion_bound_visitor-inl.h`, BSD-3; Zhang, Redon, Lee and Kim
 * 2007).
 */
export function prepareTravelHumanBone(
  body: IAutoMovieMotionHumanBody,
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  speeds: readonly IHumanInputSpeed[],
  bone: AutoMovieHumanoidBone,
): (span: IHumanTravelSpan) => IHumanTravel {
  // The tracks that close the bone, the last listed first.
  const closings: readonly IClosing[] = tracks
    .flatMap((track: IAutoMovieMotionHumanPreparedTrack): IClosing[] => {
      if (track.type !== "limb") return [];
      const own: IAutoMoviePrepareChainConstants.IConstants =
        body.chains[track.limb]!;
      const segment: keyof IHumanLimbTravel | undefined =
        own.chain.upper === bone
          ? "upper"
          : own.chain.lower === bone
            ? "lower"
            : own.chain.effector === bone
              ? "end"
              : undefined;
      if (segment === undefined) return [];
      const parent: (span: IHumanTravelSpan) => IHumanTravel =
        prepareTravelHumanBone(body, tracks, speeds, own.parent!);
      const lever: number = AutoMovieEngineVector3.length(own.upperTranslation);
      const limb: (
        span: IHumanTravelSpan,
        root: IHumanTravel,
      ) => IHumanLimbTravel = prepareTravelHumanLimb(body, speeds, track);
      return [
        {
          start: track.start,
          end: track.end,
          travel: (span: IHumanTravelSpan): IHumanTravel => {
            const hung: IHumanTravel = parent(span);
            return limb(span, {
              place: hung.place + hung.turn * lever,
              turn: hung.turn,
            })[segment];
          },
        },
      ];
    })
    .reverse();
  const own: IAutoMovieBone = body.bones[AutoMovieEngineBoneIndex[bone]]!;
  const lever: number = AutoMovieEngineVector3.length(own.rest.translation);
  const joint: (start: number, end: number) => number = prepareTravelHumanJoint(
    tracks,
    bone,
  );
  const carried: (span: IHumanTravelSpan) => IHumanTravel =
    own.parent === null
      ? prepareRooted(tracks, speeds)
      : prepareTravelHumanBone(body, tracks, speeds, own.parent);
  return (span: IHumanTravelSpan): IHumanTravel => {
    for (const closing of closings)
      if (closing.start <= span.end && span.start < closing.end)
        return closing.travel(span);
    const parent: IHumanTravel = carried(span);
    return {
      place: parent.place + parent.turn * lever,
      turn: parent.turn + joint(span.start, span.end),
    };
  };
}

/**
 * The root's travel over a span.
 */
function prepareRooted(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  speeds: readonly IHumanInputSpeed[],
): (span: IHumanTravelSpan) => IHumanTravel {
  const root: (start: number, end: number) => IHumanTravel =
    prepareTravelHumanRoot(tracks, speeds);
  return (span: IHumanTravelSpan): IHumanTravel => root(span.start, span.end);
}

/**
 * A limb track that closes the bone.
 */
interface IClosing {
  /** Its window's first second. */
  start: number;

  /** Its last. */
  end: number;

  /** The bone's travel over a span it closes the limb in. */
  travel: (span: IHumanTravelSpan) => IHumanTravel;
}

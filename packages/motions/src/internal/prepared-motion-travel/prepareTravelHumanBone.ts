import { AutoMovieCoreBoneIndex, AutoMovieCoreVector3 } from "@automovie/core";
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
import type { IPrepareTravelHumanBoneClosing as IClosing } from "./IPrepareTravelHumanBoneClosing";
import { prepareTravelHumanBoneRooted as prepareRooted } from "./prepareTravelHumanBoneRooted";
import { prepareTravelHumanJoint } from "./prepareTravelHumanJoint";
import { prepareTravelHumanLimb } from "./prepareTravelHumanLimb";
import { writesHumanBone } from "./writesHumanBone";

/**
 * How far a bone can move over a span: its parent's travel, the turn of its own
 * joint and the lever its parent's turn has on it, or its limb's closing where
 * a limb track closes it. The motion bound of an articulated chain (fcl
 * ae86ecde, `tbv_motion_bound_visitor-inl.h`, BSD-3; Zhang, Redon, Lee and Kim
 * 2007).
 *
 * A limb whose track starts inside the span, or that a later track overwrites,
 * is not bounded. Divide a span where its tracks start and end.
 *
 * @param ancestor The bone whose frame the travel is measured in, where no limb
 *   closes between the two. The world when absent.
 */
export function prepareTravelHumanBone(
  body: IAutoMovieMotionHumanBody,
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  speeds: readonly IHumanInputSpeed[],
  bone: AutoMovieHumanoidBone,
  ancestor?: AutoMovieHumanoidBone,
): (span: IHumanTravelSpan) => IHumanTravel {
  if (bone === ancestor) return (): IHumanTravel => ({ place: 0, turn: 0 });
  // The tracks that close the bone, the last listed first.
  const closings: readonly IClosing[] = tracks
    .flatMap(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
        order: number,
      ): IClosing[] => {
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
          prepareTravelHumanBone(body, tracks, speeds, own.parent!, ancestor);
        const lever: number = AutoMovieCoreVector3.length(own.upperTranslation);
        const limb: (
          span: IHumanTravelSpan,
          root: IHumanTravel,
        ) => IHumanLimbTravel = prepareTravelHumanLimb(
          body,
          speeds,
          track,
          // The carrying bone is read as the tracks before this one left it.
          track.on === undefined
            ? undefined
            : prepareTravelHumanBone(
                body,
                tracks.slice(0, order),
                speeds,
                track.on,
              ),
        );
        const closed: readonly AutoMovieHumanoidBone[] = [
          own.chain.upper,
          own.chain.lower,
          own.chain.effector,
        ];
        const carriers: readonly AutoMovieHumanoidBone[] =
          track.on === undefined ? [] : ancestry(track.on);
        const over: readonly IAutoMovieMotionHumanPreparedTrack[] = tracks
          .slice(order + 1)
          .filter(
            (later: IAutoMovieMotionHumanPreparedTrack): boolean =>
              [...closed, ...carriers].some((written) =>
                writesHumanBone(later, written),
              ) ||
              (later.type === "limb" &&
                carriers.includes(body.chains[later.limb]!.chain.upper)),
          );
        return [
          {
            start: track.start,
            end: track.end,
            travel: (span: IHumanTravelSpan): IHumanTravel => {
              if (
                span.start < track.start ||
                over.some(
                  (later: IAutoMovieMotionHumanPreparedTrack): boolean =>
                    later.start <= span.end && span.start < later.end,
                )
              )
                return { place: Infinity, turn: Infinity };
              const hung: IHumanTravel = parent(span);
              return limb(span, {
                place: hung.place + hung.turn * lever,
                turn: hung.turn,
              })[segment];
            },
          },
        ];
      },
    )
    .reverse();
  const own: IAutoMovieBone = body.bones[AutoMovieCoreBoneIndex[bone]]!;
  const lever: number = AutoMovieCoreVector3.length(own.rest.translation);
  const joint: (start: number, end: number) => number = prepareTravelHumanJoint(
    tracks,
    bone,
  );
  const carried: (span: IHumanTravelSpan) => IHumanTravel =
    own.parent === null
      ? prepareRooted(tracks, speeds)
      : prepareTravelHumanBone(body, tracks, speeds, own.parent, ancestor);
  return (span: IHumanTravelSpan): IHumanTravel => {
    for (const closing of closings)
      if (
        span.start < closing.end &&
        (closing.start <= span.start || closing.start < span.end)
      )
        return closing.travel(span);
    const parent: IHumanTravel = carried(span);
    return {
      place: parent.place + parent.turn * lever,
      turn: parent.turn + joint(span.start, span.end),
    };
  };

  /** A bone and every bone that carries it. */
  function ancestry(from: AutoMovieHumanoidBone): AutoMovieHumanoidBone[] {
    const { parent } = body.bones[AutoMovieCoreBoneIndex[from]]!;
    return parent === null ? [from] : [from, ...ancestry(parent)];
  }
}

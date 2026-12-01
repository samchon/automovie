import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { prepareHumanFits } from "../../compose/prepared/prepareHumanFits";
import { rankHumanTrack } from "../../compose/prepared/rankHumanTrack";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import { HUMAN_POSTURE_LIMBS } from "../../posture/internal/HUMAN_POSTURE_LIMBS";
import { composeHumanSegment } from "./composeHumanSegment";
import { humanMotionChannels } from "./humanMotionChannels";
import { readHumanFrame } from "./readHumanFrame";

/*
 * Solve what a placed action's limb goals are closed from, once, on the action
 * as its own tracks compose it: the root and the trunk as every track of it
 * leaves them, and the goals its posture leaves open, less a limb that a track
 * of it closes on a goal of its own then.
 */
export function fitHumanSegment(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanPrepared {
  const motion: IAutoMovieMotionHumanPrepared = segment.motion;
  return {
    ...motion,
    tracks: motion.tracks.map(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): IAutoMovieMotionHumanPreparedTrack => {
        if (track.type !== "goals") return track;
        const posture: IAutoMovieMotionHumanPreparedPosture =
          motion.tracks.find(
            (
              other: IAutoMovieMotionHumanPreparedTrack,
            ): other is IAutoMovieMotionHumanPreparedPosture =>
              other.type === "posture" && other.name === track.of,
          )!;
        return {
          ...track,
          fits: prepareHumanFits({
            body: person.performer.body,
            entry: segment.context.entry.pose,
            duration: motion.duration,
            events: motion.events,
            contacts: motion.contacts,
            posture: opened(person, segment, posture),
            ...(posture.legsStill === undefined || moved(motion, posture)
              ? {}
              : { legsStill: posture.legsStill }),
          }),
        };
      },
    ),
  };
}

/*
 * The action's posture at one of its own seconds with its goals open.
 */
function opened(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  posture: IAutoMovieMotionHumanPreparedPosture,
): (seconds: number) => IAutoMovieMotionHumanPosture {
  const trunk: IAutoMovieMotionHumanSegment = {
    ...segment,
    entryTime: -Infinity,
    stops: [],
    motion: {
      ...segment.motion,
      tracks: segment.motion.tracks.filter(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          rankHumanTrack(track) < 2,
      ),
    },
    ...(segment.transition === undefined
      ? {}
      : { transition: { ...segment.transition, offsets: [] } }),
  };
  const acting: readHumanFrame.IPerson = {
    performer: person.performer,
    segments: [
      {
        ...trunk,
        composed: composeHumanSegment(
          {
            performer: person.performer,
            segments: [trunk],
            overlays: [],
            holds: [],
            layers: [],
          },
          trunk,
        ),
      },
    ],
    initial: person.initial,
  };
  return (seconds: number): IAutoMovieMotionHumanPosture => {
    const read: IAutoMovieMotionHumanPosture = posture.read(seconds);
    const goals: IAutoMovieMotionHumanPosture["limbs"] = assembleHumanPosture(
      person.performer.body,
      read,
    ).limbs;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const limb of HUMAN_POSTURE_LIMBS)
      if (
        goals[limb] !== undefined &&
        posture.channels.includes(limb) &&
        !closed(segment.motion, limb, seconds)
      )
        limbs[limb] = goals[limb];
    return {
      ...readHumanFrame(acting, segment.start + seconds).posture,
      ...(read.digits === undefined ? {} : { digits: read.digits }),
      limbs,
    };
  };
}

/*
 * Whether a limb track of the action alone closes a limb at a second.
 */
function closed(
  motion: IAutoMovieMotionHumanPrepared,
  limb: AutoMovieHumanLimb,
  seconds: number,
): boolean {
  return motion.tracks.some(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type === "limb" &&
      track.limb === limb &&
      track.weight === undefined &&
      track.mask === undefined &&
      track.from <= seconds &&
      seconds <= track.to,
  );
}

/*
 * Whether a track besides a posture moves what its legs' fit reads.
 */
function moved(
  motion: IAutoMovieMotionHumanPrepared,
  posture: IAutoMovieMotionHumanPreparedPosture,
): boolean {
  const written: readonly AutoMovieMotionHumanChannel[] = humanMotionChannels({
    tracks: motion.tracks.filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean => track !== posture,
    ),
  });
  return (["root", "trunk", "leftLeg", "rightLeg"] as const).some(
    (channel: AutoMovieMotionHumanChannel): boolean =>
      written.includes(channel),
  );
}

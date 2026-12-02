import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanFollow,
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
            duration: motion.end,
            events: motion.events,
            contacts: motion.contacts,
            posture: prepareOpened(person, segment, posture),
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
 * The action's posture at one of its own seconds with its goals open, less an
 * arm that follows a partner live then, whose follower plans it there.
 */
function prepareOpened(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  posture: IAutoMovieMotionHumanPreparedPosture,
): (t: number) => IAutoMovieMotionHumanPosture {
  const { body } = person.performer;
  const { offset: start }: IAutoMovieMotionHumanSegment = segment;
  const trunk: composeHumanSegment.ISegment = {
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
  };
  const { leaf }: IAutoMovieMotionHumanComposed = composeHumanSegment(
    {
      performer: person.performer,
      segments: [trunk],
      overlays: [],
      holds: [],
      layers: [],
    },
    trunk,
  );
  const limbs: readonly IOpened[] = HUMAN_POSTURE_LIMBS.filter(
    (limb: AutoMovieHumanLimb): boolean => posture.channels.includes(limb),
  ).map(
    (limb: AutoMovieHumanLimb): IOpened => ({
      limb,
      closed: prepareClosed(segment.motion, posture, limb),
    }),
  );
  return (t: number): IAutoMovieMotionHumanPosture => {
    const read: IAutoMovieMotionHumanPosture = posture.read(t);
    const goals: IAutoMovieMotionHumanPosture["limbs"] = assembleHumanPosture(
      body,
      read,
    ).limbs;
    const open: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { limb, closed } of limbs)
      if (goals[limb] !== undefined && !closed(t)) open[limb] = goals[limb];
    return {
      ...leaf(start + t).posture,
      ...(read.digits === undefined ? {} : { digits: read.digits }),
      limbs: open,
    };
  };
}

/*
 * Whether a limb track of the action alone closes a limb at a second, or the
 * limb follows a partner live there.
 */
function prepareClosed(
  motion: IAutoMovieMotionHumanPrepared,
  posture: IAutoMovieMotionHumanPreparedPosture,
  limb: AutoMovieHumanLimb,
): (t: number) => boolean {
  // A window that runs to the motion's end holds there.
  const windows: readonly IWindow[] = [
    ...motion.tracks.filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
        track.type === "limb" &&
        track.limb === limb &&
        track.weight === undefined &&
        track.mask === undefined,
    ),
    ...(posture.follows ?? []).filter(
      ({ channel }: IAutoMovieMotionHumanFollow): boolean => channel === limb,
    ),
  ].map(
    ({ start: from, end: to }: Pick<IAutoMovieMotionHumanFollow, "start" | "end">): IWindow => ({
      start: from,
      end: to >= motion.end ? Infinity : to,
    }),
  );
  return (t: number): boolean =>
    windows.some(
      ({ start, end }: IWindow): boolean => start <= t && t < end,
    );
}

/*
 * Whether a track besides a posture moves what its legs' fit reads.
 */
function moved(
  motion: IAutoMovieMotionHumanPrepared,
  posture: IAutoMovieMotionHumanPreparedPosture,
): boolean {
  return humanMotionChannels({
    tracks: motion.tracks.filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean => track !== posture,
    ),
  }).some(
    (channel: AutoMovieMotionHumanChannel): boolean =>
      channel === "root" ||
      channel === "trunk" ||
      channel === "leftLeg" ||
      channel === "rightLeg",
  );
}

/*
 * The action seconds a limb is closed over.
 */
interface IWindow {
  /* The first. */
  start: number;

  /* The one it is open again at. */
  end: number;
}

/*
 * A limb whose goal the posture may leave open.
 */
interface IOpened {
  /* The limb. */
  limb: AutoMovieHumanLimb;

  /* Whether a track closes it at a second. */
  closed: (t: number) => boolean;
}

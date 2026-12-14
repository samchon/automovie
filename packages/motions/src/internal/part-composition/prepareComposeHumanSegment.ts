import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { prepareHumanCarry } from "../human-contact-windows/prepareHumanCarry";
import { prepareHumanLaunchBeneath } from "../prop-flight/prepareHumanLaunchBeneath";
import type { IDisplaySource } from "./compose-human-segment/IDisplaySource";
import type { ILimited } from "./compose-human-segment/ILimited";
import type { IPerson } from "./compose-human-segment/IPerson";
import type { IPlacedOverlay } from "./compose-human-segment/IPlacedOverlay";
import type { ISegment } from "./compose-human-segment/ISegment";
import { joinedMotion } from "./compose-human-segment/joinedMotion";
import { limited } from "./compose-human-segment/limited";
import { placed } from "./compose-human-segment/placed";
import { prepareDisplay } from "./compose-human-segment/prepareDisplay";
import { prepareRepresentative } from "./compose-human-segment/prepareRepresentative";
import { prepareRunning } from "./compose-human-segment/prepareRunning";
import { sidedDrives } from "./compose-human-segment/sidedDrives";

/**
 * A placed action as its film span shows it, staged as its inputs become
 * known. Its own tracks and the person's layers are the one motion the
 * evaluator reads; the overlays that run are written over it and faded joint
 * by joint, the hands that carry a prop keep their place in its moving frame,
 * a stopped limb holds its contact, the difference of the cut into it decays,
 * and the clamp and the planted limbs come last, so no later step moves a
 * plant.
 *
 * The person and the action as placed are read once: the successor that bounds
 * the span, the layers, the overlays, the holds, the stops, the joint limits
 * and every display body's fits. The action's tracks come next, since a
 * placement installed after the action is first shown replaces them; its
 * transition and its anchors come last. Each later stage reads the earlier
 * ones and prepares only what its own input changes, as Blender's dependency
 * graph flushes an update only to the operations downstream of the changed one
 * (blender/blender@2cf106e2, GPL-2.0-or-later,
 * source/blender/depsgraph/intern/eval/deg_eval_flush.cc,
 * `deg_graph_flush_updates`).
 *
 * Ported from ozz-animation `744eb9d`,
 * `include/ozz/animation/runtime/blending_job.h`: layers in order, each with
 * its weight and its joint mask, additive layers over the others.
 */
export function prepareComposeHumanSegment(
  person: IPerson,
  segment: ISegment,
): (
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
) => (
  transition: ISegment["transition"],
  anchors: ISegment["anchors"],
) => IAutoMovieMotionHumanComposed {
  const end: number =
    person.segments.find(
      (other: ISegment): boolean => other.index === segment.index + 1,
    )?.entryTime ?? Infinity;
  const { body, subject } = person.performer;
  const layers: readonly IAutoMovieMotionHumanPreparedPart[] =
    person.layers.map(({ part }): IAutoMovieMotionHumanPreparedPart => part);
  const overlays: IPlacedOverlay[] = [];
  for (const overlay of person.overlays) {
    if (overlay.entryTime >= end || overlay.end < segment.entryTime) continue;
    overlays.push({
      overlay,
      part: placed(overlay, overlay.motion, overlay.motion.tracks),
      runs: prepareRunning(overlay),
      drives: sidedDrives(overlay),
      entered: overlay.motion.tracks.flatMap(
        (
          track: IAutoMovieMotionHumanPreparedTrack,
        ): readonly AutoMovieMotionHumanChannel[] =>
          track.type === "posture" ? (track.enteredChannels ?? []) : [],
      ),
    });
  }
  const source: IDisplaySource = {
    person,
    segment,
    source: {
      subject,
      context: segment.context,
      // Legs keep one fit over a still window only where nothing is laid over
      // the action.
      still: person.layers.length === 0 && person.overlays.length === 0,
    },
    layers,
    overlays,
    borne: prepareHumanCarry(person.holds, segment),
    beneath: prepareHumanLaunchBeneath(segment),
    unladen:
      overlays.length === 0 &&
      person.holds.length === 0 &&
      segment.stops.length === 0,
  };
  // Nothing but the action itself moves its pose.
  const alone: boolean =
    person.layers.length === 0 &&
    person.overlays.length === 0 &&
    person.holds.length === 0 &&
    person.segments.every(({ stops }: ISegment): boolean => stops.length === 0);
  const { offset, entryTime, motion: authored }: ISegment = segment;
  const bodies: readonly ILimited[] = limited(body, authored);
  const displays: readonly ReturnType<typeof prepareDisplay>[] = bodies.map(
    ({ body: narrowed }: ILimited): ReturnType<typeof prepareDisplay> =>
      prepareDisplay(source, narrowed),
  );
  const after: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      bodies.length,
      (index: number): number => bodies[index]!.time,
    );
  function piece(t: number): number {
    return Math.max(
      0,
      after(Math.min(authored.end, Math.max(0, t - offset))) - 1,
    );
  }

  return (tracks) => {
    const base: IAutoMovieMotionHumanPreparedPart = placed(
      segment,
      authored,
      tracks,
    );
    const motion: IAutoMovieMotionHumanPrepared = joinedMotion(
      [base, ...layers],
      end,
    );
    const shown: readonly ReturnType<ReturnType<typeof prepareDisplay>>[] =
      displays.map(
        (
          display: ReturnType<typeof prepareDisplay>,
        ): ReturnType<ReturnType<typeof prepareDisplay>> =>
          display(base, motion, tracks),
      );
    return (transition, anchors) => {
      const pieces: readonly Pick<
        IAutoMovieMotionHumanComposed,
        "read" | "leaf" | "own"
      >[] = shown.map((display) => display(transition, anchors));
      const representative: IAutoMovieMotionHumanComposed["representative"] =
        prepareRepresentative(
          alone,
          {
            offset,
            entryTime,
            transition,
            anchors,
            motion: { tracks, end: authored.end, limits: authored.limits },
          },
          motion,
        );
      if (pieces.length === 1) {
        const only = pieces[0]!;
        return {
          motion,
          read: only.read,
          representative,
          own: only.own,
          leaf: only.leaf,
        };
      }
      return {
        motion,
        read: (
          t: number,
          channels?: readonly AutoMovieMotionHumanChannel[],
          near?: IAutoMovieMotionHumanComposed.INear,
          entering?: number,
        ): IAutoMovieMotionHumanComposed.IShown =>
          pieces[piece(t)]!.read(t, channels, near, entering),
        representative,
        own: (
          t: number,
          channels?: readonly AutoMovieMotionHumanChannel[],
        ): IAutoMovieMotionHumanPosture => pieces[piece(t)]!.own(t, channels),
        leaf: (
          t: number,
          near?: IAutoMovieMotionHumanComposed.INear,
        ): IAutoMovieMotionHumanComposed.IShown =>
          pieces[piece(t)]!.leaf(t, near),
      };
    };
  };
}

import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { joinHumanParts } from "../../compose/prepared/joinHumanParts";
import { orderHumanTracks } from "../../compose/prepared/orderHumanTracks";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { retimeHumanPart } from "../../compose/prepared/retimeHumanPart";
import { HumanSegmentClock } from "./HumanSegmentClock";
import { prepareHeldJoints } from "./prepareHeldJoints";
import { prepareHumanCarry } from "./prepareHumanCarry";
import { prepareHumanRamp } from "./prepareHumanRamp";
import { readsOwnFrame } from "./readsOwnFrame";

/*
 * A placed action as the one prepared motion its film span shows, on film
 * seconds: its own tracks, the decaying difference of the cut into it, the
 * hands that carry props through it, the actions laid over it, the windowed
 * layers and the arrest of each limb a contact stopped. The evaluator reads
 * the result as it reads any motion, so nothing is blended while it plays.
 *
 * Ported from ozz-animation `744eb9d`,
 * `include/ozz/animation/runtime/blending_job.h`: layers in order, each with
 * its weight and its joint mask, additive layers over the others.
 */
export function composeHumanSegment(
  person: composeHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanComposed {
  const until: number =
    person.segments.find(
      (other: IAutoMovieMotionHumanSegment): boolean =>
        other.index === segment.index + 1,
    )?.entryTime ?? Infinity;
  const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    placed(segment),
    prepareHumanPart({ tracks: prepareHumanCarry(person.holds, segment) }),
    ...person.overlays
      .filter(
        (overlay: IAutoMovieMotionHumanSegment.IOverlay): boolean =>
          overlay.entryTime < until &&
          overlay.end + HumanSegmentClock.FADE > segment.entryTime,
      )
      .map(laid),
    ...person.layers.map(
      (
        layered: IAutoMovieMotionHumanSegment.ILayered,
      ): IAutoMovieMotionHumanPreparedPart => layered.part,
    ),
    prepareHumanPart({
      tracks: segment.stops.flatMap(
        (
          stop: IAutoMovieMotionHumanSegment.IStop,
        ): IAutoMovieMotionHumanPreparedTrack[] =>
          prepareHeldJoints({
            from: stop.seconds,
            to: segment.end,
            joints: stop.joints,
          }),
      ),
    }),
    prepareHumanPart({ tracks: segment.transition?.offsets ?? [] }),
  ]);
  const motion: IAutoMovieMotionHumanPrepared = {
    ...joined,
    duration: until,
    interrupts: {},
    tracks: orderHumanTracks(joined.tracks, joined.inputs),
  };
  const own: readonly boolean[] = joined.inputs.map(
    (input: IAutoMovieMotionHumanPreparedInput): boolean =>
      readsOwnFrame(input.target, person.performer.subject),
  );
  return {
    motion,
    free: {
      ...motion,
      tracks: motion.tracks.filter(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.source === undefined || own[track.source] !== true,
      ),
    },
    inputs: joined.inputs.map(
      (
        input: IAutoMovieMotionHumanPreparedInput,
        i: number,
      ): IAutoMovieMotionHumanComposed.IInput => ({
        own: own[i]!,
        spans: motion.tracks
          .filter(
            (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
              track.source === i,
          )
          .map(
            (
              track: IAutoMovieMotionHumanPreparedTrack,
            ): readonly [number, number] => [track.from, track.to],
          ),
        sample: prepareHumanFrame(
          segment.context,
          input.target,
          input.delay,
        ).sample,
      }),
    ),
  };
}

export namespace composeHumanSegment {
  /* What a composition reads of a person. */
  export type IPerson = Pick<
    IAutoMovieMotionHumanSegment.IPerson,
    "performer" | "segments" | "overlays" | "holds" | "layers"
  >;
}

/*
 * An action's tracks and inputs on film seconds, its inputs and postures named
 * apart from every other action's. Tracks that run to its end hold there.
 */
function placed(
  segment: IAutoMovieMotionHumanSegment,
): IAutoMovieMotionHumanPreparedPart {
  const end: number = segment.start + segment.motion.duration;
  function name(input: string): string {
    return `${segment.entry}:${input}`;
  }
  return prepareHumanPart({
    inputs: segment.motion.inputs.map(
      (
        input: IAutoMovieMotionHumanPreparedInput,
      ): IAutoMovieMotionHumanPreparedInput => ({
        ...input,
        name: name(input.name),
      }),
    ),
    tracks: retimeHumanPart(
      prepareHumanPart({ tracks: segment.motion.tracks }),
      {
        offset: segment.start,
        scale: 1,
        from: segment.motion.duration,
        to: segment.motion.duration,
      },
    ).tracks.map(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): IAutoMovieMotionHumanPreparedTrack => ({
        ...track,
        ...("input" in track && track.input !== undefined
          ? { input: name(track.input) }
          : {}),
        ...(track.type === "posture" ? { name: name(track.name) } : {}),
        ...(track.type === "goals" ? { of: name(track.of) } : {}),
        to: track.to >= end - 1e-9 ? Infinity : track.to,
      }),
    ),
  });
}

/*
 * An action laid over a carrier: its tracks under one mask that comes in from
 * its start and goes out after its end, its last pose held while it goes.
 */
function laid(
  overlay: IAutoMovieMotionHumanSegment.IOverlay,
): IAutoMovieMotionHumanPreparedPart {
  const part: IAutoMovieMotionHumanPreparedPart = placed(overlay);
  const to: number = overlay.end + HumanSegmentClock.FADE;
  return prepareHumanPart({
    inputs: part.inputs,
    tracks: part.tracks
      .filter(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.from < to && track.to > overlay.entryTime,
      )
      .map(
        (
          track: IAutoMovieMotionHumanPreparedTrack,
        ): IAutoMovieMotionHumanPreparedTrack => ({
          ...track,
          from: Math.max(track.from, overlay.entryTime),
          to: Math.min(track.to, to),
          mask: prepareHumanRamp(overlay.entryTime, to, HumanSegmentClock.FADE),
        }),
      ),
  });
}

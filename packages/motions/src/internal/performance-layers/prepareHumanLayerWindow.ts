import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanLayerWholeFilm,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { findHumanAnchor } from "../action-placement";
import { FADE as HUMAN_SEGMENT_CLOCK_FADE } from "../action-placement/human-segment-clock/FADE";
import { readHumanLayerAction } from "../performance-cues/readHumanLayerAction";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { stream as humanSkillStream } from "../striking-timing/human-skill/stream";
import { createHumanLayerInstants } from "./createHumanLayerInstants";
import { findHumanLayer } from "./findHumanLayer";
import { prepareHumanRamp } from "./prepareHumanRamp";
import { readHumanPerformanceInstant } from "./readHumanPerformanceInstant";

/**
 * Place a layer and refuse overlap with held channels. A whole-film track
 * reaching the film end remains visible at the terminal sample.
 */
export function prepareHumanLayerWindow(
  self: IHumanPerformanceState,
  person: IAutoMovieMotionHumanSegment.IPerson,
  scheduled:
    | IAutoMovieMotionHumanLayer.IScheduled
    | IAutoMovieMotionHumanLayerWholeFilm,
): IAutoMovieMotionHumanSegment.ILayered {
  const wholeFilm: boolean = scheduled.type === "wholeFilm";
  const start: number =
    scheduled.start === undefined
      ? 0
      : readHumanPerformanceInstant(self, scheduled.start);
  const end: number =
    scheduled.end === undefined
      ? self.schedule.end
      : readHumanPerformanceInstant(self, scheduled.end);
  const layer: IAutoMovieMotionHumanLayer =
    scheduled.type === "factory"
      ? scheduled.factory({ start: start, end: end })
      : typeof scheduled.layer === "function"
        ? scheduled.layer({ start: start, end: end })
        : scheduled.layer;
  function located(
    refusal: IAutoMovieMotionHumanRefusal.IProps,
  ): IAutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      performer: person.performer.subject,
      ...refusal,
    });
  }
  if (end <= start)
    throw located({
      kind: "parameter",
      axis: "layers",
      value: layer.name,
      reason: `the layer ${layer.name} would run from ${start.toFixed(2)} s to ${end.toFixed(2)} s`,
      fix: "end the layer after it starts",
    });
  const fade: number = Math.min(
    scheduled.fade ?? (wholeFilm ? 0 : HUMAN_SEGMENT_CLOCK_FADE),
    (end - start) / 2,
  );
  for (const segment of person.segments) {
    const D: number = segment.motion.end;
    for (const contact of segment.motion.contacts) {
      const held: AutoMovieMotionHumanChannel[] =
        contact.part === "leftHand" || contact.part === "rightHand"
          ? contact.part === "leftHand"
            ? ["leftHand", "leftArm"]
            : ["rightHand", "rightArm"]
          : contact.part === "leftUpperArm" || contact.part === "leftLowerArm"
            ? ["leftArm"]
            : contact.part === "rightUpperArm" ||
                contact.part === "rightLowerArm"
              ? ["rightArm"]
              : contact.part === "leftFoot"
                ? ["leftLeg"]
                : contact.part === "rightFoot"
                  ? ["rightLeg"]
                  : [];
      const taken: AutoMovieMotionHumanChannel[] = held.filter(
        (c: AutoMovieMotionHumanChannel): boolean =>
          layer.channels?.includes(c) === true,
      );
      const since: number = Math.max(
        start,
        segment.entryTime,
        segment.offset + contact.start * D,
      );
      const until: number = Math.min(
        end,
        segment.end,
        segment.offset + contact.end * D,
      );
      if (taken.length !== 0 && until > since + 1e-9)
        throw located({
          kind: "channel",
          axis: "layers",
          value: layer.name,
          reason: `the layer ${layer.name} writes ${taken.join(", ")}, which ${segment.name} holds by a ${contact.kind} of the ${contact.part} from ${since.toFixed(2)} s to ${until.toFixed(2)} s`,
          fix: "end the layer before that contact or start it after, or use a layer that leaves that limb alone",
        });
    }
  }
  if (scheduled.anchor !== undefined) {
    if (findHumanAnchor(self, scheduled.anchor) !== undefined)
      throw located({
        kind: "parameter",
        axis: "layers",
        value: scheduled.anchor,
        reason: `the layer anchor ${scheduled.anchor} is also the anchor of an action, so an instant of that name would be ambiguous`,
        fix: "give the layer a name no action is anchored under",
      });
    findHumanLayer(self, scheduled.anchor)!.cues =
      createHumanLayerInstants(start, end, scheduled.fade);
  }
  const part: IAutoMovieMotionHumanPreparedPart = layer.prepare(
    {
      ...person.layer,
      actions: (): readonly IAutoMovieMotionHumanLayer.IAction[] =>
        person.segments.map(
          (segment: IAutoMovieMotionHumanSegment): IAutoMovieMotionHumanLayer.IAction =>
            readHumanLayerAction(segment, self.placements),
        ),
      random: (channel: string): ReturnType<typeof humanSkillStream> =>
        humanSkillStream(
          person.skill,
          person.performer.subject,
          `layer:${layer.name}`,
          0,
          channel,
        ),
    },
    { start: start, end: end },
  );
  if (part.tracks.length === 0) return { layer, start, end, fade, part };
  const mask: ReturnType<typeof prepareHumanRamp> = prepareHumanRamp(
    start,
    end,
    fade,
  );
  return {
    layer,
    start: start,
    end: end,
    fade,
    part: {
      ...part,
      tracks: part.tracks.map(
        (
          track: IAutoMovieMotionHumanPreparedTrack,
        ): IAutoMovieMotionHumanPreparedTrack => {
          const first: number = Math.max(track.start, start);
          // As with placed action tracks, an open end keeps the terminal
          // sample in the evaluator's half-open interval.
          return {
            ...track,
            start: first,
            end:
              wholeFilm && first < end && track.end >= end
                ? Infinity
                : Math.min(track.end, end),
            mask,
          };
        },
      ),
    },
  };
}

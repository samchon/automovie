import type { AutoMovieEngineScheduleError } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanRefusal,
  IAutoMovieMotionHumanRefusalAlternatives,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHitTrack } from "./HumanHitTrack";
import { HumanPerformanceActionEvents } from "./HumanPerformanceActionEvents";

/*
 * The refusal of a schedule error.
 * Parameter error: The resolver's error.
 * Parameter instance: Which occurrence of an action in its performer's chain is
 * being placed, from 1.
 * Parameter abandoned: Why an anchored action never plays a planned event of
 * that name, or undefined when it does not plan one.
 * Returns: The located refusal, or the error itself when it reports laws that
 * gave an invalid timing or lack a function, which no change to the
 * composition repairs.
 */
export function HumanScheduleRefusal(
  error: AutoMovieEngineScheduleError,
  instance: (subject: string, capability: string) => number,
  abandoned?: (of: string, event: string) => string | undefined,
): Error {
  const where: Partial<IAutoMovieMotionHumanRefusal.IWhere> =
    error.subject === undefined || error.capability === undefined
      ? {}
      : {
          performer: error.subject,
          act: error.capability,
          instance: instance(error.subject, error.capability),
        };
  const alternatives: IAutoMovieMotionHumanRefusalAlternatives = {
    kind: "alternatives",
    values: error.alternatives,
  };
  switch (error.code) {
    case "anchor":
      return new AutoMovieMotionHumanRefusal({
        ...where,
        kind: "participant",
        axis: "of",
        value: error.value,
        feasible: alternatives,
        reason: `nothing is anchored ${error.value} earlier in the composition, and no cue track has that name`,
        fix: `give the action this one waits for the anchor ${error.value} and compose it earlier, or name one of the anchors and cue tracks listed`,
      });
    case "event":
      // An empty hit track names no instant at all: no strike placed
      // before this action reaches the struck body.
      if (
        error.of?.startsWith(HumanHitTrack.PREFIX) === true &&
        error.alternatives.length === 0
      )
        return new AutoMovieMotionHumanRefusal({
          ...where,
          kind: "participant",
          axis: "hit",
          value: error.of,
          feasible: null,
          reason: `no strike placed before this action reaches ${error.of.slice(HumanHitTrack.PREFIX.length)}, so ${error.of} has no instant yet`,
          fix: "compose the strikers' chains first and this reaction in a chain of its own after them, or aim a strike that reaches the struck body",
        });
      {
        // The resolver lists only played events, so a planned event a cut
        // left out reads as missing there. Name it as abandoned instead.
        const lost: string | undefined =
          error.of === undefined || typeof error.value !== "string"
            ? undefined
            : abandoned?.(error.of, error.value);
        return new AutoMovieMotionHumanRefusal({
          ...where,
          kind: "parameter",
          axis: "event",
          value: error.value,
          feasible: alternatives,
          reason:
            lost ??
            (error.value === ""
              ? `${error.of} is a cue track, so an instant of it must be named`
              : `${error.of ?? error.capability ?? "the action"} has no instant named ${error.value}`),
          fix:
            lost === undefined
              ? "name one of the instants listed"
              : HumanPerformanceActionEvents.REPLAY,
        });
      }
    case "index":
      return new AutoMovieMotionHumanRefusal({
        ...where,
        kind: "parameter",
        axis: "index",
        value: error.value,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: error.alternatives.length - 1,
          unit: "",
          whole: true,
        },
        reason: `${error.of} has ${error.alternatives.length} instants of that name, counted from 0`,
        fix: "name an occurrence the anchor or track has",
      });
    case "duplicate":
      return new AutoMovieMotionHumanRefusal({
        ...where,
        kind: "parameter",
        axis: "anchor",
        value: error.value,
        reason: `the anchor ${error.value} is already taken by an earlier action or a cue track (in use: ${error.alternatives.join(", ")})`,
        fix: "give every anchored action an id of its own, different from every cue track's name",
      });
    case "share":
      return new AutoMovieMotionHumanRefusal({
        ...where,
        kind: "cut",
        axis: "until",
        value: error.value,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
        reason: `the cut falls at share ${Number(error.value).toFixed(3)} of the action${
          error.of === undefined ? "" : `, where ${error.of} has its instant`
        }, outside the action's own span`,
        fix: "cut on an instant that falls while the action runs, or give a share from 0 to 1",
      });
    case "timing":
    case "law":
      return error;
  }
}

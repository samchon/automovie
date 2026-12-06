import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionHumanLayerSource,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanScheduledInstantSource,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { normalizeHumanScheduledInstant } from "./normalizeHumanScheduledInstant";
import { readHumanPerformanceInstant } from "./readHumanPerformanceInstant";
import { createHumanLayerInstants } from "./createHumanLayerInstants";
import { findHumanLayer } from "./findHumanLayer";
import { readHumanLayerAnchors } from "./readHumanLayerAnchors";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * Preplace anchors that use film seconds or declared cue tracks. Windows that
 * depend on actions keep empty cue lists until those actions are placed.
 */
export function anchorHumanPerformanceLayers(
  self: IHumanPerformanceState,
): readonly IAutoMovieMotionHumanPerformanceState.ILayersOf[] {
  const layered: IAutoMovieMotionHumanPerformanceState.ILayersOf[] = [];
  for (const { subject, layers } of self.layered) {
    const own: IAutoMovieMotionHumanPerformanceState.ILayerState[] = [];
    layered.push({ subject, layers: own });
    for (const layer of layers) {
      const scheduled: IAutoMovieMotionHumanLayerSource = layer.source;
      if (scheduled.type === "wholeFilm" || scheduled.anchor === undefined) {
        own.push(layer);
        continue;
      }
      if (
        findHumanLayer({ layered }, scheduled.anchor) !== undefined ||
        self.cues[scheduled.anchor] !== undefined
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          performer: subject,
          axis: "layers",
          value: scheduled.anchor,
          reason: `the layer anchor ${scheduled.anchor} is already the name of another layer or of a cue track (in use: ${[...readHumanLayerAnchors({ layered }), ...Object.keys(self.cues)].join(", ")})`,
          fix: "give every anchored layer a name of its own, different from every cue track's",
        });
      const start: number | undefined = early(self, scheduled.start, 0);
      const end: number | undefined = early(self, scheduled.end, undefined);
      own.push({
        source: scheduled,
        cues:
          start === undefined || end === undefined
            ? []
            : createHumanLayerInstants(start, end, scheduled.fade),
      });
    }
  }
  return layered;
}

/** Read a preplacement boundary from film seconds, declared cues, or its default. */
function early(
  self: IHumanPerformanceState,
  at: AutoMovieMotionHumanScheduledInstant | undefined,
  absent: number | undefined,
): number | undefined {
  if (at === undefined) return absent;
  const source: IAutoMovieMotionHumanScheduledInstantSource =
    normalizeHumanScheduledInstant(at);
  if (source.type === "film") return source.time;
  return self.cues[source.of] === undefined
    ? undefined
    : readHumanPerformanceInstant(self, source);
}

import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieMotionHumanLayerSource,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanScheduledInstantSource,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { findHumanLayer } from "./findHumanLayer";
import { HumanPerformanceLayers } from "./HumanPerformanceLayers";
import { readHumanLayerAnchors } from "./readHumanLayerAnchors";

/*
 * The declared layers, each anchored one with its instants before anything is
 * placed: a layer whose window waits for no action (a film second or a cue
 * track's instant at both ends) has them already, so actions can be synced to
 * them, and the resolver reads them as one more cue track (`self.layered`); any
 * other anchored layer is listed with none yet.
 * Parameter self: The performance's state, its layers as they were declared.
 * Returns: The layers.
 * When a layer anchor is already the name of another
 * layer or of a cue track.
 */
export function anchorHumanPerformanceLayers(
  self: IAutoMovieMotionHumanPerformanceState,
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
      const start: number | undefined = early(self, scheduled.from, 0);
      const end: number | undefined = early(self, scheduled.to, undefined);
      own.push({
        source: scheduled,
        cues:
          start === undefined || end === undefined
            ? []
            : HumanPerformanceLayers.instants(start, end, scheduled.fade),
      });
    }
  }
  return layered;
}

/*
 * The film second a window's end has before anything is placed: `absent` for
 * one the layer does not state, none for one that waits for an action.
 */
function early(
  self: IAutoMovieMotionHumanPerformanceState,
  at: AutoMovieMotionHumanScheduledInstant | undefined,
  absent: number | undefined,
): number | undefined {
  if (at === undefined) return absent;
  const source: IAutoMovieMotionHumanScheduledInstantSource =
    HumanPerformanceLayers.clock(at);
  if (source.type === "film") return source.seconds;
  return self.cues[source.of] === undefined
    ? undefined
    : HumanPerformanceLayers.instant(self, source);
}

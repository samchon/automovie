import type {
  IAutoMovieClassifyPlaybackBoundary,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieRenderObservePlacedSceneCheck } from "../../scene/inspection/IAutoMovieRenderObservePlacedSceneCheck";
import type { IAutoMovieRenderSelectPlacedChecksContinuity } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksContinuity";
import type { IAutoMovieRenderSelectPlacedChecksProps } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksProps";
import type { IAutoMovieRenderSelectPlacedChecksTrack } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksTrack";
import { statelessFilm } from "../compiler-services/statelessFilm";
import { withFrameGrid } from "../encoded-timing/withFrameGrid";
import type { IEnvelope } from "./IEnvelope";
import type { IObservation } from "./IObservation";
import type { ITrackChecksStep } from "./ITrackChecksStep";
import type { ITrackChecksTolerance } from "./ITrackChecksTolerance";
import { admittedObservation } from "./admittedObservation";
import { envelope } from "./envelope";

/**
 * A track's record check at the live shot clock and, after the first output
 * frame, its step from the previous output frame with source-time limits.
 */
export function trackChecks(
  props: IAutoMovieRenderSelectPlacedChecksProps,
  continuity: IAutoMovieRenderSelectPlacedChecksContinuity,
): IAutoMovieRenderObservePlacedSceneCheck[] {
  if (continuity.tracks.length === 0) return [];
  const after: number = props.time.filmTime;
  const frame: number | undefined = props.time.outputFrame;
  return withFrameGrid(continuity.production.rate, (grid) => {
    const before: number = frame === undefined || frame === 0
      ? after - grid.seconds(1)
      : grid.seconds(frame - 1);
    const selection: IAutoMovieClassifyPlaybackBoundary.IProps = {
      production: continuity.production,
      before: before < 0 ? after : before,
      after,
      ...(continuity.discontinuities === undefined
        ? {}
        : { discontinuities: continuity.discontinuities }),
    };
    // Current placement and continuity are independent observations across gaps.
    const film = statelessFilm();
    const live = film.boundary({ ...selection, before: after }).value;
    const edge = before < 0 ? null : film.boundary(selection).value;
    return continuity.tracks.flatMap((track) =>
      checksForTrack(track, before, after, live, edge));
  });
}

function checksForTrack(
  track: IAutoMovieRenderSelectPlacedChecksTrack,
  before: number,
  after: number,
  live: IAutoMovieClassifyPlaybackBoundary.IAvailable | null,
  edge: IAutoMovieClassifyPlaybackBoundary.IAvailable | null,
): IAutoMovieRenderObservePlacedSceneCheck[] {
  const base: IEnvelope = envelope(track);
  const current: IObservation | null | undefined = live === null
    ? undefined
    : track.observe(live.after.shot, live.after.seconds);
  if (current === null) return [];
  const checks: IAutoMovieRenderObservePlacedSceneCheck[] = [
    {
      ...base,
      input: {
        kind: "transform",
        path: track.path,
        ...(current === undefined ? {} : { observation: current }),
      },
    },
  ];
  const incoming: IAutoMovieTransform | undefined = admittedObservation(
    current,
    track.path,
  );
  if (before < 0 || incoming === undefined) return checks;

  const step: ITrackChecksStep = {
    kind: "step",
    path: track.path,
  };
  if (edge?.boundary !== "continuous")
    return [
      ...checks,
      {
        ...base,
        input: {
          ...step,
          boundary: edge?.boundary ?? "unavailable",
        },
      },
    ];
  const previous: IObservation | null | undefined = track.observe(
    edge.before.shot,
    edge.before.seconds,
  );
  if (previous === null) return checks;
  const outgoing: IAutoMovieTransform | undefined = admittedObservation(
    previous,
    track.path,
  );
  if (previous !== undefined && outgoing === undefined) return checks;
  const elapsed: number = Math.abs(edge.after.seconds - edge.before.seconds);
  const tolerance: ITrackChecksTolerance = track.tolerance ?? {
    distance: 0,
    angle: 0,
  };
  return [
    ...checks,
    {
      ...base,
      input: {
        ...step,
        boundary: "continuous",
        ...(outgoing === undefined
          ? {}
          : { before: { seconds: before, transform: outgoing } }),
        after: { seconds: after, transform: incoming },
        ...(track.maxSpeed === undefined
          ? {}
          : { maxDistance: track.maxSpeed * elapsed + tolerance.distance }),
        ...(track.maxAngularSpeed === undefined
          ? {}
          : {
              maxAngle: Math.min(
                Math.PI,
                track.maxAngularSpeed * elapsed + tolerance.angle,
              ),
            }),
      },
    },
  ];
}

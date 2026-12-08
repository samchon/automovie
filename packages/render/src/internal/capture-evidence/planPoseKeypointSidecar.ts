import {
  AutoMovieEngineEditorial,
  AutoMovieEnginePlayback,
} from "@automovie/engine";
import type {
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePlaybackLayer,
  IAutoMoviePlaybackTimeline,
  IAutoMoviePoseKeypointFrame,
  IAutoMoviePoseKeypointSidecar,
  IAutoMovieShot,
} from "@automovie/interface";

import { buildEncodedFrameTimes } from "../encoded-timing/buildEncodedFrameTimes";
import { shotBeat } from "../production-scheduling/shotBeat";
import { preparePoseKeypointActors } from "./preparePoseKeypointActors";

/** Plan the pose-keypoint sidecar for a production sequence. */
export function planPoseKeypointSidecar(
  props: IAutoMoviePlanPoseKeypointSidecarProps,
): IAutoMoviePoseKeypointSidecar {
  if (props.fps <= 0) throw new Error(`fps must be > 0, but was ${props.fps}`);
  const timeline: IAutoMoviePlaybackTimeline =
    AutoMovieEngineEditorial.sequenceTimeline(props.sequence, props.shots);
  const times: number[] = buildEncodedFrameTimes(props.fps, timeline.runtime);
  if (times.length === 0)
    throw new Error(
      `planPoseKeypointSidecar requires at least one frame; fps ${props.fps} and duration ${timeline.runtime} produced zero frames`,
    );
  const shots: Map<string, IAutoMovieShot> = new Map(
    props.shots.map((shot) => [shot.id, shot]),
  );
  const sources: Map<string, ReturnType<typeof preparePoseKeypointActors>> =
    new Map();
  const entries = props.sequence.shots.map(({ shot }) => {
    let read = sources.get(shot);
    if (read === undefined) {
      read = preparePoseKeypointActors(shots.get(shot)!, props);
      sources.set(shot, read);
    }
    return read;
  });
  const frames: IAutoMoviePoseKeypointFrame[] = times.map(
    (t, frame): IAutoMoviePoseKeypointFrame => {
      const sample: IAutoMoviePlaybackLayer =
        AutoMovieEnginePlayback.playbackShownLayer(
          AutoMovieEnginePlayback.playbackLayersAt(props.sequence, timeline, t),
        );
      return {
        frame,
        beat: shotBeat(sample.shot),
        actors: entries[sample.entry]!(sample.time),
      };
    },
  );
  return {
    target: props.sequence.id,
    fps: props.fps,
    frameCount: frames.length,
    frames,
  };
}

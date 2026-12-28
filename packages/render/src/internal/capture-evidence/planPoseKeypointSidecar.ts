import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmLayer,
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePoseKeypointActor,
  IAutoMoviePoseKeypointFrame,
  IAutoMoviePoseKeypointMiss,
  IAutoMoviePoseKeypointPlay,
  IAutoMoviePoseKeypointSidecar,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";
import { weighLayers } from "../draw-session/weighLayers";
import { productionSchedule } from "../production-scheduling/productionSchedule";
import { shotBeat } from "../production-scheduling/shotBeat";
import { collectPoseMisses } from "./collectPoseMisses";

/**
 * Read every play that each frame mixes, with its weight. What has no key points is left out
 * of its frame and named beside the frames.
 */
export function planPoseKeypointSidecar(
  props: IAutoMoviePlanPoseKeypointSidecarProps,
): IAutoMoviePoseKeypointSidecar {
  const schedule: IAutoMovieCompilerFilm.ISchedule = productionSchedule(
    props.production,
  );
  const keypoints: IAutoMovieCompilerFilm["keypoints"] = statelessFilm().keypoints;
  const misses: IAutoMoviePoseKeypointMiss[] = [];
  const miss = collectPoseMisses(misses);
  const frames: IAutoMoviePoseKeypointFrame[] = schedule.frames.map(
    ({ index: frame }): IAutoMoviePoseKeypointFrame => {
      const read: ReturnType<typeof props.production.frame> = props.production.frame(
        frame,
      );
      if (!read.success) miss(null, frame, read.errors);
      if (read.warnings?.length) miss(null, frame, read.warnings);
      return {
        frame,
        plays: read.value === null
          ? []
          : weighLayers(read.value.picture).map(
              ({ layer, weight }): IAutoMoviePoseKeypointPlay => ({
                entry: layer.entryId,
                beat: shotBeat(layer.view.shotId),
                weight,
                actors: readActors(layer, frame),
              }),
            ),
      };
    },
  );
  function readActors(
    { view }: IAutoMovieFilmLayer,
    frame: number,
  ): IAutoMoviePoseKeypointActor[] {
    const actors: IAutoMoviePoseKeypointActor[] = [];
    for (const [body, { id: node }] of view.staged.motion.bodies.entries()) {
      if (view.staged.sample.bodies[body]!.type === "absent") continue;
      const result: ReturnType<IAutoMovieCompilerFilm["keypoints"]> = keypoints(
        view,
        node,
        props.crop,
      );
      if (result.success) {
        actors.push({ node, keypoints: result.value });
        if (result.warnings?.length) miss(node, frame, result.warnings);
      } else {
        miss(node, frame, result.errors);
        if (result.warnings?.length) miss(node, frame, result.warnings);
      }
    }
    return actors;
  }
  return {
    target: props.production.sequenceId,
    fps: schedule.rate.numerator / schedule.rate.denominator,
    frameCount: frames.length,
    frames,
    misses,
  };
}

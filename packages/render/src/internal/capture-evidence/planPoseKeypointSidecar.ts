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
  function miss(
    node: string | null,
    frame: number,
    errors: readonly { readonly reason: string }[],
  ): void {
    const reason: string = errors.map((error): string => error.reason).join(
      " ",
    );
    const run: IAutoMoviePoseKeypointMiss | undefined =
      misses.find(
        (one): boolean => one.node === node && one.last === frame - 1 && one.reason === reason,
      );
    if (run) run.last = frame;
    else misses.push({ node, first: frame, last: frame, reason });
  }
  const frames: IAutoMoviePoseKeypointFrame[] = schedule.frames.map(
    ({ index: frame }): IAutoMoviePoseKeypointFrame => {
      const read: ReturnType<typeof props.production.frame> = props.production.frame(frame);
      if (!read.success) miss(null, frame, read.errors);
      return {
        frame,
        plays: read.value === null
          ? []
          : weighLayers(read.value.picture).map(({ layer, weight }): IAutoMoviePoseKeypointPlay => ({
              entry: layer.entryId,
              beat: shotBeat(layer.view.shotId),
              weight,
              actors: readActors(layer, frame),
            })),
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
      const result: ReturnType<IAutoMovieCompilerFilm["keypoints"]> = keypoints(view, node, props.crop);
      if (result.success) actors.push({ node, keypoints: result.value });
      else miss(node, frame, result.errors);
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

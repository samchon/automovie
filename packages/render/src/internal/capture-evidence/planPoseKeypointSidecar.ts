import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmLayer,
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePoseKeypointActor,
  IAutoMoviePoseKeypointFrame,
  IAutoMoviePoseKeypointMiss,
  IAutoMoviePoseKeypointPlay,
  IAutoMoviePoseKeypointSidecar,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";
import { weighLayers } from "../draw-session/weighLayers";
import { productionSchedule } from "../production-scheduling/productionSchedule";
import { shotBeat } from "../production-scheduling/shotBeat";
import { collectPoseMisses } from "./collectPoseMisses";

/**
 * Read every play that each frame mixes, with its weight. What has no key points is left out
 * of its frame and named beside the frames.
 *
 * Validates the delivery crop once on first demand and projects every present actor of a
 * compiled view in a single Film traversal with one camera projection inverse per populated view.
 */
export function planPoseKeypointSidecar(
  props: IAutoMoviePlanPoseKeypointSidecarProps,
): IAutoMoviePoseKeypointSidecar {
  const { value: schedule, warnings } = productionSchedule(props.production);
  const film = statelessFilm();
  let checkedCrop: ReturnType<IAutoMovieCompilerFilm["crop"]> | undefined;
  const misses: IAutoMoviePoseKeypointMiss[] = [];
  const miss = collectPoseMisses(misses);
  const frames: IAutoMoviePoseKeypointFrame[] = schedule.frames.map(
    ({ index: frame }): IAutoMoviePoseKeypointFrame => {
      const read: ReturnType<typeof props.production.frame> =
        props.production.frame(frame);
      if (!read.success) miss(null, frame, read.errors);
      if (read.warnings?.length) miss(null, frame, read.warnings);
      return {
        frame,
        plays:
          read.value === null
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
    const { bodies } = view.staged.motion;
    const sampleBodies: readonly IAutoMovieStagedSampleBody[] =
      view.staged.sample.bodies;
    let hasPresent: boolean = false;
    for (let body: number = 0; body < bodies.length; ++body) {
      if (sampleBodies[body]?.type === "present") {
        hasPresent = true;
        break;
      }
    }
    if (!hasPresent) return [];
    checkedCrop ??= film.crop(props.crop);
    if (!checkedCrop.success) {
      for (let body: number = 0; body < bodies.length; ++body) {
        if (sampleBodies[body]?.type !== "present") continue;
        const node: string = bodies[body]!.id;
        miss(node, frame, checkedCrop.errors);
        if (checkedCrop.warnings?.length)
          miss(node, frame, checkedCrop.warnings);
      }
      return [];
    }
    const projected: ReturnType<typeof film.viewKeypoints> = film.viewKeypoints(
      view,
      props.crop,
      checkedCrop,
    );
    if (!projected.success) {
      for (let body: number = 0; body < bodies.length; ++body) {
        if (sampleBodies[body]?.type !== "present") continue;
        const node: string = bodies[body]!.id;
        miss(node, frame, projected.errors);
        if (projected.warnings?.length) miss(node, frame, projected.warnings);
      }
      return [];
    }
    if (projected.warnings?.length) {
      for (const { node } of projected.value)
        miss(node, frame, projected.warnings);
    }
    return projected.value;
  }
  return {
    target: props.production.sequenceId,
    fps: schedule.rate.numerator / schedule.rate.denominator,
    frameCount: frames.length,
    ...(warnings?.length && { scheduleFindings: warnings }),
    frames,
    misses,
  };
}

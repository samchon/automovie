import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmLayer,
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePoseKeypointActor,
  IAutoMoviePoseKeypointFrame,
  IAutoMoviePoseKeypointMiss,
  IAutoMoviePoseKeypointSidecar,
} from "@automovie/interface";

import { statelessFilm } from "../compiler-services/statelessFilm";
import { pictureLayers } from "../draw-session/pictureLayers";
import { productionSchedule } from "../production-scheduling/productionSchedule";
import { shotBeat } from "../production-scheduling/shotBeat";
import { shownSource } from "../production-scheduling/shownSource";

/**
 * Read the dominant occurrence once per pictured frame, including repeated plays. What has
 * no key points is left out of its frame and named beside the frames.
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
    (sample): IAutoMoviePoseKeypointFrame => {
      const frame: number = sample.index;
      const source: IAutoMovieCompilerFilm.ISource | null = shownSource(sample);
      if (source === null) return { frame, beat: null, actors: [] };
      const read: ReturnType<typeof props.production.frame> = props.production.frame(frame);
      if (!read.success) miss(null, frame, read.errors);
      if (!read.value)
        return { frame, beat: shotBeat(source.shotId), actors: [] };
      const { picture } = read.value;
      if (picture.type === "gap")
        throw new Error("Missing picture at frame " + frame);
      const layer: IAutoMovieFilmLayer | undefined =
        pictureLayers(picture).find(({ entryId }): boolean => entryId === source.entryId);
      if (layer === undefined)
        throw new Error("Missing play " + source.entryId);
      const actors: IAutoMoviePoseKeypointActor[] = [];
      const { performance, staged }: IAutoMovieFilmLayer["view"] = layer.view;
      const nodes: readonly string[] = staged
        ? staged.motion.bodies.filter((_body, i): boolean => staged.sample.bodies[i]!.type === "present").map((
          { id },
        ): string => id)
        : performance.performers.filter(({ motion }): boolean => motion !== null).map((
          { id },
        ): string => id);
      for (const node of nodes) {
        const result: ReturnType<IAutoMovieCompilerFilm["keypoints"]> = keypoints(layer.view, node, props.crop);
        if (result.success) actors.push({ node, keypoints: result.value });
        else miss(node, frame, result.errors);
      }
      return { frame, beat: shotBeat(source.shotId), actors };
    },
  );
  return {
    target: props.production.sequenceId,
    fps: schedule.rate.numerator / schedule.rate.denominator,
    frameCount: frames.length,
    frames,
    misses,
  };
}

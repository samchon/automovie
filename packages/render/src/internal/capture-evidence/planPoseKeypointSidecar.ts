import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmLayer,
  IAutoMoviePlanPoseKeypointSidecarProps,
  IAutoMoviePoseKeypointActor,
  IAutoMoviePoseKeypointFrame,
  IAutoMoviePoseKeypointSidecar,
} from "@automovie/interface";

import { productionSchedule } from "../production-scheduling/productionSchedule";
import { shownSource } from "../production-scheduling/shownSource";
import { shotBeat } from "../production-scheduling/shotBeat";

/** Read the dominant occurrence once per pictured frame, including repeated plays. */
export function planPoseKeypointSidecar(
  props: IAutoMoviePlanPoseKeypointSidecarProps,
): IAutoMoviePoseKeypointSidecar {
  const schedule: IAutoMovieCompilerFilm.ISchedule = productionSchedule(props.production);
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const frames: IAutoMoviePoseKeypointFrame[] = schedule.frames.map(
      (sample): IAutoMoviePoseKeypointFrame => {
        const frame: number = sample.index;
        const source: IAutoMovieCompilerFilm.ISource | null = shownSource(sample);
        if (source === null) return { frame, beat: null, actors: [] };
        const read: ReturnType<typeof props.production.frame> = props.production.frame(frame);
        if (!read.success)
          throw new Error(read.errors.map((error) => error.reason).join(" "), { cause: read.errors });
        const { picture } = read.value;
        if (picture.type === "gap") throw new Error("Missing picture at frame " + frame);
        const layer: IAutoMovieFilmLayer = picture.type === "play"
          ? picture
          : picture.incoming.entryId === source.entryId ? picture.incoming : picture.outgoing;
        if (layer.entryId !== source.entryId) throw new Error("Missing play " + source.entryId);
        const actors: IAutoMoviePoseKeypointActor[] = [];
        for (const performer of layer.view.performance.performers) {
          if (performer.motion === null) continue;
          const result: ReturnType<typeof compiler.film.keypoints> =
            compiler.film.keypoints(layer.view, performer.id, props.crop);
          if (!result.success)
            throw new Error(result.errors.map((error) => error.reason).join(" "), { cause: result.errors });
          actors.push({ node: performer.id, keypoints: result.value });
        }
        return { frame, beat: shotBeat(source.shotId), actors };
      },
    );
    return {
      target: props.production.sequenceId,
      fps: schedule.rate.numerator / schedule.rate.denominator,
      frameCount: frames.length,
      frames,
    };
  } finally {
    compiler.close();
  }
}

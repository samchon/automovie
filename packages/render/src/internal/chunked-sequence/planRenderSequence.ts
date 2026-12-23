import type {
  IAutoMovieCompilerFilm,
  IAutoMoviePlanSequenceRenderProps,
  IAutoMovieSequenceRenderPlan,
} from "@automovie/interface";

import { frameName } from "../capture-guides/frameName";
import { portableFileName } from "../capture-layout/portableFileName";
import { framePattern } from "../encoded-media/framePattern";
import { writeVideoArguments } from "../encoded-media/writeVideoArguments";
import { productionSchedule } from "../production-scheduling/productionSchedule";
import { frameSamples } from "./frameSamples";

/**
 * Publish the same edit and grid used for capture and sidecars.
 *
 * The default folder and video take the sequence title in any script. One plan
 * does not know the other sequences of a production: titles that differ only
 * in letter case need their own `frameDir` and `outputPath` on a file system
 * that ignores case.
 */
export function planRenderSequence(
  props: IAutoMoviePlanSequenceRenderProps,
): IAutoMovieSequenceRenderPlan {
  const id: string = props.production.sequenceId;
  if (props.spec.target !== id)
    throw new Error(`render spec target "${props.spec.target}" must equal sequence "${id}"`);
  const schedule: IAutoMovieCompilerFilm.ISchedule = productionSchedule(props.production);
  const fps: number = schedule.rate.numerator / schedule.rate.denominator;
  if (props.spec.frameFormat.fps !== fps)
    throw new Error("Render fps must match the retained production rate.");
  const times: number[] = schedule.frames.map((frame) => frame.productionSecond);
  const shots: IAutoMovieSequenceRenderPlan["shots"] = [];
  for (const [index, entry] of props.production.layout.entries.entries()) {
    if (entry.type !== "play") continue;
    shots.push({
      entry: index,
      shot: entry.play.shotId,
      start: entry.activeStart,
      end: entry.activeEnd,
      played: entry.play.played,
      offset: entry.play.trim.start,
      trim: entry.play.trim,
      ...(entry.play.playbackRate === 1 ? {} : { playbackRate: entry.play.playbackRate }),
    });
  }
  const stem: string = portableFileName(id);
  const frameDir: string = props.frameDir ?? `frames/${stem}`;
  const outputPath: string = props.outputPath ?? `${stem}.mp4`;
  const inputPattern: string = `${frameDir}/${framePattern()}`;
  return {
    target: { kind: "sequence", id },
    ...(schedule.editorialMarkers.length === 0 ? {} : { editorialMarkers: [...schedule.editorialMarkers] }),
    sequenceFps: fps,
    renderFps: fps,
    durationSeconds: schedule.terminal,
    frameCount: times.length,
    times,
    shots,
    transitionSpans: [...schedule.transitionSpans],
    frames: frameSamples(schedule, frameDir),
    frameDir,
    firstFrame: `${frameDir}/${frameName(0)}`,
    lastFrame: `${frameDir}/${frameName(times.length - 1)}`,
    inputPattern,
    outputPath,
    ffmpegArgs: writeVideoArguments({
      spec: props.spec,
      frames: { type: "files", pattern: inputPattern },
      outputPath,
    }),
  };
}

import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureSubject,
  IAutoMovieCaptureVideoSource,
  IAutoMovieRunVideoCaptureProps,
} from "@automovie/interface";
import { AutoMovieRenderPicture } from "../../picture/AutoMovieRenderPicture";
import { AutoMovieRenderInspectionRequest } from "../../scene/AutoMovieRenderInspectionRequest";
import { AutoMovieRenderCaptureFolder } from "../../capture/AutoMovieRenderCaptureFolder";
import { planVideoSceneCuts } from "../encoded-media/planVideoSceneCuts";
import { readVideoSceneCuts } from "../encoded-media/readVideoSceneCuts";
import { planRenderCapture } from "./planRenderCapture";
import { planCaptureVideoFrames } from "./planCaptureVideoFrames";
import { run } from "./run";

/**
 * Capture an encoded or generated video file as stills of its own frames: the
 * frames around every cut the file holds and every event the request names,
 * beside an even sampling, through the same folder, sheets, record and
 * comparison as a drawn capture.
 *
 * The steps, each through the injected storage and process runner:
 *
 * 1. Plan the request against the file's clock with no cuts, refusing what the
 *    file cannot give before the folder is touched.
 * 2. Open the folder, run `planVideoSceneCuts` at `request.threshold`, read the
 *    report with `readVideoSceneCuts` and delete it.
 * 3. Plan again with the cuts, so every frame within `request.window` frames of
 *    a cut is planned as an event's are.
 * 4. Run `planVideoFrames` for the planned frames, then let `runCapture` read
 *    each extracted still as its cell's picture, delete the extracted file
 *    and write the still under the cell's name.
 *
 * Each still is captioned by its frame index and estimated sampling second.
 * The exact decoder clock, when `extract` supplies one, keeps the source
 * stream and rational PTS beside the estimated sampling addresses. A planned
 * frame the file does not hold, as when the file is shorter than its stated
 * duration, is a failed cell with the cause, and a comparison against the
 * source's round at `time` matching reports it unmatched. The record lists
 * the file, the threshold and every detected cut with its score, so a file
 * with no cut records zero cuts at the threshold used.
 *
 * It rejects a request for played cues, views, passes, a sweep or an
 * inspection, since a file's pixels are drawn already, and explicit seconds
 * that fall between the file's frames.
 */
export async function runVideo(
  props: IAutoMovieRunVideoCaptureProps,
): Promise<IAutoMovieCaptureCompleteRecord> {
  // 1. What a file cannot give is refused before the folder is touched.
  const { request } = props;
  if (request.cue !== undefined)
    throw new Error(
      "A video file has no played source cues. Capture its frames by number or time.",
    );
  if (
    request.views.join(";") !== "film" ||
    request.passes.length !== 1 ||
    request.sweep !== null ||
    AutoMovieRenderInspectionRequest.formatRequest(request.inspection).length !== 0
  )
    throw new Error(
      "A video file's capture takes no views, passes, sweep or inspection: its pixels are drawn already",
    );
  const subject: IAutoMovieCaptureSubject = {
    ...props.subject,
    views: [FILE_VIEW],
    drawables: [],
    marks: [],
  };
  const fileRequest: IAutoMovieCapturePlanRequest = {
    ...request,
    views: [FILE_VIEW],
  };
  function plan(cuts: readonly number[]): IAutoMovieCapturePlan {
    const planned: IAutoMovieCapturePlan = planRenderCapture({
      request: fileRequest,
      subject,
      cuts,
    });
    const between: IAutoMovieCaptureCell | undefined = planned.cells.find(
      (cell: IAutoMovieCaptureCell): boolean => cell.time.frame === null,
    );
    if (between !== undefined)
      throw new Error(
        `Second ${between.time.seconds} falls between the frames of ${props.file}`,
      );
    return planned;
  }
  plan([]);

  // 2. Detect the cuts.
  const folder: AutoMovieRenderCaptureFolder =
    await AutoMovieRenderCaptureFolder.open({
      storage: props.storage,
      root: props.root,
      round: request.round,
      compare: request.compare,
    });
  await folder.claim([REPORT]);
  await props.run(
    planVideoSceneCuts({
      file: props.file,
      report: `${folder.directory}/${REPORT}`,
      threshold: request.threshold,
      ...(props.streamIndex === undefined
        ? {}
        : { streamIndex: props.streamIndex }),
    }),
  );
  const cuts: IRunVideoCaptureCut[] = readVideoSceneCuts(
    new TextDecoder().decode(await folder.read(REPORT)),
  );
  await folder.remove(REPORT);

  // 3. Plan with the cuts, keeping only those within the file's stated duration.
  const planned: IAutoMovieCapturePlan = plan(
    cuts
      .map((cut: { seconds: number; score: number }): number => cut.seconds)
      .filter((seconds: number): boolean => seconds <= subject.durationSeconds),
  );

  // 4. Extract the planned frames, then capture them as cells.
  const extracted: Map<number, string> = new Map(
    planned.times.map(
      (time: { frame: number | null }, index: number): [number, string] => [
        time.frame!,
        `s${String(index).padStart(5, "0")}.png`,
      ],
    ),
  );
  await folder.claim([...extracted.values()]);
  const selectedFrames: number[] = [...extracted.keys()];
  const extraction: string[] = planCaptureVideoFrames({
    file: props.file,
    frames: selectedFrames,
    directory: folder.directory,
    ...(props.streamIndex === undefined
      ? {}
      : { streamIndex: props.streamIndex }),
    presentation: props.extract !== undefined,
  });
  let presentation: IAutoMovieCaptureVideoSource.IPresentation | undefined;
  if (props.extract === undefined) await props.run(extraction);
  else presentation = await props.extract(extraction, selectedFrames);
  return run({
    plan: planned,
    folder,
    revision: props.revision,
    match: "time",
    video: {
      file: props.file,
      threshold: request.threshold,
      cuts,
      ...(presentation === undefined ? {} : { presentation }),
    },
    draw: async (
      cell: IAutoMovieCaptureCell,
    ): Promise<IAutoMovieCaptureDrawing> => {
      const name: string = extracted.get(cell.time.frame!)!;
      let bytes: Uint8Array;
      try {
        bytes = await folder.read(name);
      } catch (error) {
        throw new Error(
          `${props.file} has no frame ${cell.time.frame}: ${error instanceof Error ? error.message : String(error)}`,
          { cause: error },
        );
      }
      await folder.remove(name);
      return {
        picture: await AutoMovieRenderPicture.decodeRasterPng(bytes),
        labels: [],
        backend: BACKEND,
      };
    },
  });
}

/**
 * The view name a file's cells are drawn through: the file itself.
 */
const FILE_VIEW: string = "file";

/**
 * The report the scene-cut detection writes, deleted once read.
 */
const REPORT: string = "scenecut.txt";

/**
 * The renderer a file's still is recorded as coming from: FFmpeg decoded it.
 */
const BACKEND: string = "ffmpeg";

interface IRunVideoCaptureCut {
  seconds: number;
  score: number;
}

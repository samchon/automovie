import type {
  IAutoMovieFilmFrameClock,
  IAutoMovieResult,
  IAutoMovieSequenceRenderAndSeeRequest,
  IAutoMovieSequenceRenderFrame,
  IAutoMovieSequenceRenderPlan,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import { describeFrames } from "../capture-guides/describeFrames";
import { framePath } from "../capture-guides/framePath";
import { framePattern } from "../capture-guides/framePattern";
import { statelessFilmClock } from "../compiler-services/statelessFilmClock";
import { writeVideoArguments } from "../encoded-media/writeVideoArguments";
import { refuseVideoEncoding } from "../video-rendering/refuseVideoEncoding";

/**
 * Plan one shot of a stated duration as a sequence with that one entry.
 *
 * Frame `i` samples the shot at `i / fps`. The last frame precedes the exact
 * end, so a shortened last interval has a frame of its own. A rate or duration
 * that gives no frame, or none that can be addressed, is refused.
 */
export function planClip(
  props: Omit<IAutoMovieSequenceRenderAndSeeRequest.IClip, "adapters">,
): IAutoMovieResult<IAutoMovieSequenceRenderPlan, IAutoMovieVideoEncodingError, null> {
  const { spec, durationSeconds, frameDir, outputPath } = props;
  const fps: number = spec.frameFormat.fps;
  const clock: IAutoMovieFilmFrameClock = statelessFilmClock();
  const rate = clock.rate(fps).value;
  const count: number | null = !rate || durationSeconds <= 0
    ? 0
    : clock.frameCount(durationSeconds, rate, "ceiling").value;
  if (!rate || count === null || count === 0)
    return refuseVideoEncoding(
      "clock", "$input.durationSeconds", { durationSeconds, fps, count },
      "A positive duration whose frame count is a safe integer.",
      count === null
        ? "The encoded frame count must be a safe integer"
        : `renderVideo requires at least one frame; fps ${fps} and duration ${durationSeconds} produced zero frames`,
      "Adjust the frame rate or clip duration.",
    );
  const files: IAutoMovieRenderFrameSequence = describeFrames({
    folder: frameDir,
    count,
  });
  const frames: IAutoMovieSequenceRenderFrame[] = [];
  for (let index: number = 0; index < count; ++index) {
    const timeSeconds: number | null = clock.seconds(index, rate).value;
    if (timeSeconds === null)
      return refuseVideoEncoding("clock", "$input.frame", index,
        "A representable encoded frame", "Cannot address this frame on the video grid.",
        "Use a shorter duration or a supported frame rate.");
    frames.push({
      index,
      timeSeconds,
      path: framePath(files, index),
      shot: spec.target,
      shotTimeSeconds: timeSeconds,
      blend: null,
    });
  }
  const inputPattern: string = framePattern(files);
  return {
    success: true,
    value: {
      target: { kind: "shot", id: spec.target },
      sequenceFps: fps,
      renderFps: fps,
      durationSeconds,
      frameCount: count,
      times: frames.map(
        (frame: IAutoMovieSequenceRenderFrame): number => frame.timeSeconds,
      ),
      shots: [
        {
          entry: 0,
          shot: spec.target,
          start: 0,
          end: durationSeconds,
          played: durationSeconds,
          offset: 0,
          trim: null,
        },
      ],
      transitionSpans: [],
      frames,
      frameDir,
      firstFrame: frames[0]!.path,
      lastFrame: frames.at(-1)!.path,
      inputPattern,
      outputPath,
      ffmpegArgs: writeVideoArguments({
        spec,
        frames: { type: "files", pattern: inputPattern },
        outputPath,
      }),
    },
  };
}

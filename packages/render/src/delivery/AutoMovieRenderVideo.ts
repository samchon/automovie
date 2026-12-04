import type {
  AutoMovieGuidePass,
  IAutoMovieDeliveredCutEntry,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawnMouth,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMixFilmSound,
  IAutoMoviePlanAlphaWrapProps,
  IAutoMoviePlanVideoEncodingProps,
  IAutoMoviePlanVideoEncodingResult,
  IAutoMovieRenderAdapters,
  IAutoMovieRenderAndSeeRequest,
  IAutoMovieRenderAndSeeResult,
  IAutoMovieRenderResult,
  IAutoMovieRenderSpec,
} from "@automovie/interface";

import { AutoMovieRenderAudio } from "../audio/AutoMovieRenderAudio";
import { AutoMovieRenderMedia } from "../capture/AutoMovieRenderMedia";
import { AutoMovieRenderDraw } from "../draw/AutoMovieRenderDraw";
import type { IAutoMovieRenderDrawnVideoProps } from "../draw/IAutoMovieRenderDrawnVideoProps";
import { observeDrawActivity } from "../internal/draw-session/observeDrawActivity";
import { framePattern } from "../framePattern";
import { ffmpegArgs } from "../internal/encoded-media/ffmpegArgs";
import { guidePassFramePattern } from "../internal/capture-guides/guidePassFramePattern";
import { AutoMovieRenderPicture } from "../picture/AutoMovieRenderPicture";
import { AutoMovieRenderInspectionMarks } from "../scene/AutoMovieRenderInspectionMarks";
import { AutoMovieRenderScrub } from "../timing/AutoMovieRenderScrub";
import { AutoMovieControlChannelWriter } from "../internal/delivery-verification/AutoMovieControlChannelWriter";
import { planDeliveredCut } from "../internal/delivery-verification/planDeliveredCut";

/*
 * Most frames one video may hold: a million, eleven hours at 25 fps, which
 * bounds the frame files a render writes before it starts.
 */
const MAXIMUM_FRAMES: number = 1_000_000;

/*
 * The term bound FFmpeg's `av_parse_video_rate` passes to its rational
 * approximation: the largest numerator or denominator a parsed rate keeps.
 */
const MAXIMUM_VIDEO_RATE_TERM: bigint = 1_001_000n;

/*
 * The largest AVRational term, `INT_MAX`, with which FFmpeg's `av_d2q` retries
 * when the first bound reduces a rate's numerator or denominator to zero.
 */
const MAXIMUM_AVRATIONAL_TERM: bigint = 2_147_483_647n;

/** Public operations for Auto Movie Render Video. */
export namespace AutoMovieRenderVideo {
  /**
   * Render a clip and return the encoded output plus explicit frame artifacts.
   * The function still performs only deterministic orchestration over injected
   * host I/O; its value is the metadata contract that lets an agent inspect
   * what was captured without guessing paths or sample times.
   */
  export async function renderAndSee(
    request: IAutoMovieRenderAndSeeRequest,
  ): Promise<IAutoMovieRenderAndSeeResult> {
    return {
      spec: { ...request.spec },
      durationSeconds: request.durationSeconds,
      ...(await AutoMovieRenderVideo.render(
        request.spec,
        request.durationSeconds,
        request.frameDir,
        request.outputPath,
        request.adapters,
      )),
    };
  }

  /**
   * Render a clip of `durationSeconds` into a video, deterministically: compute
   * the frame schedule, capture each frame through the host adapter at its
   * exact `t = i / fps`, then encode the sequence with the pinned ffmpeg args.
   *
   * The schedule and effect order are deterministic; pixel and encoder output
   * depend on the supplied host. The host also owns file and task cleanup when
   * capture or encoding fails.
   */
  export async function render(
    spec: IAutoMovieRenderSpec,
    durationSeconds: number,
    dir: string,
    outputPath: string,
    adapters: IAutoMovieRenderAdapters,
  ): Promise<IAutoMovieRenderResult> {
    const times: number[] = AutoMovieRenderScrub.frameTimes(
      spec.frameFormat.fps,
      durationSeconds,
    );
    if (times.length === 0)
      throw new Error(
        `renderVideo requires at least one frame; fps ${spec.frameFormat.fps} and duration ${durationSeconds} produced zero frames`,
      );

    const frames: string[] = [];
    for (let i: number = 0; i < times.length; ++i)
      frames.push(await adapters.captureFrame(times[i]!, i, dir));
    const inputPattern: string = `${dir}/${framePattern()}`;
    const args: string[] = ffmpegArgs(spec, inputPattern, outputPath);
    const output: string = await adapters.encode(args, outputPath);
    return {
      output,
      frameCount: frames.length,
      times,
      frames: frames.map(
        (
          path: string,
          index: number,
        ): IAutoMovieRenderResult["frames"][number] => ({
          index,
          timeSeconds: times[index]!,
          path,
        }),
      ),
      frameDir: dir,
      inputPattern,
      ffmpegArgs: args,
    };
  }

  /** Return FFmpeg's exact rational presentation rate for a numeric frame rate. */
  export function frameRate(
    fps: number,
  ): IAutoMoviePlanVideoEncodingResult["frameRate"] {
    if (fps > Number(MAXIMUM_AVRATIONAL_TERM) + 3)
      throw new Error("A video's frame rate exceeds FFmpeg's range");
    const exponent: number = Math.max(0, Math.floor(Math.log2(fps)));
    const scale: number = 2 ** (61 - exponent);
    const numerator: bigint = BigInt(Math.floor(fps * scale + 0.5));
    const denominator: bigint = BigInt(scale);
    let rate: IAutoMoviePlanVideoEncodingResult["frameRate"] = boundedRate(
      numerator,
      denominator,
      MAXIMUM_VIDEO_RATE_TERM,
    );
    if (rate[0] === 0 || rate[1] === 0)
      rate = boundedRate(numerator, denominator, MAXIMUM_AVRATIONAL_TERM);
    if (rate[0] === 0 || rate[1] === 0)
      throw new Error(
        "A video's frame rate has no positive FFmpeg representation",
      );
    return rate;
  }

  /**
   * Draw and encode every native frame on the subject's clock.
   *
   * Write each frame through the supplied host before encoding. The host can
   * observe completed writes and a partial scene audit after interrupted
   * drawing. A partial audit counts only observations on the output grid it
   * actually visited. File retention belongs to the host.
   */
  export async function renderDrawnVideo(
    props: IAutoMovieRenderDrawnVideoProps,
  ): Promise<IAutoMovieDrawnVideoResult> {
    const { subject } = props.session;
    const spec: IAutoMovieRenderSpec = {
      ...props.spec,
      frameFormat: {
        width: subject.width,
        height: subject.height,
        fps: subject.fps,
      },
    };
    if (subject.sound !== undefined && props.audio !== null)
      throw new Error(
        `Subject "${subject.name}" declares both a sound list and the soundtrack "${props.audio}"; a film's sound comes from one of them.`,
      );
    // A transparent layer carries no sound; the film it is composited into does.
    const transparent: boolean = props.background === "transparent";
    if (transparent && (props.controls?.passes.length ?? 0) !== 0)
      throw new Error(
        `Subject "${subject.name}" cannot draw control passes over a transparent background; guide passes keep their own black background`,
      );
    const soundtrack: string | null = transparent
      ? null
      : subject.sound === undefined
        ? props.audio
        : `${props.frameDir}/soundtrack.wav`;
    const plan: ReturnType<typeof AutoMovieRenderVideo.planVideoEncoding> = AutoMovieRenderVideo.planVideoEncoding(
      {
        spec,
        durationSeconds: subject.durationSeconds,
        frameDir: props.frameDir,
        outputPath: props.outputPath,
        audio: soundtrack,
      },
    );

    // The sound list is mixed before any frame is drawn, so a refused receipt
    // or a missing file costs no drawing. A transparent layer writes no
    // soundtrack, but its figures still speak, so its lines are admitted alone.
    const frameRate: IAutoMovieMixFilmSound.IProps["frameRate"] = {
      numerator: plan.frameRate[0],
      denominator: plan.frameRate[1],
    };
    let mixed: IAutoMovieMixFilmSound.IResult | undefined;
    let speech: ISpeech | undefined;
    if (subject.sound !== undefined) {
      if (soundtrack !== null) {
        mixed = await AutoMovieRenderAudio.mixFilmSound({
          sound: subject.sound,
          frameRate,
          totalFrames: plan.frameCount,
          read: props.read,
          ...(subject.delivery?.loudness === undefined
            ? {}
            : { loudness: subject.delivery.loudness }),
        });
        await props.write(soundtrack, mixed.wav);
      }
      const lines: IAutoMovieMixFilmSound.ILine[] =
        mixed?.lines ??
        (await AutoMovieRenderAudio.admitDialogue({
          sound: subject.sound,
          frameRate,
          totalFrames: plan.frameCount,
          read: props.read,
        }));
      const track: IAutoMovieDialogueMouthTrack =
        AutoMovieRenderAudio.planDialogueMouths({
          lines,
          speakers: subject.sound.speakers,
          frameRate,
        });
      await props.session.speak(track);
      speech = { lines, track };
    }

    // The cut is mapped onto the very instants the frames are drawn at, before
    // any is drawn, so a malformed cut costs no drawing.
    const times: number[] = AutoMovieRenderScrub.frameTimes(
      subject.fps,
      subject.durationSeconds,
    );
    const cut: IAutoMovieDeliveredCutEntry[] | undefined =
      subject.cut === undefined
        ? undefined
        : planDeliveredCut({ timeline: subject.cut, times });

    // Control channels are admitted before any frame is drawn.
    const passes: Exclude<AutoMovieGuidePass, "beauty">[] =
      AutoMovieRenderDraw.admitControlPasses(props.controls?.passes ?? []);
    const channels: AutoMovieControlChannelWriter | undefined =
      props.controls === undefined || passes.length === 0
        ? undefined
        : new AutoMovieControlChannelWriter({
            passes,
            frameDir: props.controls.frameDir,
            write: props.write,
          });

    // Every frame of the clock, drawn and written in order.
    const frames: IRenderDrawnVideoFrame[] = [];
    const packets: IAutoMovieInspectionDiagnostics[] = [];
    const mouths: (IAutoMovieDrawnMouth[] | undefined)[] = [];
    try {
      for (const [index, seconds] of times.entries()) {
        const clock = { frame: index, seconds, frameCount: times.length };
        // One frame request ties every pass to the same seek and camera.
        const pictures: IAutoMovieDrawnPass[] = await observeDrawActivity(
          props.observe,
          { ...clock, stage: "draw-frame" },
          () =>
            props.session.frame(
              seconds,
              ["beauty", ...passes],
              "delivery",
              transparent ? "transparent" : undefined,
              "beauty",
            ),
        );
        const { picture, diagnostics }: IAutoMovieDrawnPass = pictures[0]!;
        mouths.push(pictures[0]!.mouths);
        if (diagnostics !== undefined) {
          const { time } = diagnostics;
          if (
            time.filmTime !== seconds ||
            (time.outputFrame !== undefined && time.outputFrame !== index)
          )
            throw new Error(
              `Inspection diagnostics do not match output frame ${index} at ${seconds} s.`,
            );
          packets.push({
            ...diagnostics,
            time: { ...time, outputFrame: index },
          });
        }
        const file: string = `${props.frameDir}/${AutoMovieRenderMedia.frameName(index)}`;
        await observeDrawActivity(
          props.observe,
          { ...clock, stage: "write-frame" },
          async (): Promise<void> => {
            await channels?.add(index, seconds, pictures.slice(1));
            await props.write(
              file,
              await AutoMovieRenderPicture.encodeRasterPng(picture, {
                alpha: transparent,
              }),
            );
          },
        );
        const receipt: IAutoMovieDrawnVideoResult["frames"][number] = {
          index,
          seconds,
          file,
          hash: AutoMovieRenderPicture.hashRasterImage(picture),
        };
        frames.push(receipt);
        props.frameWritten?.(receipt);
      }
    } catch (cause) {
      if (props.incompleteAudit !== undefined && packets.length !== 0) {
        try {
          props.incompleteAudit(
            AutoMovieRenderInspectionMarks.reduceEpisodes(packets, times.length),
          );
        } catch (auditFailure) {
          throw new AggregateError(
            [cause, auditFailure],
            cause instanceof Error ? cause.message : String(cause),
          );
        }
      }
      throw cause;
    }

    const diagnostics: IAutoMovieInspectionDiagnostics.IAudit | undefined =
      packets.length === 0
        ? undefined
        : AutoMovieRenderInspectionMarks.reduceEpisodes(packets, times.length);

    // The soundtrack's record, with each line's lip sync measured against the
    // mouths the subject read on the drawn frames.
    const sound: IAutoMovieDrawnVideoResult["sound"] =
      mixed === undefined || speech === undefined || soundtrack === null
        ? undefined
        : {
            file: soundtrack,
            sha256: mixed.sha256,
            receipts: mixed.lines.map(
              (
                line: IAutoMovieMixFilmSound.ILine,
              ): { line: string; pcmDigest: string } => ({
                line: line.line.id,
                pcmDigest: line.receipt.pcmDigest,
              }),
            ),
            analysis: mixed.analysis,
            loudness: mixed.loudness,
            lipSync: AutoMovieRenderAudio.measureDialogueLipSync({
              lines: speech.lines,
              track: speech.track,
              plan: mixed.plan,
              drawn: mouths,
            }),
          };
    const drawn: Pick<
      IAutoMovieDrawnVideoResult,
      "frames" | "diagnostics" | "sound" | "cut" | "controls"
    > = {
      frames,
      ...(diagnostics === undefined ? {} : { diagnostics }),
      ...(sound === undefined ? {} : { sound }),
      ...(cut === undefined ? {} : { cut }),
      ...(channels === undefined ? {} : { controls: channels.finish() }),
    };
    // A transparent render wraps its PNG files as they are; the opaque film is
    // encoded on the planned vector.
    const args: string[] = transparent
      ? AutoMovieRenderVideo.planAlphaWrap({
          frameDir: props.frameDir,
          outputPath: props.outputPath,
          frameRate: {
            numerator: plan.frameRate[0],
            denominator: plan.frameRate[1],
          },
          frameCount: plan.frameCount,
        })
      : plan.args;
    await props.encode(args, drawn);
    return { ...drawn, args, frameRate: plan.frameRate };
  }
  /** Plan a lossless, silent QuickTime wrapper for transparent PNG frames. */
  export function planAlphaWrap(props: IAutoMoviePlanAlphaWrapProps): string[] {
    if (props.frameCount <= 0)
      throw new Error(
        `An alpha wrap needs a positive whole number of frames, not ${props.frameCount}`,
      );
    const pattern: string = guidePassFramePattern("beauty");
    return [
      "-y",
      "-v",
      "error",
      "-framerate",
      `${props.frameRate.numerator}/${props.frameRate.denominator}`,
      "-i",
      `${props.frameDir}/${pattern}`,
      "-frames:v",
      String(props.frameCount),
      "-map",
      "0:v:0",
      "-c:v",
      "copy",
      "-an",
      "-map_metadata",
      "-1",
      "-fflags",
      "+bitexact",
      "-flags:v",
      "+bitexact",
      props.outputPath,
    ];
  }

  /**
   * Admit a drawn video's exact clock and raster and plan the one FFmpeg run
   * that encodes its frames, with an optional soundtrack.
   *
   * The frame count is `durationSeconds × fps` and must be a whole number from
   * 1 to a million, so the clock has no partial frame to round. The raster must
   * be positive and even on both sides, which the `yuv420p` chroma layout
   * needs. The encoder and following audit share the exact rational rate
   * selected for the commissioned numeric frame rate. The arguments are
   * `ffmpegArgs` over the frame pattern in `frameDir` (BT.709 full-range
   * samples tagged as sRGB, no B-frames), quiet below warnings, with the movie
   * and video track timescales both set to the exact rate's numerator so a
   * frame lasts its denominator in ticks and the movie clock never rounds the
   * runtime, four encoder threads and the `medium` preset, `-frames:v` and `-t`
   * pinned to the clock, and the video stream mapped explicitly; a soundtrack
   * is the second input, padded with silence (`apad`) and cut at the clock as
   * 48 kHz stereo AAC at 192 kb/s, and without one the output has no audio
   * stream.
   *
   * It throws naming what is refused: a clock that is not a whole number of
   * frames in range, an odd or empty raster, and a blank soundtrack path.
   */
  export function planVideoEncoding(
    props: IAutoMoviePlanVideoEncodingProps,
  ): IAutoMoviePlanVideoEncodingResult {
    const { fps, width, height }: IAutoMovieRenderSpec["frameFormat"] =
      props.spec.frameFormat;
    // The clock must hold whole frames: the nearest whole count must give back
    // the clock exactly.
    const frameCount: number = Math.round(props.durationSeconds * fps);
    if (
      fps <= 0 ||
      props.durationSeconds <= 0 ||
      frameCount / fps !== props.durationSeconds ||
      frameCount < 1 ||
      frameCount > MAXIMUM_FRAMES
    )
      throw new Error(
        `A video of ${props.durationSeconds} s at ${fps} fps is not a whole number of frames from 1 to ${MAXIMUM_FRAMES}`,
      );
    if (
      ![width, height].every(
        (size: number): boolean => size > 0 && size % 2 === 0,
      )
    )
      throw new Error(
        `A video raster of ${width}x${height} is not positive and even on both sides`,
      );
    if (props.audio !== null && props.audio.trim() === "")
      throw new Error("A video's soundtrack path is blank");

    const frameRate = AutoMovieRenderVideo.frameRate(fps);
    const [numerator, denominator] = frameRate;
    const rate =
      denominator === 1
        ? String(numerator)
        : [numerator, denominator].join("/");
    const base: string[] = ffmpegArgs(
      props.spec,
      `${props.frameDir}/${framePattern()}`,
      props.outputPath,
    );
    base[base.indexOf("-framerate") + 1] = rate;
    base[base.indexOf("-r") + 1] = rate;
    const codec: number = base.indexOf("-c:v");
    return {
      frameCount,
      frameRate,
      args: [
        "-v",
        "warning",
        ...base.slice(0, codec),
        ...(props.audio === null ? [] : ["-i", props.audio]),
        ...base.slice(codec, -1),

        // One clock for the movie and the video track, ticking once per
        // `numerator`: each frame lasts `denominator` ticks exactly, and the
        // track and edit durations are the media duration in the same ticks.
        "-movie_timescale",
        String(numerator),
        "-video_track_timescale",
        String(numerator),
        "-threads",
        "4",
        "-preset",
        "medium",
        "-frames:v",
        String(frameCount),
        "-map",
        "0:v:0",
        ...(props.audio === null
          ? ["-an"]
          : [
              "-map",
              "1:a:0",
              "-af",
              "apad",
              "-c:a",
              "aac",
              "-b:a",
              "192k",
              "-ar",
              "48000",
              "-ac",
              "2",
            ]),
        "-t",
        String((frameCount * denominator) / numerator),
        props.outputPath,
      ],
    };
  }
}

/*
 * Finds the nearest rational under simultaneous numerator and denominator
 * bounds.
 */
function boundedRate(
  numerator: bigint,
  denominator: bigint,
  limit: bigint,
): IAutoMoviePlanVideoEncodingResult["frameRate"] {
  let previousNumerator: bigint = 0n;
  let previousDenominator: bigint = 1n;
  let currentNumerator: bigint = 1n;
  let currentDenominator: bigint = 0n;
  while (denominator !== 0n) {
    const quotient: bigint = numerator / denominator;
    const nextNumerator: bigint =
      quotient * currentNumerator + previousNumerator;
    const nextDenominator: bigint =
      quotient * currentDenominator + previousDenominator;
    if (nextNumerator > limit || nextDenominator > limit) {
      let size: bigint =
        currentNumerator === 0n
          ? quotient
          : (limit - previousNumerator) / currentNumerator;
      if (currentDenominator !== 0n) {
        const sizeByDenominator: bigint =
          (limit - previousDenominator) / currentDenominator;
        if (sizeByDenominator < size) size = sizeByDenominator;
      }
      if (
        denominator * (2n * size * currentDenominator + previousDenominator) >
        numerator * currentDenominator
      ) {
        currentNumerator = size * currentNumerator + previousNumerator;
        currentDenominator = size * currentDenominator + previousDenominator;
      }
      break;
    }
    previousNumerator = currentNumerator;
    previousDenominator = currentDenominator;
    currentNumerator = nextNumerator;
    currentDenominator = nextDenominator;
    [numerator, denominator] = [denominator, numerator % denominator];
  }
  return [Number(currentNumerator), Number(currentDenominator)];
}

/*
 * The admitted lines and the mouth track handed to the subject.
 */
interface ISpeech {
  /*
   * The adopted lines, admitted on the film clock.
   */
  lines: IAutoMovieMixFilmSound.ILine[];

  /*
   * The mouth track handed to the subject.
   */
  track: IAutoMovieDialogueMouthTrack;
}

interface IRenderDrawnVideoFrame {
  index: number;
  seconds: number;
  file: string;
  hash: string;
}

import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieConstraintError,
  IAutoMovieControlRecordCamera,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawnMouth,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieDrawnVideoResult,
  IAutoMovieFilmSound,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionPass,
  IAutoMovieMixFilmSound,
  IAutoMovieRenderSpec,
  IAutoMovieResult,
  IAutoMovieTrackSeed,
  IAutoMovieTrackedPoint,
  IAutoMovieVideoEncodingError,
  IAutoMovieVideoEncodingPlan,
  IAutoMovieWholeBodyLandmark,
  IAutoMovieWholeBodyLandmarkState,
} from "@automovie/interface";

import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";
import type { IAutoMovieRenderDrawnVideoProps } from "../../draw/IAutoMovieRenderDrawnVideoProps";
import { describeFrames } from "../capture-guides/describeFrames";
import { framePath } from "../capture-guides/framePath";
import type { IControlChannelWriter } from "../delivery-verification/IControlChannelWriter";
import type { IControlDepth } from "../delivery-verification/IControlDepth";
import type { IFlowChannelWriter } from "../delivery-verification/IFlowChannelWriter";
import { bindTrackSeeds } from "../delivery-verification/bindTrackSeeds";
import { createControlChannelWriter } from "../delivery-verification/createControlChannelWriter";
import { finishControlChannels } from "../delivery-verification/finishControlChannels";
import { finishFlowChannel } from "../delivery-verification/finishFlowChannel";
import { readControlDepth } from "../delivery-verification/readControlDepth";
import { recordControlCamera } from "../delivery-verification/recordControlCamera";
import { recordControlLandmarks } from "../delivery-verification/recordControlLandmarks";
import { recordControlTracks } from "../delivery-verification/recordControlTracks";
import { writeControlChannelFrame } from "../delivery-verification/writeControlChannelFrame";
import { writeFlowChannelFrame } from "../delivery-verification/writeFlowChannelFrame";
import { reduceInspectionEpisodes } from "../diagnostic-overlays/reduceInspectionEpisodes";
import { admitFilmDialogue } from "../dialogue-audio/admitFilmDialogue";
import { measureDialogueLipSync } from "../dialogue-audio/measureDialogueLipSync";
import { mixFilmSound } from "../dialogue-audio/mixFilmSound";
import { planDialogueMouths } from "../dialogue-audio/planDialogueMouths";
import { DRAW_AHEAD_BYTES } from "../draw-session/DRAW_AHEAD_BYTES";
import type { IDrawAhead } from "../draw-session/IDrawAhead";
import { admitDrawControlPasses } from "../draw-session/admitDrawControlPasses";
import { createDrawAhead } from "../draw-session/createDrawAhead";
import { observeDrawActivity } from "../draw-session/observeDrawActivity";
import { buildEncodedFrameTimes } from "../encoded-timing/buildEncodedFrameTimes";
import { encodeRasterPng } from "../raster-processing/encodeRasterPng";
import { hashRasterImage } from "../raster-processing/hashRasterImage";
import { checkPoseLandmarks } from "../render-modes/checkPoseLandmarks";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { DEPTH_PASS } from "../render-passes/DEPTH_PASS";
import { POSE_PASS } from "../render-passes/POSE_PASS";
import { describeRenderPasses } from "../render-passes/describeRenderPasses";
import { readPassSettings } from "../render-passes/readPassSettings";
import type { IRenderDrawnVideoFrame } from "./IRenderDrawnVideoFrame";
import type { ISpeech } from "./ISpeech";
import { findFrozenFrames } from "./findFrozenFrames";
import { measureControlDepth } from "./measureControlDepth";
import { planVideoAlphaPipeWrap } from "./planVideoAlphaPipeWrap";
import { planVideoAlphaWrap } from "./planVideoAlphaWrap";
import { planVideoEncoding } from "./planVideoEncoding";
import { planVideoRawPipeEncoding } from "./planVideoRawPipeEncoding";
import { refuseVideoEncoding } from "./refuseVideoEncoding";
import { videoBackendFailure } from "./videoBackendFailure";

/**
 * Draw and encode every native frame on the subject's clock.
 *
 * When `streamEncode` is provided, opens the streaming FFmpeg encoder before
 * frame zero and pipes each drawn frame directly (raw RGBA for opaque films,
 * straight-alpha PNG over `image2pipe` for transparent layers) without writing
 * scratch frame files to disk. Otherwise writes each frame PNG through `write`
 * before calling `encode`. Frames are asked for ahead of the one
 * written, as many as `aheadBytes` holds and time gains from, so drawing, readback and encoding overlap; writes, receipts
 * and diagnostics still follow the clock. The host can observe completed
 * writes and a partial scene audit after interrupted drawing. A partial audit
 * counts only observations on the output grid it actually visited. File
 * retention belongs to the host. A completed video warns of every picture that
 * stays unchanged for two seconds or longer.
 *
 * A film whose sound lacks something is drawn and encoded with what sounds. Its
 * result is a failure that names what is missing and has the complete video as its
 * value.
 */
export async function renderDrawnVideo(
  props: IAutoMovieRenderDrawnVideoProps,
): Promise<IAutoMovieResult<IAutoMovieDrawnVideoResult, IAutoMovieVideoEncodingError, IAutoMovieDrawnVideoResult | null>> {
  const { subject } = props.session;
  if (props.encode === undefined && props.streamEncode === undefined)
    return refuseVideoEncoding(
      "encode", "$input.streamEncode", null,
      "An encoder for the drawn frames.",
      `Subject "${subject.name}" has no encoder to take its frames.`,
      "Supply streamEncode, or encode for frames written to files.",
    );
  const spec: IAutoMovieRenderSpec = {
    ...props.spec,
    frameFormat: {
      width: subject.width,
      height: subject.height,
      fps: subject.fps,
    },
  };
  // A film with sound events and no sound list mixes its events over an empty
  // list.
  const filmSound: IAutoMovieFilmSound | undefined =
    subject.sound ??
    (subject.soundEvents === undefined && subject.soundEventPreparation === undefined
      ? undefined
      : { lines: [], cues: [], speakers: [] });
  /** What the sound of the video lacks. */
  const lacking: IAutoMovieVideoEncodingError[] = [];
  if (filmSound !== undefined && props.audio !== null)
    lacking.push(...refuseVideoEncoding(
      "audio", "$input.audio", props.audio,
      "One soundtrack owner per film.",
      `Subject "${subject.name}" declares both ${subject.sound === undefined ? "sound events" : "a sound list"} and the soundtrack "${props.audio}"; the film sounds as the subject declares.`,
      "Choose either the subject's sound list or a supplied soundtrack.",
    ).errors);
  // A transparent layer carries no sound; the film it is composited into does.
  const transparent: boolean = props.background === "transparent";
  const soundtrack: string | null = transparent || props.silent === true
    ? null
    : filmSound === undefined
      ? props.audio
      : `${props.frameDir}/soundtrack.wav`;
  const { schedule } = subject;
  if ((subject.cut !== undefined && schedule === undefined) ||
      (schedule !== undefined && (
        schedule.rate.numerator / schedule.rate.denominator !== subject.fps ||
        schedule.terminal !== subject.durationSeconds ||
        schedule.frames.some((frame, index) => frame.index !== index)
      )))
    return refuseVideoEncoding(
      "clock", "$input.subject.schedule", subject.name,
      "The retained production schedule in encoded frame order.",
      "The capture subject and production clock disagree.",
      "Describe the subject from its retained production reader.",
    );
  let durationSeconds: number = subject.durationSeconds;
  if (schedule !== undefined) {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      const end: ReturnType<typeof compiler.film.clock.seconds> =
        compiler.film.clock.seconds(schedule.frames.length, schedule.rate);
      if (!end.success)
        return refuseVideoEncoding(
          "clock", "$input.subject.schedule", schedule.rate,
          "An addressable encoded frame boundary.",
          end.errors.map((error) => error.reason).join(" "),
          "Supply a production with a supported frame rate and duration.",
        );
      durationSeconds = end.value;
    } finally {
      compiler.close();
    }
  }
  const streaming: boolean = props.streamEncode !== undefined;
  const planned: ReturnType<typeof planVideoEncoding> = streaming
    ? planVideoRawPipeEncoding({
        spec,
        durationSeconds,
        frameDir: props.frameDir,
        outputPath: props.outputPath,
        audio: soundtrack,
      })
    : planVideoEncoding({
        spec,
        durationSeconds,
        frameDir: props.frameDir,
        outputPath: props.outputPath,
        audio: soundtrack,
      });

  if (!planned.success) return planned;
  const plan: IAutoMovieVideoEncodingPlan = planned.value;
  const admittedPasses: ReturnType<typeof admitDrawControlPasses> =
    admitDrawControlPasses(props.controls?.passes ?? [], subject.passes);
  if (!admittedPasses.success) return admittedPasses;
  const passes: string[] = admittedPasses.value.map(
    ({ id }: IAutoMovieInspectionPass): string => id,
  );
  // Settings are read once before any frame, so a wrong one costs no drawing.
  const settings: Readonly<Record<string, string>> = {
    ...props.controls?.settings,
    ...(props.controls?.pose === undefined
      ? {}
      : { [POSE_PASS.id]: props.controls.pose }),
  };
  for (const [id, text] of Object.entries(props.controls?.settings ?? {})) {
    const pass: IAutoMovieInspectionPass | undefined =
      admittedPasses.value.find(
        (entry: IAutoMovieInspectionPass): boolean => entry.id === id,
      );
    try {
      if (id === DEPTH_PASS.id)
        throw new Error("The depth pass of a film takes its range from `depth`");
      if (pass === undefined)
        throw new Error(`The pass "${id}" is not drawn beside the film`);
      readPassSettings(pass, text);
    } catch (cause: unknown) {
      return refuseVideoEncoding(
        "controls",
        `$input.controls.settings.${id}`,
        text,
        "Settings of a pass drawn beside the film, in the text of a request.",
        cause instanceof Error ? cause.message : String(cause),
        "Request the pass and give each setting a value it takes.",
      );
    }
  }

  // The sound list is mixed before any frame is drawn, because the drawn mouths
  // follow the lines that sound. A silent delivery writes no
  // soundtrack, but its figures still speak, so its lines are admitted alone.
  const frameRate: IAutoMovieMixFilmSound.IProps["frameRate"] = plan.frameRate;
  const warnings: IAutoMovieVideoEncodingError[] = [
    ...(planned.warnings ?? []),
    ...(admittedPasses.warnings ?? []),
  ];
  function audioFinding(
    finding: IAutoMovieVideoEncodingError | IAutoMovieConstraintError,
  ): IAutoMovieVideoEncodingError {
    return finding.domain === "video-encoding"
      ? finding
      : { ...finding, domain: "video-encoding", kind: "audio", source: finding };
  }
  let mixed: IAutoMovieMixFilmSound.IResult | undefined;
  let speech: ISpeech | undefined;
  if (filmSound !== undefined) {
    let soundPath: string = "$input.session.subject.sound";
    try {
      let lines: IAutoMovieMixFilmSound.ILine[];
      if (soundtrack !== null) {
        const mixing: Awaited<ReturnType<typeof mixFilmSound>> = await mixFilmSound({
          sound: filmSound,
          frameRate,
          totalFrames: plan.frameCount,
          read: props.read,
          // A stated format rounds the sound itself, to the depth it keeps.
          ...(spec.delivery === undefined ? {} : { samples: "float32" }),
          ...(subject.delivery?.loudness === undefined
            ? {}
            : { loudness: subject.delivery.loudness }),
          ...(subject.soundEvents === undefined
            ? {}
            : { events: subject.soundEvents }),
          ...(subject.soundEventPreparation === undefined
            ? {}
            : { eventPreparation: subject.soundEventPreparation }),
        });
        warnings.push(...(mixing.warnings ?? []).map(audioFinding));
        if (!mixing.success) lacking.push(...mixing.errors.map(audioFinding));
        mixed = mixing.value;
        lines = mixed.lines;
        soundPath = "$input.write";
        await props.write(soundtrack, mixed.wav);
        soundPath = "$input.session.subject.sound";
      } else {
        const dialogue: Awaited<ReturnType<typeof admitFilmDialogue>> = await admitFilmDialogue(
          {
            sound: filmSound,
            frameRate,
            totalFrames: plan.frameCount,
            read: props.read,
          },
        );
        warnings.push(...(dialogue.warnings ?? []));
        if (!dialogue.success) lacking.push(...dialogue.errors);
        lines = dialogue.value;
      }
      const track: IAutoMovieDialogueMouthTrack = planDialogueMouths({
        lines,
        speakers: filmSound.speakers,
        frameRate,
      });
      soundPath = "$input.session.speak";
      await props.session.speak(track);
      speech = { lines, track };
    } catch (cause: unknown) {
      return {
        success: false,
        value: null,
        errors: [videoBackendFailure("audio", soundPath, cause)],
      };
    }
  }

  // The cut is mapped onto the very instants the frames are drawn at, before
  // any is drawn, so a malformed cut costs no drawing.
  const times: number[] = schedule === undefined
    ? buildEncodedFrameTimes(subject.fps, durationSeconds)
    : schedule.frames.map((frame) => frame.productionSecond);
  const cut: IAutoMovieDrawnVideoResult["cut"] = schedule?.deliveredCut;

  // A depth channel's ranges are known before its first frame, because one
  // range holds for a whole shot.
  let depth: "relative" | IControlDepth | undefined;
  if (passes.includes(DEPTH_PASS.id))
    try {
      depth = await measureControlDepth(
        props.session,
        props.controls?.depth,
        times,
      );
    } catch (cause: unknown) {
      return {
        success: false,
        value: null,
        errors: [videoBackendFailure("draw", "$input.controls.depth", cause)],
      };
    }

  // Control channels are admitted before any frame is drawn.
  const channels: IControlChannelWriter | undefined =
    props.controls === undefined || passes.length === 0
      ? undefined
      : createControlChannelWriter({
          passes: admittedPasses.value,
          files: describeFrames({
            folder: props.controls.frameDir,
            count: times.length,
          }),
          write: props.write,
          ...(transparent ? { transparent } : {}),
          ...(depth === undefined ? {} : { depth }),
          settings,
          ...(props.controls.landmarks === undefined
            ? {}
            : { landmarks: props.controls.landmarks }),
        });

  // Tracks are bound before the film is drawn, so a seed over nothing costs at
  // most the seeds' own frames.
  const seeds: readonly IAutoMovieTrackSeed[] = props.controls?.tracks ?? [];
  if (seeds.length !== 0 && channels === undefined)
    return refuseVideoEncoding(
      "controls", "$input.controls.tracks", seeds,
      "Tracks recorded beside at least one control pass.",
      `Subject "${subject.name}" tracks ${seeds.length} points without a control pass to record them beside`,
      "Request the control pass the tracks condition.",
    );
  if (props.controls?.flow === true && channels === undefined)
    return refuseVideoEncoding(
      "controls", "$input.controls.flow", true,
      "Forward flow recorded beside at least one control pass.",
      `Subject "${subject.name}" asks for forward flow without a control pass to record it beside`,
      "Request the control pass the flow conditions.",
    );
  // The subject may have added landmark sets of its own to the pose pass.
  let binds: boolean;
  try {
    const pose: IAutoMovieInspectionPass = (
      subject.passes ?? describeRenderPasses()
    ).find(({ id }: IAutoMovieInspectionPass): boolean => id === POSE_PASS.id)!;
    binds =
      POSE_PASS.binds!(readPassSettings(pose, props.controls?.pose)) &&
      passes.includes(POSE_PASS.id);
  } catch (cause: unknown) {
    return refuseVideoEncoding(
      "controls",
      "$input.controls.pose",
      props.controls?.pose,
      "Settings the pose pass takes.",
      cause instanceof Error ? cause.message : String(cause),
      "Name a keypoint set of the pose pass, or leave it out.",
    );
  }
  // Landmarks are drawn only by the whole-body pose pass, and admitted whole.
  const landmarks: readonly IAutoMovieWholeBodyLandmark[] =
    props.controls?.landmarks ?? [];
  if (landmarks.length !== 0 && !binds)
    return refuseVideoEncoding(
      "controls", "$input.controls.landmarks", landmarks.length,
      "Landmarks drawn by a pose pass with the coco-wholebody preset.",
      `Subject "${subject.name}" binds ${landmarks.length} landmarks without a coco-wholebody pose pass to draw them`,
      "Request the pose pass with pose coco-wholebody.",
    );
  try {
    checkPoseLandmarks(landmarks);
  } catch (cause: unknown) {
    return refuseVideoEncoding(
      "controls",
      "$input.controls.landmarks",
      landmarks.length,
      "Landmarks the whole-body pose pass can draw.",
      cause instanceof Error ? cause.message : String(cause),
      "Bind the feet (17 to 22) and the inner face (40 to 90), each once per skin.",
    );
  }
  const poseSlot: number = 1 + passes.indexOf(POSE_PASS.id);
  const flows: IFlowChannelWriter | undefined =
    props.controls?.flow === true && channels !== undefined
      ? { files: channels.files, write: props.write, frames: [] }
      : undefined;
  const bound: Awaited<ReturnType<typeof bindTrackSeeds>> =
    await bindTrackSeeds(props.session, seeds, times);
  if (!bound.success) return bound;
  const surfaces: IAutoMovieDrawnSurfacePoint[] = bound.value;

  let args: string[] = plan.args;
  const files: IAutoMovieRenderFrameSequence = describeFrames({
    folder: props.frameDir,
    count: times.length,
  });
  if (transparent) {
    if (streaming)
      args = planVideoAlphaPipeWrap({
          outputPath: props.outputPath,
          frameRate,
          frameCount: plan.frameCount,
        });
    else {
      const alpha: ReturnType<typeof planVideoAlphaWrap> = planVideoAlphaWrap({
        frameDir: props.frameDir,
        outputPath: props.outputPath,
        frameRate,
        frameCount: plan.frameCount,
      });
      if (!alpha.success) return alpha;
      args = alpha.value;
    }
  }

  let stream: IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession | undefined;
  try {
    if (props.streamEncode !== undefined)
      stream = await props.streamEncode.begin(args, {
        width: subject.width,
        height: subject.height,
        frameCount: plan.frameCount,
        frameRate: plan.frameRate,
        transparent,
      });
  } catch (cause: unknown) {
    return {
      success: false,
      value: null,
      errors: [
        videoBackendFailure("encode", "$input.streamEncode.begin", cause),
      ],
    };
  }

  // Every frame of the clock, drawn and streamed (or written) in order.
  const frames: IRenderDrawnVideoFrame[] = [];
  const packets: IAutoMovieInspectionDiagnostics[] = [];
  const cameras: IAutoMovieControlRecordCamera[] = [];
  const placed: (readonly IAutoMovieTrackedPoint[])[] = [];
  const drawnLandmarks: (readonly IAutoMovieWholeBodyLandmarkState[])[] = [];
  const mouths: (IAutoMovieDrawnMouth[] | undefined)[] = [];
  // Set once a requested frame is refused: the run fails when the loop reaches
  // that frame, so no later frame is asked for.
  let refused: boolean = false;
  /**
   * Ask the session for one frame, and right after it for the frame's forward
   * flow when one is written. One frame request ties every pass to the same
   * seek and camera, and the flow starts from the placement those passes
   * leave standing. A refusal is held until the loop reaches the frame.
   */
  function draw(index: number): Promise<IDrawnFrame> {
    const seconds: number = times[index]!;
    const range: string | null =
      depth === undefined ? null : readControlDepth(depth, index);
    const drawn: Promise<IAutoMovieDrawnPass[]> = observeDrawActivity(
      props.observe,
      { frame: index, seconds, frameCount: times.length, stage: "draw-frame" },
      (): Promise<IAutoMovieDrawnPass[]> =>
        props.session.frame(
          seconds,
          [BEAUTY_PASS.id, ...passes],
          "delivery",
          transparent ? "transparent" : undefined,
          BEAUTY_PASS.id,
          props.controls === undefined
            ? undefined
            : {
                settings: {
                  ...settings,
                  ...(range === null ? {} : { [DEPTH_PASS.id]: range }),
                },
                ...(surfaces.length === 0 ? {} : { track: surfaces }),
                ...(landmarks.length === 0 ? {} : { landmarks }),
              },
        ),
    );
    const next: number | undefined = times[index + 1];
    const flow: Promise<Float32Array> | undefined =
      flows === undefined || next === undefined
        ? undefined
        : props.session.flow(
            {
              seconds,
              next,
              width: subject.width,
              height: subject.height,
            },
            `Flow from ${seconds} s to ${next} s`,
          );
    void flow?.catch((): undefined => undefined);
    const drawing: Promise<IDrawnFrame> = Promise.all([drawn, flow]).then(
      ([pictures, measured]: [
        IAutoMovieDrawnPass[],
        Float32Array | undefined,
      ]): IDrawnFrame =>
        measured === undefined ? { pictures } : { pictures, flow: measured },
    );
    void drawing.catch((): undefined => {
      refused = true;
      return undefined;
    });
    return drawing;
  }
  // The frames after the one being written are already asked for: the page
  // places the next while it reads this one back, and the host writes a frame
  // while the page draws the next ones.
  const texels: number = subject.width * subject.height;
  const ahead: IDrawAhead = createDrawAhead(
    texels * (4 * (1 + passes.length) + (flows === undefined ? 0 : 8)),
    props.aheadBytes ?? DRAW_AHEAD_BYTES,
    (): number => performance.now(),
  );
  const drawing: Promise<IDrawnFrame>[] = [];
  let asked: number = 0;
  function fill(): void {
    while (!refused && asked < times.length && drawing.length < ahead.depth)
      drawing.push(draw(asked++));
  }
  fill();
  let filmTime: number | undefined;
  let path: string = "$input.session.frame";
  let projection: AutoMovieCompiler | undefined;
  try {
    for (const [index, seconds] of times.entries()) {
      filmTime = seconds;
      path = "$input.session.frame";
      const clock: IFrameClock = {
        frame: index,
        seconds,
        frameCount: times.length,
      };
      const { pictures, flow }: IDrawnFrame = await drawing.shift()!;
      // The refused frame is already queued, so the loop reaches it first.
      fill();
      const { picture, diagnostics }: IAutoMovieDrawnPass = pictures[0]!;
      mouths.push(pictures[0]!.mouths);
      if (channels !== undefined)
        cameras.push(
          recordControlCamera(
            (projection ??= new AutoMovieCompiler()).film,
            index,
            seconds,
            pictures[0]!.filmCameras,
          ),
        );
      if (surfaces.length !== 0) {
        const { tracked }: IAutoMovieDrawnPass = pictures[0]!;
        if (tracked?.length !== surfaces.length)
          throw new Error(
            `Control frame ${index} places ${tracked?.length ?? 0} of ${surfaces.length} tracked points`,
          );
        placed.push(tracked);
      }
      if (landmarks.length !== 0) {
        const states: IAutoMovieDrawnPass["landmarks"] =
          pictures[poseSlot]!.landmarks;
        if (states?.length !== landmarks.length)
          throw new Error(
            `Control frame ${index} reports ${states?.length ?? 0} of ${landmarks.length} landmarks`,
          );
        drawnLandmarks.push(states);
      }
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
      const file: string = framePath(files, index);
      path =
        stream === undefined ? "$input.write" : "$input.streamEncode.writeFrame";
      await observeDrawActivity(
        props.observe,
        { ...clock, stage: "write-frame" },
        async (): Promise<void> => {
          if (channels !== undefined)
            await writeControlChannelFrame(
              channels,
              index,
              seconds,
              pictures.slice(1),
            );
          if (flows !== undefined && flow !== undefined)
            await writeFlowChannelFrame(
              flows,
              index,
              seconds,
              times[index + 1]!,
              flow,
              subject.width,
              subject.height,
            );
          if (stream !== undefined) {
            const rgba: Uint8Array = new Uint8Array(
              picture.pixels.buffer,
              picture.pixels.byteOffset,
              picture.pixels.byteLength,
            );
            const png: Uint8Array | undefined = transparent
              ? await encodeRasterPng(picture, { alpha: true })
              : undefined;
            await stream.writeFrame(
              png === undefined ? { rgba } : { rgba, png },
            );
          } else {
            await props.write(
              file,
              await encodeRasterPng(picture, { alpha: transparent }),
            );
          }
        },
      );
      const receipt: IAutoMovieDrawnVideoResult["frames"][number] = {
        index,
        seconds,
        file,
        hash: hashRasterImage(picture),
      };
      frames.push(receipt);
      path = "$input.frameWritten";
      props.frameWritten?.(receipt);
      ahead.finished();
    }
  } catch (cause: unknown) {
    // The frames still in flight settle first, so nothing draws after the
    // failure is reported; their own refusals are not the cause.
    await Promise.allSettled(drawing);
    const errors: IAutoMovieVideoEncodingError[] = [
      videoBackendFailure(
        path === "$input.streamEncode.writeFrame" ? "encode" : "draw",
        path,
        cause,
        filmTime,
      ),
      ...lacking,
    ];
    if (stream !== undefined) {
      try {
        await stream.abort();
      } catch (abortFailure: unknown) {
        errors.push(
          videoBackendFailure(
            "cleanup",
            "$input.streamEncode.abort",
            abortFailure,
          ),
        );
      }
    }
    const diagnostics: IAutoMovieInspectionDiagnostics.IAudit | undefined =
      packets.length === 0
        ? undefined
        : reduceInspectionEpisodes(packets, times.length);
    if (diagnostics !== undefined) {
      try {
        props.incompleteAudit?.(diagnostics);
      } catch (auditFailure: unknown) {
        errors.push(
          videoBackendFailure("cleanup", "$input.incompleteAudit", auditFailure),
        );
      }
    }
    return {
      success: false,
      value: stream !== undefined || frames.length === 0
        ? null
        : {
            frames,
            args,
            frameRate,
            ...(diagnostics === undefined ? {} : { diagnostics }),
          },
      errors,
    };
  } finally {
    projection?.close();
  }

  const diagnostics: IAutoMovieInspectionDiagnostics.IAudit | undefined =
    packets.length === 0
      ? undefined
      : reduceInspectionEpisodes(packets, times.length);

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
            ): IAutoMovieDrawnVideoResult.IAudioReceipt => ({
              line: line.line.id,
              pcmDigest: line.receipt.pcmDigest,
            }),
          ),
          analysis: mixed.analysis,
          loudness: mixed.loudness,
          lipSync: measureDialogueLipSync({
            lines: speech.lines,
            track: speech.track,
            plan: mixed.plan,
            drawn: mouths,
          }),
        };
  const drawn: Pick<
    IAutoMovieDrawnVideoResult,
    | "frames"
    | "diagnostics"
    | "sound"
    | "cut"
    | "controls"
    | "cameras"
    | "tracks"
    | "landmarks"
    | "flow"
  > = {
    frames,
    ...(diagnostics === undefined ? {} : { diagnostics }),
    ...(sound === undefined ? {} : { sound }),
    ...(cut === undefined ? {} : { cut }),
    ...(channels === undefined
      ? {}
      : { controls: finishControlChannels(channels), cameras }),
    ...(surfaces.length === 0
      ? {}
      : { tracks: recordControlTracks(seeds, surfaces, cameras, placed) }),
    ...(landmarks.length === 0
      ? {}
      : { landmarks: recordControlLandmarks(landmarks, drawnLandmarks) }),
    ...(flows === undefined ? {} : { flow: finishFlowChannel(flows) }),
  };
  const value: IAutoMovieDrawnVideoResult = { ...drawn, args, frameRate };
  try {
    if (stream !== undefined) await stream.end(drawn);
    // Without a stream the first check has found this one.
    else await props.encode!(args, drawn);
  } catch (cause: unknown) {
    const errors: IAutoMovieVideoEncodingError[] = [
      videoBackendFailure(
        "encode",
        stream === undefined ? "$input.encode" : "$input.streamEncode.end",
        cause,
      ),
      ...lacking,
    ];
    try {
      await stream?.abort();
    } catch (abortFailure: unknown) {
      errors.push(
        videoBackendFailure(
          "cleanup",
          "$input.streamEncode.abort",
          abortFailure,
        ),
      );
    }
    return {
      success: false,
      value: stream === undefined ? value : null,
      errors,
    };
  }
  warnings.push(...findFrozenFrames(frames));
  return {
    ...(lacking.length === 0 ? { success: true } : { success: false, errors: lacking }),
    value,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}

/** One frame's drawn passes, and its forward flow when one is written. */
interface IDrawnFrame {
  readonly pictures: IAutoMovieDrawnPass[];
  readonly flow?: Float32Array;
}

interface IFrameClock {
  readonly frame: number;
  readonly seconds: number;
  readonly frameCount: number;
}

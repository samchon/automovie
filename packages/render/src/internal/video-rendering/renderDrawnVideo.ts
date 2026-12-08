import type {
  AutoMovieGuidePass,
  IAutoMovieDeliveredCutEntry,
  IAutoMovieDialogueMouthTrack,
  IAutoMovieDrawnMouth,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMixFilmSound,
  IAutoMovieRenderSpec,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawnVideoProps } from "../../draw/IAutoMovieRenderDrawnVideoProps";
import { frameName } from "../capture-guides/frameName";
import type { IControlChannelWriter } from "../delivery-verification/IControlChannelWriter";
import { createControlChannelWriter } from "../delivery-verification/createControlChannelWriter";
import { finishControlChannels } from "../delivery-verification/finishControlChannels";
import { planDeliveredCut } from "../delivery-verification/planDeliveredCut";
import { writeControlChannelFrame } from "../delivery-verification/writeControlChannelFrame";
import { reduceInspectionEpisodes } from "../diagnostic-overlays/reduceInspectionEpisodes";
import { admitFilmDialogue } from "../dialogue-audio/admitFilmDialogue";
import { measureDialogueLipSync } from "../dialogue-audio/measureDialogueLipSync";
import { mixFilmSound } from "../dialogue-audio/mixFilmSound";
import { planDialogueMouths } from "../dialogue-audio/planDialogueMouths";
import { admitDrawControlPasses } from "../draw-session/admitDrawControlPasses";
import { observeDrawActivity } from "../draw-session/observeDrawActivity";
import { buildEncodedFrameTimes } from "../encoded-timing/buildEncodedFrameTimes";
import { encodeRasterPng } from "../raster-processing/encodeRasterPng";
import { hashRasterImage } from "../raster-processing/hashRasterImage";
import type { IRenderDrawnVideoFrame } from "./IRenderDrawnVideoFrame";
import type { ISpeech } from "./ISpeech";
import { planVideoAlphaWrap } from "./planVideoAlphaWrap";
import { planVideoEncoding } from "./planVideoEncoding";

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
  const plan: ReturnType<typeof planVideoEncoding> = planVideoEncoding({
    spec,
    durationSeconds: subject.durationSeconds,
    frameDir: props.frameDir,
    outputPath: props.outputPath,
    audio: soundtrack,
  });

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
      mixed = await mixFilmSound({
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
      (await admitFilmDialogue({
        sound: subject.sound,
        frameRate,
        totalFrames: plan.frameCount,
        read: props.read,
      }));
    const track: IAutoMovieDialogueMouthTrack =
      planDialogueMouths({
        lines,
        speakers: subject.sound.speakers,
        frameRate,
      });
    const extraWorkers: readonly Pick<
      IAutoMovieRenderDrawnVideoProps["session"],
      "frame" | "speak"
    >[] = props.workers ?? [];
    await Promise.all([
      props.session.speak(track),
      ...extraWorkers.map(
        (
          worker: Pick<
            IAutoMovieRenderDrawnVideoProps["session"],
            "frame" | "speak"
          >,
        ): Promise<void> => worker.speak(track),
      ),
    ]);
    speech = { lines, track };
  }

  // The cut is mapped onto the very instants the frames are drawn at, before
  // any is drawn, so a malformed cut costs no drawing.
  const times: number[] = buildEncodedFrameTimes(
    subject.fps,
    subject.durationSeconds,
  );
  const cut: IAutoMovieDeliveredCutEntry[] | undefined =
    subject.cut === undefined
      ? undefined
      : planDeliveredCut({ timeline: subject.cut, times });

  // Control channels are admitted before any frame is drawn.
  const passes: Exclude<AutoMovieGuidePass, "beauty">[] =
    admitDrawControlPasses(props.controls?.passes ?? []);
  const channels: IControlChannelWriter | undefined =
    props.controls === undefined || passes.length === 0
      ? undefined
      : createControlChannelWriter({
          passes,
          frameDir: props.controls.frameDir,
          write: props.write,
        });

  // Every frame of the clock, drawn and written in order. When extra worker
  // sessions are supplied, partition the clock into contiguous chunks so each
  // worker preserves temporal collision caches while an ordered watermark
  // flushes control channels, diagnostics, mouths and receipts in exact index
  // order.
  const frames: IRenderDrawnVideoFrame[] = [];
  const packets: IAutoMovieInspectionDiagnostics[] = [];
  const mouths: (IAutoMovieDrawnMouth[] | undefined)[] = [];
  const extraWorkers: readonly Pick<
    IAutoMovieRenderDrawnVideoProps["session"],
    "frame" | "speak"
  >[] = props.workers ?? [];
  try {
    if (extraWorkers.length === 0 || times.length <= 1) {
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
        const file: string = `${props.frameDir}/${frameName(index)}`;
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
            await props.write(
              file,
              await encodeRasterPng(picture, {
                alpha: transparent,
                // Opaque frames in `frameDir` are scratch inputs for FFmpeg, so
                // RFC 1950 stored blocks avoid ~25-38 ms/frame DEFLATE overhead;
                // transparent layers wrap the PNG bytes directly into `.mov`.
                compressionLevel: transparent ? 1 : 0,
              }),
            );
          },
        );
        const receipt: IAutoMovieDrawnVideoResult["frames"][number] = {
          index,
          seconds,
          file,
          hash: hashRasterImage(picture),
        };
        frames.push(receipt);
        props.frameWritten?.(receipt);
      }
    } else {
      const sessions: readonly Pick<
        IAutoMovieRenderDrawnVideoProps["session"],
        "frame" | "speak"
      >[] = [props.session, ...extraWorkers];
      const workerCount: number = Math.min(sessions.length, times.length);
      const baseChunk: number = Math.floor(times.length / workerCount);
      const extraChunk: number = times.length % workerCount;
      const slotFrames: (IRenderDrawnVideoFrame | undefined)[] = new Array(
        times.length,
      );
      const slotPackets: (IAutoMovieInspectionDiagnostics | undefined)[] =
        new Array(times.length);
      const slotMouths: (IAutoMovieDrawnMouth[] | undefined)[] = new Array(
        times.length,
      );
      const slotControls: (IAutoMovieDrawnPass[] | undefined)[] = new Array(
        times.length,
      );
      const slotDone: boolean[] = new Array(times.length).fill(false);
      let nextFlush: number = 0;
      let flushing: Promise<void> = Promise.resolve();
      let failed: boolean = false;
      let firstError: unknown;

      function scheduleFlush(): Promise<void> {
        flushing = flushing.then(async (): Promise<void> => {
          try {
            while (!failed && nextFlush < times.length && slotDone[nextFlush]) {
              const index: number = nextFlush;
              const readyFrame: IRenderDrawnVideoFrame = slotFrames[index]!;
              const readyControls: IAutoMovieDrawnPass[] | undefined =
                slotControls[index];
              slotControls[index] = undefined;
              if (channels !== undefined && readyControls !== undefined)
                await writeControlChannelFrame(
                  channels,
                  index,
                  readyFrame.seconds,
                  readyControls,
                );
              frames.push(readyFrame);
              const readyPacket: IAutoMovieInspectionDiagnostics | undefined =
                slotPackets[index];
              if (readyPacket !== undefined) packets.push(readyPacket);
              mouths.push(slotMouths[index]);
              props.frameWritten?.(readyFrame);
              ++nextFlush;
            }
          } catch (error) {
            if (!failed) {
              failed = true;
              firstError = error;
            }
          }
        });
        return flushing;
      }

      const workerTasks: Promise<void>[] = [];
      let cursor: number = 0;
      for (let w: number = 0; w < workerCount; ++w) {
        const start: number = cursor;
        const end: number = start + baseChunk + (w < extraChunk ? 1 : 0);
        cursor = end;
        const worker: Pick<
          IAutoMovieRenderDrawnVideoProps["session"],
          "frame" | "speak"
        > = sessions[w]!;
        workerTasks.push(
          (async (): Promise<void> => {
            try {
              for (let index: number = start; index < end; ++index) {
                if (failed) return;
                const seconds: number = times[index]!;
                const clock = {
                  frame: index,
                  seconds,
                  frameCount: times.length,
                };
                const pictures: IAutoMovieDrawnPass[] =
                  await observeDrawActivity(
                    props.observe,
                    { ...clock, stage: "draw-frame" },
                    () =>
                      worker.frame(
                        seconds,
                        ["beauty", ...passes],
                        "delivery",
                        transparent ? "transparent" : undefined,
                        "beauty",
                      ),
                  );
                if (failed) return;
                const { picture, diagnostics }: IAutoMovieDrawnPass =
                  pictures[0]!;
                slotMouths[index] = pictures[0]!.mouths;
                if (diagnostics !== undefined) {
                  const { time } = diagnostics;
                  if (
                    time.filmTime !== seconds ||
                    (time.outputFrame !== undefined &&
                      time.outputFrame !== index)
                  )
                    throw new Error(
                      `Inspection diagnostics do not match output frame ${index} at ${seconds} s.`,
                    );
                  slotPackets[index] = {
                    ...diagnostics,
                    time: { ...time, outputFrame: index },
                  };
                }
                const file: string = `${props.frameDir}/${frameName(index)}`;
                await observeDrawActivity(
                  props.observe,
                  { ...clock, stage: "write-frame" },
                  async (): Promise<void> => {
                    await props.write(
                      file,
                      await encodeRasterPng(picture, {
                        alpha: transparent,
                        compressionLevel: transparent ? 1 : 0,
                      }),
                    );
                  },
                );
                if (failed) return;
                if (channels !== undefined)
                  slotControls[index] = pictures.slice(1);
                slotFrames[index] = {
                  index,
                  seconds,
                  file,
                  hash: hashRasterImage(picture),
                };
                slotDone[index] = true;
                await scheduleFlush();
              }
            } catch (error) {
              if (!failed) {
                failed = true;
                firstError = error;
              }
            }
          })(),
        );
      }
      await Promise.all(workerTasks);
      if (!failed) {
        try {
          await scheduleFlush();
        } catch (error) {
          failed = true;
          firstError = error;
        }
      }
      if (failed) {
        for (let i: number = nextFlush; i < times.length; ++i) {
          const observed: IAutoMovieInspectionDiagnostics | undefined =
            slotPackets[i];
          if (observed !== undefined) packets.push(observed);
        }
        throw firstError;
      }
    }
  } catch (cause) {
    if (props.incompleteAudit !== undefined && packets.length !== 0) {
      try {
        props.incompleteAudit(reduceInspectionEpisodes(packets, times.length));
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
            ): { line: string; pcmDigest: string } => ({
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
    "frames" | "diagnostics" | "sound" | "cut" | "controls"
  > = {
    frames,
    ...(diagnostics === undefined ? {} : { diagnostics }),
    ...(sound === undefined ? {} : { sound }),
    ...(cut === undefined ? {} : { cut }),
    ...(channels === undefined ? {} : { controls: finishControlChannels(channels) }),
  };
  // A transparent render wraps its PNG files as they are; the opaque film is
  // encoded on the planned vector.
  const args: string[] = transparent
    ? planVideoAlphaWrap({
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

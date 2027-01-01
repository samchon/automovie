import { AutoMovieFilmOperations } from "@automovie/film";
import { AutoMovieGeometryMath, AutoMovieGeometryPicture } from "@automovie/geometry";
import { createTestProduction } from "../test/engine/createTestProduction";
import { createTestSchedule } from "../test/engine/createTestSchedule";
import { createTestScheduleFinding } from "../test/engine/createTestScheduleFinding";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { setImmediate } from "node:timers/promises";
import { describe, test } from "vitest";
import type {
  IAutoMovieCaptureSubject,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieDrawFlowCall,
  IAutoMovieDrawnFilmCameras,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnVideoResult,
  IAutoMovieFilmSound,
  IAutoMovieProductionReader,
  IAutoMovieProductionSoundEvent,
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieSoundRoom,
  IAutoMovieStagedMotion,
  IAutoMovieTrackSeed,
  IAutoMovieTrackedPoint,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawnVideoProps } from "../../draw/IAutoMovieRenderDrawnVideoProps";
import { describeDrawScene } from "../draw-session/describeDrawScene";
import { OUTLINE_PASS } from "../render-passes/OUTLINE_PASS";
import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { renderDrawnVideo } from "./renderDrawnVideo";
import { writeVideoSoundtrack } from "./writeVideoSoundtrack";
import { requireVideoValue } from "../test/requireVideoValue";

describe("renderDrawnVideo", (): void => {
  /** A 4 fps, half-second subject: two frames at exact binary seconds. */
  const SUBJECT: IAutoMovieCaptureSubject = {
    name: "clip",
    durationSeconds: 0.5,
    fps: 4,
    width: 2,
    height: 2,
    views: ["film"],
    drawables: [],
    marks: [],
  };

  /** The PNG signature every written frame starts with. */
  const PNG_SIGNATURE: number[] = [137, 80, 78, 71, 13, 10, 26, 10];

  /** Byte offset of the IHDR colour type: 8 signature, 8 chunk head, 9 fields. */
  const COLOUR_TYPE_OFFSET: number = 25;

  interface IHost {
    events: string[];
    files: Map<string, Uint8Array>;
    props: IAutoMovieRenderDrawnVideoProps;
  }

  /**
   * An in-memory session and file host that logs every effect; the session
   * refuses the frame at `refuse` seconds when given.
   */
  function host(
    subject: IAutoMovieCaptureSubject,
    overrides: Partial<IAutoMovieRenderDrawnVideoProps>,
    refuse?: number,
  ): IHost {
    const events: string[] = [];
    const files: Map<string, Uint8Array> = new Map();
    const props: IAutoMovieRenderDrawnVideoProps = {
      session: {
        subject,
        frame: async (
          seconds: number,
          passes: readonly string[],
          inspectionDiagnostics?: unknown,
          background?: unknown,
          diagnosticPass?: unknown,
        ): Promise<IAutoMovieDrawnPass[]> => {
          events.push(
            `frame ${seconds} ${passes.join(",")} ${inspectionDiagnostics} ${background} ${diagnosticPass}`,
          );
          if (seconds === refuse) throw new Error("frame refused");
          return passes.map((pass: string): IAutoMovieDrawnPass => ({
            pass: pass as IAutoMovieDrawnPass["pass"],
            picture: {
              width: 2,
              height: 2,
              pixels: new Uint8ClampedArray([
                255, 0, 0, 128, 0, 0, 255, 255,
                0, 255, 0, 255, 255, 255, 0, 128,
              ]),
            },
            ...(pass === "beauty" ? { filmCameras: straightAhead(seconds) } : {}),
          }));
        },
        flow: async (call: IAutoMovieDrawFlowCall): Promise<Float32Array> => {
          events.push(`flow ${call.seconds} ${call.next}`);
          const flow: Float32Array = new Float32Array(call.width * call.height * 2);
          // The first pixel moves one right and two down; the rest are unknown.
          flow.fill(1e10);
          flow[0] = 1;
          flow[1] = 2;
          return flow;
        },
      },
      spec: {
        target: "clip",
        toneMapping: "none",
        codec: "h264",
        pixelFormat: "yuv420p",
        crf: 20,
      },
      frameDir: "frames",
      outputPath: "out.mp4",
      audio: null,
      write: async (path: string, data: Uint8Array): Promise<void> => {
        events.push(`write ${path}`);
        files.set(path, data);
      },
      read: async (path: string): Promise<Uint8Array> => {
        throw new Error(`unexpected read of ${path}`);
      },
      encode: async (
        args: readonly string[],
        drawn: Pick<
          IAutoMovieDrawnVideoResult,
          "frames" | "diagnostics" | "sound" | "cut" | "controls"
        >,
      ): Promise<void> => {
        events.push(`encode ${args.at(-1)} ${drawn.frames.length}`);
      },
      frameWritten: (
        frame: IAutoMovieDrawnVideoResult["frames"][number],
      ): void => {
        events.push(`written ${frame.index}`);
      },
      ...overrides,
    };
    return { events, files, props };
  }

  test("draws the same whole-frame opening that its delivered cut records", async (): Promise<void> => {
    const fps: number = 24000 / 1001;
    for (const played of [9 / fps, 9009 / 24000]) {
      const schedule = createTestSchedule(createTestProduction([
        { shot: "a", duration: played }, { shot: "b", duration: 7 / fps },
      ], { numerator: 24000, denominator: 1001 }), [9, 7], [], new Map([[9, played]]));
      const runtime: number = schedule.terminal;
      const finding = createTestScheduleFinding();
      const { props, events }: IHost = host({
        ...SUBJECT, fps, durationSeconds: runtime, schedule,
        scheduleFindings: [finding],
        cut: {
          runtime,
          entries: [
            { entry: 0, shot: "a", start: 0, played, offset: 0 },
            { entry: 1, shot: "b", start: played, played: 7 / fps, offset: 0 },
          ],
        },
      }, {});
      const result: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(props));
      assert.equal(result.frames.length, 16);
      assert.deepEqual(result.scheduleFindings, [finding]);
      assert.notEqual(result.scheduleFindings![0], finding);
      assert.deepEqual(result.cut?.[0]?.liveFrames, [0, 9]);
      assert.deepEqual(result.cut?.[1]?.liveFrames, [9, 16]);
      assert.equal(result.frames[8]!.seconds, 8008 / 24000);
      assert.equal(result.frames[9]!.seconds, played);
      assert.equal(result.frames[10]!.seconds, 10010 / 24000);
      assert.ok(events.includes("frame " + played + " beauty delivery undefined beauty"));
    }
  });

  test("draws, writes and reports every native frame in order, then encodes once", async (): Promise<void> => {
    const { events, files, props }: IHost = host(SUBJECT, {});
    const result: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(props));
    // Both frames are asked for before the first is written.
    assert.deepEqual(events, [
      "frame 0 beauty delivery undefined beauty",
      "frame 0.25 beauty delivery undefined beauty",
      "write frames/frame_0.png",
      "written 0",
      "write frames/frame_1.png",
      "written 1",
      "encode out.mp4 2",
    ]);
    assert.deepEqual(
      result.frames.map(
        (frame: IAutoMovieDrawnVideoResult["frames"][number]): [number, number, string] => [
          frame.index,
          frame.seconds,
          frame.file,
        ],
      ),
      [
        [0, 0, "frames/frame_0.png"],
        [1, 0.25, "frames/frame_1.png"],
      ],
    );
    // One picture drawn twice hashes the same.
    assert.equal(result.frames[0]?.hash, result.frames[1]?.hash);
    assert.deepEqual(result.frameRate, { numerator: 4, denominator: 1 });
    assert.equal(result.args.at(-1), "out.mp4");
    assert.equal(result.args[result.args.indexOf("-i") + 1], "frames/frame_%01d.png");
    assert.equal("diagnostics" in result, false);
    assert.equal("sound" in result, false);
    assert.equal("cut" in result, false);
    assert.equal("scheduleFindings" in result, false);
    assert.equal("controls" in result, false);
    // The opaque film drops alpha: an 8-bit RGB PNG, colour type 2.
    const png: Uint8Array | undefined = files.get("frames/frame_0.png");
    assert.ok(png !== undefined, "the first frame is written");
    assert.deepEqual([...png.subarray(0, 8)], PNG_SIGNATURE);
    assert.equal(png[COLOUR_TYPE_OFFSET], 2);
  });

  /**
   * Each string gives the picture drawn at every quarter second, one letter a
   * picture. Eight equal letters before a change are shown for exactly the
   * two-second minimum. At the film's end it takes a ninth, because no changed
   * frame closes the run.
   */
  test("warns once for each picture that stays unchanged for two seconds", async (): Promise<void> => {
    async function freezes(shown: string): Promise<unknown[]> {
      const { events, props }: IHost = host({ ...SUBJECT, durationSeconds: shown.length / 4 }, {});
      const result: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo({
        ...props,
        session: {
          ...props.session,
          frame: async (seconds: number): Promise<IAutoMovieDrawnPass[]> => [{
            pass: "beauty",
            picture: {
              width: 2,
              height: 2,
              pixels: new Uint8ClampedArray(16).fill(shown.charCodeAt(seconds * 4)),
            },
          }],
        },
      });
      assert.equal(requireVideoValue(result).frames.length, shown.length);
      assert.equal(events.at(-1), `encode out.mp4 ${shown.length}`);
      return (result.warnings ?? []).map(({ kind, severity, value }) => ({ kind, severity, value }));
    }
    function freeze(from: number, to: number): unknown {
      return {
        kind: "draw",
        severity: "warning",
        value: {
          frames: [from, to],
          seconds: [from / 4, to / 4],
          count: to - from + 1,
          cause: "unknown",
        },
      };
    }
    assert.deepEqual(await freezes("abcdefghijkl"), []);
    assert.deepEqual(await freezes("abbbbbbbc"), []);
    assert.deepEqual(await freezes("abcccccccc"), []);
    assert.deepEqual(await freezes("aaaaaaaabc"), [freeze(0, 7)]);
    assert.deepEqual(await freezes("abbbbbbbbc"), [freeze(1, 8)]);
    assert.deepEqual(await freezes("abccccccccc"), [freeze(2, 10)]);
    assert.deepEqual(await freezes("aaaaaaaaabbbbbbbbbb"), [freeze(0, 8), freeze(9, 18)]);
    // A picture that returns after another starts a run of its own.
    assert.deepEqual(await freezes("aaaaabaaaaa"), []);
  });

  test("refuses a host without an encoder before it draws", async (): Promise<void> => {
    const { events, props }: IHost = host(SUBJECT, {});
    const { encode: _encode, ...bare }: IAutoMovieRenderDrawnVideoProps = props;
    const result: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(bare);
    assert.equal(result.success, false);
    assert.equal(result.errors[0]?.kind, "encode");
    assert.deepEqual(events, []);
  });

  test("encodes a silent film without the soundtrack its production supplies", async (): Promise<void> => {
    for (const [silent, sounds] of [[false, true], [true, false]] as const) {
      const { props }: IHost = host(SUBJECT, { audio: "score.wav", silent });
      const { args, audio }: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(props));
      assert.equal(args.includes("score.wav"), sounds);
      assert.deepEqual(audio, sounds ? [{ source: "score.wav" }] : []);
    }
  });

  test("asks for two frames beyond the one it writes, never more", async (): Promise<void> => {
    const { events, props }: IHost = host({ ...SUBJECT, durationSeconds: 1.25 }, {});
    await renderDrawnVideo(props);
    assert.deepEqual(
      events.map((event: string): string => event.split(" ").slice(0, 2).join(" ")),
      [
        "frame 0",
        "frame 0.25",
        "frame 0.5",
        "write frames/frame_0.png",
        "written 0",
        "frame 0.75",
        "write frames/frame_1.png",
        "written 1",
        "frame 1",
        "write frames/frame_2.png",
        "written 2",
        "write frames/frame_3.png",
        "written 3",
        "write frames/frame_4.png",
        "written 4",
        "encode out.mp4",
      ],
    );
  });

  test("writes the same files whatever memory the frames ahead may take", async (): Promise<void> => {
    const subject: IAutoMovieCaptureSubject = { ...SUBJECT, durationSeconds: 1 };
    const runs: [string, Uint8Array][][] = [];
    // One frame ahead at most, and all four.
    for (const aheadBytes of [1, 1_024]) {
      const { events, files, props }: IHost = host(subject, { aheadBytes });
      await renderDrawnVideo(props);
      assert.equal(events.at(-1), "encode out.mp4 4");
      if (aheadBytes === 1) assert.deepEqual(events.slice(0, 3).map((event: string): string => event.split(" ")[0]!), ["frame", "frame", "write"]);
      runs.push([...files]);
    }
    assert.deepEqual(runs[1], runs[0]);
  });

  test("settles the frames in flight before it reports a failed write", async (): Promise<void> => {
    const { events, props }: IHost = host({ ...SUBJECT, durationSeconds: 1 }, {});
    const frame: IAutoMovieRenderDrawnVideoProps["session"]["frame"] = props.session.frame;
    let settle!: () => void;
    const held: Promise<void> = new Promise((resolve: () => void): void => { settle = resolve; });
    const failing: IAutoMovieRenderDrawnVideoProps = {
      ...props,
      session: {
        ...props.session,
        // Every frame after the first answers a turn after the write has failed.
        frame: async (...args: Parameters<typeof frame>): Promise<IAutoMovieDrawnPass[]> => {
          const pictures: IAutoMovieDrawnPass[] = await frame(...args);
          if (args[0] !== 0) await held;
          events.push(`settled ${args[0]}`);
          return pictures;
        },
      },
      write: async (path: string): Promise<void> => {
        events.push(`write ${path}`);
        void setImmediate().then(settle);
        throw new Error("disk full");
      },
    };
    const result: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(failing);
    events.push("reported");
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.path, "$input.write");
    assert.equal(result.errors[0]?.reason, "disk full");
    assert.deepEqual(events.slice(-4), ["write frames/frame_0.png", "settled 0.25", "settled 0.5", "reported"]);
  });

  test("settles the picture and the flow of a frame before it reports that one refused", async (): Promise<void> => {
    for (const refused of ["picture", "flow"]) {
      const { events, props }: IHost = host(SUBJECT, {
        controls: { passes: ["depth"], frameDir: "controls", flow: true },
      });
      let settle!: () => void;
      const held: Promise<void> = new Promise((resolve: () => void): void => { settle = resolve; });
      async function answer<T>(part: string, value: () => Promise<T>): Promise<T> {
        if (part === refused) throw new Error(`${part} refused`);
        await held;
        const answered: T = await value();
        events.push(`settled ${part}`);
        return answered;
      }
      const { frame, flow }: IAutoMovieRenderDrawnVideoProps["session"] = props.session;
      const rendering: Promise<void> = renderDrawnVideo({
        ...props,
        session: {
          ...props.session,
          frame: (...args): ReturnType<typeof frame> =>
            args[0] === 0 ? answer("picture", () => frame(...args)) : frame(...args),
          flow: (...args): Promise<Float32Array> => answer("flow", () => flow(...args)),
        },
      }).then((result): void => {
        events.push(`reported ${result.success ? "success" : result.errors[0]?.reason}`);
      });
      // Every step that needs no more than the refusal runs before this returns.
      await setImmediate();
      settle();
      await rendering;
      assert.deepEqual(events.slice(-2), [
        `settled ${refused === "flow" ? "picture" : "flow"}`,
        `reported ${refused} refused`,
      ], refused);
    }
  });

  test("aborts once if the observer refuses either initial frame request", async () => {
    for (const frame of [0, 1]) {
      const { events, props }: IHost = host(SUBJECT, {
        observe: (activity): void => {
          if (activity.stage === "draw-frame" && activity.type === "requested" && activity.frame === frame)
            throw new Error("Observer unavailable");
        },
        streamEncode: {
          begin: async () => ({
            writeFrame: async (): Promise<void> => void events.push("stream-frame"),
            end: async (): Promise<void> => void events.push("stream-end"),
            abort: async (): Promise<void> => void events.push("stream-abort"),
          }),
        },
      });
      const result = await renderDrawnVideo(props);
      assert.ok(!result.success);
      assert.equal(result.errors[0]?.reason, "Observer unavailable");
      assert.equal(events.filter((event) => event.startsWith("frame ")).length, frame);
      assert.deepEqual(events.filter((event) => event.startsWith("stream")), ["stream-abort"]);
    }
  });

  test("aborts the encoder when the session throws instead of refusing its first frame", async (): Promise<void> => {
    for (const part of ["frame", "flow"] as const) {
      const { events, props }: IHost = host(SUBJECT, {
        controls: { passes: ["depth"], frameDir: "controls", flow: true },
        streamEncode: {
          begin: async (): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => ({
            writeFrame: async (): Promise<void> => void events.push("stream-frame"),
            end: async (): Promise<void> => void events.push("stream-end"),
            abort: async (): Promise<void> => void events.push("stream-abort"),
          }),
        },
      });
      const result: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo({
        ...props,
        session: {
          ...props.session,
          [part]: (): never => { throw new Error(`${part} is closed`); },
        },
      });
      assert.equal(result.success, false);
      assert.equal(result.errors[0]?.reason, `${part} is closed`);
      assert.deepEqual(events.filter((event: string): boolean => event.startsWith("stream")), ["stream-abort"]);
    }
  });

  test("wraps a transparent layer's straight-alpha frames as they are", async (): Promise<void> => {
    const { events, files, props }: IHost = host(SUBJECT, {
      background: "transparent",
      outputPath: "out.mov",
    });
    const result: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(props));
    assert.deepEqual(events, [
      "frame 0 beauty delivery transparent beauty",
      "frame 0.25 beauty delivery transparent beauty",
      "write frames/frame_0.png",
      "written 0",
      "write frames/frame_1.png",
      "written 1",
      "encode out.mov 2",
    ]);
    assert.deepEqual(result.args, [
      "-y", "-v", "error",
      "-framerate", "4/1",
      "-i", "frames/frame_%01d.png",
      "-frames:v", "2",
      "-map", "0:v:0",
      "-c:v", "copy",
      "-an",
      "-map_metadata", "-1",
      "-fflags", "+bitexact",
      "-flags:v", "+bitexact",
      "out.mov",
    ]);
    // Straight alpha survives: an 8-bit RGBA PNG, colour type 6.
    assert.equal(files.get("frames/frame_1.png")?.[COLOUR_TYPE_OFFSET], 6);
  });

  test("streams opaque raw RGBA frames straight to streamEncode with zero disk PNG writes", async (): Promise<void> => {
    const streamed: IAutoMovieRenderDrawnVideoProps.IStreamFrame[] = [];
    let begunFormat: IAutoMovieRenderDrawnVideoProps.IStreamFormat | undefined;
    let endedCount: number = 0;
    const { events, files, props }: IHost = host(SUBJECT, {
      streamEncode: {
        begin: async (
          args: readonly string[],
          format: IAutoMovieRenderDrawnVideoProps.IStreamFormat,
        ): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => {
          begunFormat = format;
          events.push(`stream-begin ${args[args.indexOf("-i") + 1]}`);
          return {
            writeFrame: async (
              frame: IAutoMovieRenderDrawnVideoProps.IStreamFrame,
            ): Promise<void> => {
              streamed.push(frame);
              events.push(`stream-frame ${frame.rgba.byteLength}`);
            },
            end: async (drawn): Promise<void> => {
              endedCount = drawn.frames.length;
              events.push(`stream-end ${drawn.frames.length}`);
            },
            abort: async (): Promise<void> => {
              events.push("stream-abort");
            },
          };
        },
      },
    });
    const result: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(props));
    assert.equal(files.size, 0);
    assert.deepEqual(begunFormat, {
      width: 2,
      height: 2,
      frameCount: 2,
      frameRate: { numerator: 4, denominator: 1 },
      transparent: false,
    });
    assert.equal(streamed.length, 2);
    assert.equal(streamed[0]?.png, undefined);
    assert.equal(endedCount, 2);
    assert.equal(result.args[result.args.indexOf("-f") + 1], "rawvideo");
    assert.equal(result.args[result.args.indexOf("-i") + 1], "pipe:0");
    assert.deepEqual(events, [
      "stream-begin pipe:0",
      "frame 0 beauty delivery undefined beauty",
      "frame 0.25 beauty delivery undefined beauty",
      "stream-frame 16",
      "written 0",
      "stream-frame 16",
      "written 1",
      "stream-end 2",
    ]);
  });

  test("streams transparent straight-alpha PNGs over image2pipe and aborts streamEncode on draw failure", async (): Promise<void> => {
    const streamed: IAutoMovieRenderDrawnVideoProps.IStreamFrame[] = [];
    const { files, props }: IHost = host(SUBJECT, {
      background: "transparent",
      outputPath: "out.mov",
      streamEncode: {
        begin: async (): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => ({
          writeFrame: async (
            frame: IAutoMovieRenderDrawnVideoProps.IStreamFrame,
          ): Promise<void> => {
            streamed.push(frame);
          },
          end: async (): Promise<void> => undefined,
          abort: async (): Promise<void> => undefined,
        }),
      },
    });
    const result: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(props));
    assert.equal(files.size, 0);
    assert.equal(result.args[result.args.indexOf("-f") + 1], "image2pipe");
    assert.equal(result.args[result.args.indexOf("-i") + 1], "pipe:0");
    assert.equal(streamed[0]?.png?.[COLOUR_TYPE_OFFSET], 6);

    let aborted: boolean = false;
    const failing: IHost = host(
      SUBJECT,
      {
        streamEncode: {
          begin: async (): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => ({
            writeFrame: async (): Promise<void> => undefined,
            end: async (): Promise<void> => undefined,
            abort: async (): Promise<void> => {
              aborted = true;
            },
          }),
        },
      },
      0.25,
    );
    const interrupted: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(failing.props);
    assert.equal(interrupted.success, false);
    assert.equal(interrupted.value, null);
    assert.equal(interrupted.errors[0]?.kind, "draw");
    assert.equal(interrupted.errors[0]?.reason, "frame refused");
    assert.equal(aborted, true);

    // Accrued warnings (e.g. silent loudness-gate warning) survive later encode failure on both
    // file-frame (partial frames retained) and streamed (value null) exits.
    const silentSound: IAutoMovieFilmSound = { lines: [], cues: [], speakers: [] };
    const streamedFail: IHost = host(
      { ...SUBJECT, sound: silentSound },
      {
        streamEncode: {
          begin: async (): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => {
            let written: number = 0;
            return {
              writeFrame: async (): Promise<void> => {
                if (++written === 2) throw new Error("second encode failed");
              },
              end: async (): Promise<void> => undefined,
              abort: async (): Promise<void> => undefined,
            };
          },
        },
      },
    );
    const streamedRes = await renderDrawnVideo(streamedFail.props);
    assert.equal(streamedRes.success, false);
    assert.equal(streamedRes.value, null);
    assert.ok(streamedRes.warnings !== undefined && streamedRes.warnings.length >= 1);

    const fileFail: IHost = host(
      { ...SUBJECT, sound: silentSound },
      {
        encode: async (): Promise<void> => {
          throw new Error("final encode failed");
        },
      },
    );
    const fileRes = await renderDrawnVideo(fileFail.props);
    assert.equal(fileRes.success, false);
    assert.ok(fileRes.value !== null && fileRes.value.frames.length > 0);
    assert.ok(fileRes.warnings !== undefined && fileRes.warnings.length >= 1);
  });

  test("mixes the subject's sound events into the soundtrack it writes", async (): Promise<void> => {
    // A half-second 1 kHz line fills the clip, so the mix has a level to master.
    const line = createDialogueReceiptFixture({
      line: "l1",
      text: "hello",
      samples: Float32Array.from(
        { length: 24_000 },
        (_: unknown, index: number): number => 0.25 * AutoMovieGeometryMath.sin((2 * Math.PI * 1000 * index) / 48_000),
      ),
      sampleRate: 48_000,
    });
    const sources: Map<string, Uint8Array> = new Map([
      ["l1.pcm", line.pcm],
      ["l1.json", line.receiptBytes],
    ]);
    const sound: IAutoMovieFilmSound = {
      lines: [{ id: "l1", text: "hello", language: "en", startFrame: 0, pcm: "l1.pcm", receipt: "l1.json" }],
      cues: [],
      speakers: [],
    };
    const knock: IAutoMovieProductionSoundEvent = {
      id: "0:yard:knock",
      shot: "yard",
      event: "knock",
      kind: "contact",
      frame: 1,
      timeSeconds: 0.25,
      emitter: { x: 0, y: 0, z: -1 },
      listener: { x: 0, y: 0, z: 0 },
      distanceMeters: 1,
      memberCount: 1,
      spreadRadiusMeters: 0,
      densityGain: 1,
      pan: 0,
      attenuation: 1 / 1.08,
      contact: { participants: [{ subject: "door", material: "wood", edges: [0.9, 0.045, 0.045] }], impactSpeed: 2 },
      seed: 7,
    };
    const read = async (path: string): Promise<Uint8Array> => sources.get(path)!;
    const quiet: IHost = host({ ...SUBJECT, sound }, { read });
    const knocked: IHost = host({ ...SUBJECT, sound, soundEvents: { events: [knock] } }, { read });
    const plain: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(quiet.props));
    const struck: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(knocked.props));
    assert.notEqual(struck.sound?.sha256, plain.sound?.sha256);
    assert.notDeepEqual(knocked.files.get("frames/soundtrack.wav"), quiet.files.get("frames/soundtrack.wav"));

    // A film whose only sound is its events mixes them over an empty list
    // into the soundtrack it writes.
    const alone: IHost = host({ ...SUBJECT, soundEvents: { events: [knock] } }, {});
    const evented: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(alone.props));
    assert.ok(alone.files.has("frames/soundtrack.wav"));
    assert.ok(alone.events.includes("write frames/soundtrack.wav"));
    assert.deepEqual(evented.sound?.receipts, []);
    assert.ok((evented.sound?.analysis.samplePeak ?? 0) > 0, "the knock alone is audible");
  });

  test("plays the sound events of a subject that also gets a soundtrack, and names both", async (): Promise<void> => {
    const { files, props }: IHost = host(
      { ...SUBJECT, soundEvents: { events: [] } },
      { audio: "song.wav" },
    );
    const result: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(props);
    assert.equal(result.success, false);
    assert.equal(result.value?.frames.length, 2);
    assert.deepEqual(result.errors.map(({ kind, reason }) => [kind, reason]), [["audio",
      'Subject "clip" declares both sound events and the soundtrack "song.wav"; the film sounds as the subject declares.']]);
    assert.ok(files.has("frames/soundtrack.wav"));
  });

  test("encodes the whole film and names a line that has no recording", async (): Promise<void> => {
    const { events, props }: IHost = host({
      ...SUBJECT,
      sound: {
        lines: [{ id: "l1", text: "hello", language: "en", startFrame: 0, pcm: "lost.pcm", receipt: "lost.json" }],
        cues: [], speakers: [],
      },
    }, { read: async (path: string): Promise<never> => { throw new Error(`no ${path}`); } });
    const result: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(props);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [["audio", "$input.sound.lines[0].pcm"]]);
    assert.equal(result.value?.frames.length, 2);
    assert.deepEqual(result.value.sound?.receipts, []);
    assert.ok(events.some((event) => event.startsWith("encode")));
  });

  test("keeps the coverage of control passes drawn over a transparent background", async (): Promise<void> => {
    const { files, props }: IHost = host(SUBJECT, {
      background: "transparent",
      controls: { passes: ["normal"], frameDir: "controls" },
    });
    const result: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(props));
    assert.equal(result.controls?.[0]?.alpha, "coverage");
    // Colour type 6 is RGBA.
    assert.equal(files.get("controls/frame_0.normal.png")?.[25], 6);
  });

  test("records every frame's cameras beside the control channels it draws", async (): Promise<void> => {
    function session(props: IAutoMovieRenderDrawnVideoProps, stated: boolean): IAutoMovieRenderDrawnVideoProps["session"] {
      return {
        ...props.session,
        frame: async (seconds: number, passes: readonly string[]): Promise<IAutoMovieDrawnPass[]> =>
          passes.map((pass: string): IAutoMovieDrawnPass => ({
            pass: pass as IAutoMovieDrawnPass["pass"],
            picture: { width: 2, height: 2, pixels: new Uint8ClampedArray(16) },
            // A symmetric lens that moves back a metre every quarter second.
            ...(pass === "beauty" && stated
              ? { filmCameras: straightAhead(seconds) }
              : {}),
          })),
      };
    }
    const controls = { passes: ["depth"] as const, frameDir: "controls" };
    const stated: IHost = host(SUBJECT, { controls: { ...controls, passes: [...controls.passes] } });
    const result: IAutoMovieDrawnVideoResult = requireVideoValue(
      await renderDrawnVideo({ ...stated.props, session: session(stated.props, true) }),
    );
    assert.deepEqual(
      result.cameras?.map(({ index, seconds, guide, film }) => [
        index,
        seconds,
        guide.camera.translation.z,
        film.length,
      ]),
      [
        [0, 0, 0, 1],
        [1, 0.25, 1, 1],
      ],
    );
    assert.equal(result.controls?.length, 1);

    const silent: IHost = host(SUBJECT, { controls: { ...controls, passes: [...controls.passes] } });
    const refused: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo({
      ...silent.props,
      session: session(silent.props, false),
    });
    assert.equal(refused.success, false);
    assert.equal(refused.errors[0]?.path, "$input.session.frame");
    assert.equal(refused.errors[0]?.reason, "Control frame 0 reports no film camera");
    assert.equal(silent.files.size, 0);
  });

  test("draws a whole shot's depth over one range measured before its first frame", async (): Promise<void> => {
    const asked: unknown[] = [];
    async function render(
      depth: "linear" | "inverse" | "relative" | { law: "linear"; near: number; far: number } | undefined,
      measures: boolean,
    ): Promise<unknown> {
      asked.length = 0;
      const { props }: IHost = host(SUBJECT, {
        controls: { passes: ["depth"], frameDir: "controls", ...(depth === undefined ? {} : { depth }) },
      });
      const result: IAutoMovieDrawnVideoResult = requireVideoValue(
        await renderDrawnVideo({
          ...props,
          session: {
            ...props.session,
            ...(measures
              ? {
                  // A thing 2 m away recedes to 3 m within the one shot.
                  depth: async ({ seconds }: { seconds: number }) => {
                    asked.push(seconds);
                    return { shot: null, extent: { near: 2, far: 2 + seconds * 4 } };
                  },
                }
              : {}),
            frame: async (seconds, passes, _diagnostics, _background, _pass, options): Promise<IAutoMovieDrawnPass[]> => {
              asked.push(options?.settings?.depth);
              return passes.map((pass): IAutoMovieDrawnPass => ({
                pass: pass as IAutoMovieDrawnPass["pass"],
                picture: { width: 2, height: 2, pixels: new Uint8ClampedArray(16) },
                ...(pass === "beauty" ? { filmCameras: straightAhead(seconds) } : {}),
              }));
            },
          },
        }),
      );
      return result.controls?.[0]?.convention;
    }
    for (const law of ["linear", "inverse"] as const) {
      assert.deepEqual(await render(law === "linear" ? undefined : law, true), {
        pass: "depth", kind: law, ranges: [{ frame: 0, nearMetres: 2, farMetres: 3 }],
      });
      assert.deepEqual(asked, [0, 0.25, `${law}:2,3`, `${law}:2,3`]);
    }
    assert.deepEqual(await render({ law: "linear", near: 1, far: 9 }, true), {
      pass: "depth", kind: "linear", ranges: [{ frame: 0, nearMetres: 1, farMetres: 9 }],
    });
    assert.deepEqual(asked, ["linear:1,9", "linear:1,9"]);
    assert.deepEqual(await render("relative", true), { pass: "depth", kind: "relative-inverse", near: "bright" });
    assert.deepEqual(asked, ["relative", "relative"]);
    assert.deepEqual(await render(undefined, false), { pass: "depth", kind: "relative-inverse", near: "bright" });
  });

  test("records each track beside the channels and ends it at the cut", async (): Promise<void> => {
    const surface: IAutoMovieDrawnSurfacePoint = {
      path: "ball", topology: "sha256:ball", corner: 6, barycentric: [0.5, 0.25, 0.25],
    };
    const asked: [number, number, number][] = [];
    function session(
      props: IAutoMovieRenderDrawnVideoProps,
      answers: boolean,
    ): IAutoMovieRenderDrawnVideoProps["session"] {
      return {
        ...props.session,
        frame: async (
          seconds, passes, _diagnostics, _background, _diagnosticPass, options,
        ): Promise<IAutoMovieDrawnPass[]> => {
          asked.push([seconds, options?.pick?.length ?? 0, options?.track?.length ?? 0]);
          const cameras: IAutoMovieDrawnFilmCameras = straightAhead(seconds);
          // The second shot starts at half a second.
          const shown: IAutoMovieDrawnFilmCameras.ISource = {
            ...cameras.shown, entry: seconds < 0.5 ? 0 : 1, shot: seconds < 0.5 ? "a" : "b",
          };
          return passes.map((pass, slot): IAutoMovieDrawnPass => ({
            pass,
            picture: { width: 2, height: 2, pixels: new Uint8ClampedArray(16) },
            ...(pass === "beauty" ? { filmCameras: { ...cameras, shown } } : {}),
            ...(slot === 0 && options?.pick !== undefined
              ? {
                  picks: options.pick.map((point) => ({
                    point,
                    hits: [{
                      path: "ball", attributes: [], opaque: true, depth: 2,
                      point: { x: 0, y: 0, z: -2 }, surface,
                    }],
                    skipped: [],
                  })),
                }
              : {}),
            ...(slot === 0 && options?.track !== undefined && answers
              ? {
                  tracked: options.track.map((): IAutoMovieTrackedPoint => ({
                    state: "visible", pixel: { x: seconds, y: 1 }, depth: 2,
                    point: { x: seconds, y: 0, z: -2 },
                  })),
                }
              : {}),
          }));
        },
      };
    }
    const cut: IAutoMovieCaptureSubject = {
      ...SUBJECT,
      durationSeconds: 1,
      schedule: createTestSchedule(createTestProduction([
        { shot: "a", duration: 0.5 }, { shot: "b", duration: 0.5 },
      ], 4), [2, 2]),
      cut: {
        runtime: 1,
        entries: [
          { entry: 0, shot: "a", start: 0, played: 0.5, offset: 0 },
          { entry: 1, shot: "b", start: 0.5, played: 0.5, offset: 0 },
        ],
      },
    };
    const tracks: IAutoMovieTrackSeed[] = [{ id: "ball", frame: 1, u: 0.5, v: 0.5 }];
    const { props }: IHost = host(cut, {
      controls: { passes: ["depth"], frameDir: "controls", tracks },
    });
    const result: IAutoMovieDrawnVideoResult = requireVideoValue(
      await renderDrawnVideo({ ...props, session: session(props, true) }),
    );
    // One bound draw at the seed's frame, then every frame tracks the point.
    assert.deepEqual(asked, [[0.25, 1, 0], [0, 0, 1], [0.25, 0, 1], [0.5, 0, 1], [0.75, 0, 1]]);
    const [track] = result.tracks ?? [];
    assert.deepEqual([track?.id, track?.frame, track?.entry, track?.surface], ["ball", 1, 0, surface]);
    assert.deepEqual(
      track?.samples.map((sample: IAutoMovieTrackedPoint) =>
        sample.state === "ended" ? sample.state : sample.pixel?.x),
      [0, 0.25, "ended", "ended"],
    );

    const silent: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo({
      ...props, session: session(props, false),
    });
    assert.equal(silent.success, false);
    assert.equal(silent.errors[0]?.reason, "Control frame 0 places 0 of 1 tracked points");

    const bare: IHost = host(SUBJECT, { controls: { passes: [], frameDir: "controls", tracks } });
    const refused: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(bare.props);
    assert.equal(refused.success, false);
    assert.equal(refused.errors[0]?.path, "$input.controls.tracks");
    assert.deepEqual(bare.events, []);
  });

  test("draws the passes at their settings and refuses one that is not drawn or takes no such value", async (): Promise<void> => {
    const { props }: IHost = host(SUBJECT, {
      controls: { passes: ["outline"], frameDir: "controls", settings: { outline: "3" } },
    });
    const given: (Readonly<Record<string, string>> | undefined)[] = [];
    const result: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo({
      ...props,
      session: {
        ...props.session,
        frame: async (...args): Promise<IAutoMovieDrawnPass[]> => {
          given.push(args[5]?.settings);
          return props.session.frame(...args);
        },
      },
    }));
    assert.deepEqual(given, [{ outline: "3" }, { outline: "3" }]);
    assert.deepEqual(result.controls?.[0]?.convention, { pass: "outline", kind: "declared", description: OUTLINE_PASS.description, parameters: OUTLINE_PASS.parameters, values: { width: 3, bodies: true, steps: true, folds: true, angle: 30 } });
    const wrong: readonly Readonly<Record<string, string>>[] = [
      { outline: "wide" },
      { normal: "1" },
      { depth: "linear:0,5" },
    ];
    for (const settings of wrong) {
      const bare: IHost = host(SUBJECT, { controls: { passes: ["outline", "depth"], frameDir: "controls", settings } });
      const refused: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(bare.props);
      assert.equal(refused.success, false);
      assert.equal(refused.errors[0]?.path, `$input.controls.settings.${Object.keys(settings)[0]}`);
      assert.deepEqual(bare.events, []);
    }
  });

  test("writes each frame's flow to the next beside the channels and digests it", async (): Promise<void> => {
    const { events, files, props }: IHost = host(SUBJECT, {
      controls: { passes: ["depth"], frameDir: "controls", flow: true },
    });
    const result: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo({
      ...props,
      session: {
        ...props.session,
        frame: async (seconds: number, passes: readonly string[]): Promise<IAutoMovieDrawnPass[]> =>
          passes.map((pass: string): IAutoMovieDrawnPass => ({
            pass: pass as IAutoMovieDrawnPass["pass"],
            picture: { width: 2, height: 2, pixels: new Uint8ClampedArray(16) },
            ...(pass === "beauty" ? { filmCameras: straightAhead(seconds) } : {}),
          })),
      },
    }));
    // Two frames, so only the first has a next frame to flow to.
    assert.deepEqual(events.filter((event: string): boolean => event.startsWith("flow")), ["flow 0 0.25"]);
    const flo: Uint8Array = new Uint8Array(12 + 2 * 2 * 2 * 4);
    const view: DataView = new DataView(flo.buffer);
    view.setFloat32(0, 202021.25, true);
    view.setInt32(4, 2, true);
    view.setInt32(8, 2, true);
    [1, 2, 1e10, 1e10, 1e10, 1e10, 1e10, 1e10].forEach((value: number, at: number): void =>
      view.setFloat32(12 + at * 4, value, true));
    assert.deepEqual(files.get("controls/frame_0.flow.flo"), flo);
    for (const name of ["flow-valid.png", "flow.png"])
      assert.ok(files.has(`controls/frame_0.${name}`), name);
    assert.equal([...files.keys()].some((path: string): boolean => path.includes("frame_1.flow")), false);

    const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
    const flow = result.flow!;
    assert.deepEqual(flow.inputPattern, {
      flow: "frame_%01d.flow.flo",
      valid: "frame_%01d.flow-valid.png",
      color: "frame_%01d.flow.png",
    });
    assert.equal(flow.frameCount, 1);
    assert.deepEqual(flow.frames, [{
      index: 0,
      seconds: 0,
      next: 0.25,
      known: 1,
      sha256: {
        flow: sha256(flo),
        valid: sha256(files.get("controls/frame_0.flow-valid.png")!),
        color: sha256(files.get("controls/frame_0.flow.png")!),
      },
    }]);
    assert.equal(flow.sequenceSha256, sha256(new TextEncoder().encode(`${sha256(flo)}\n`)));

    const bare: IHost = host(SUBJECT, { controls: { passes: [], frameDir: "controls", flow: true } });
    const refused: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(bare.props);
    assert.equal(refused.success, false);
    assert.equal(refused.errors[0]?.path, "$input.controls.flow");
    assert.deepEqual(bare.events, []);
  });

  test("stops at a refused frame without a later write or an encode", async (): Promise<void> => {
    const { events, props }: IHost = host(SUBJECT, {}, 0.25);
    const result: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(props);
    assert.equal(result.success, false);
    assert.equal(result.errors[0]?.reason, "frame refused");
    assert.equal(result.errors[0]?.location?.filmTime, 0.25);
    assert.deepEqual(result.value?.frames.map(({ index }) => index), [0]);
    assert.deepEqual(events, [
      "frame 0 beauty delivery undefined beauty",
      "frame 0.25 beauty delivery undefined beauty",
      "write frames/frame_0.png",
      "written 0",
    ]);
  });

  function straightAhead(seconds: number): IAutoMovieDrawnFilmCameras {
    const source: IAutoMovieDrawnFilmCameras.ISource = {
      entry: null,
      shot: null,
      time: seconds,
      projection: {
        width: 2,
        height: 2,
        worldToView: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -4 * seconds, 1],
        viewToClip: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1.02, -1, 0, 0, -2.02, 0],
        layers: 1,
      },
    };
    return { shown: source, layers: [{ ...source, weight: 1 }] };
  }

  test("asks for no frame after one it already knows is refused", async (): Promise<void> => {
    const { events, props }: IHost = host({ ...SUBJECT, durationSeconds: 1.25 }, {}, 0.5);
    const result: Awaited<ReturnType<typeof renderDrawnVideo>> = await renderDrawnVideo(props);
    assert.equal(result.success, false);
    assert.equal(result.errors[0]?.reason, "frame refused");
    assert.equal(result.errors[0]?.location?.filmTime, 0.5);
    assert.deepEqual(result.value?.frames.map(({ index }) => index), [0, 1]);
    assert.deepEqual(
      events.map((event: string): string => event.split(" ").slice(0, 2).join(" ")),
      [
        "frame 0",
        "frame 0.25",
        "frame 0.5",
        "write frames/frame_0.png",
        "written 0",
        "write frames/frame_1.png",
        "written 1",
      ],
    );
  });

  test("releases written soundtrack WAVE bytes before drawing while keeping metadata and lip-sync lines (#8758)", async (): Promise<void> => {
    const speech: Float32Array = Float32Array.from(
      { length: 24_000 },
      (_: unknown, index: number): number => 0.25 * AutoMovieGeometryMath.sin((2 * Math.PI * 1000 * index) / 48_000),
    );
    const fixture = createDialogueReceiptFixture({ line: "l1", text: "hello", samples: speech, sampleRate: 48_000 });
    const sources: Map<string, Uint8Array> = new Map([
      ["l1.pcm", fixture.pcm],
      ["l1.json", fixture.receiptBytes],
    ]);
    let writtenWav: Uint8Array | undefined;
    const result = await writeVideoSoundtrack({
      mix: {
        sound: {
          lines: [{ id: "l1", text: "hello", language: "en", startFrame: 0, pcm: "l1.pcm", receipt: "l1.json" }],
          cues: [],
          speakers: [],
        },
        frameRate: { numerator: 24, denominator: 1 },
        totalFrames: 24,
        read: async (path: string): Promise<Uint8Array> => sources.get(path)!,
      },
      soundtrack: "frames/soundtrack.wav",
      write: async (_path: string, bytes: Uint8Array): Promise<void> => {
        writtenWav = bytes;
      },
      warnings: [],
    });
    assert.ok(result.success && writtenWav !== undefined);
    // Plain stereo PCM16 at 48 kHz for 1 s has 44 + 4 * 48_000 = 192_044 WAVE bytes.
    assert.equal(writtenWav.byteLength, 44 + 4 * 48_000);
    // Deterministically walk renderer-owned retained metadata graph: 0 WAVE bytes reachable.
    function reachableBufferBytes(root: unknown, target: ArrayBufferLike): number {
      const seen = new Set<unknown>();
      let bytes: number = 0;
      const walk = (node: unknown): void => {
        if (node === null || (typeof node !== "object" && typeof node !== "function") || seen.has(node)) return;
        seen.add(node);
        if (ArrayBuffer.isView(node)) {
          if (node.buffer === target) bytes += node.byteLength;
          return;
        }
        if (node === target) {
          bytes += target.byteLength;
          return;
        }
        if (Array.isArray(node)) {
          for (const item of node) walk(item);
          return;
        }
        for (const val of Object.values(node as Record<string, unknown>)) walk(val);
      };
      walk(root);
      return bytes;
    }
    assert.equal(reachableBufferBytes(result.value, writtenWav.buffer), 0);
    assert.equal("wav" in result.value.metadata, false);
    assert.equal(result.value.metadata.lines.length, 1);
    assert.equal(
      result.value.metadata.sha256,
      AutoMovieGeometryPicture.digestAutoMovieBytes(writtenWav),
    );
    // Positive control: retaining { wav, ...metadata } keeps all 44 + 4F bytes reachable.
    assert.equal(
      reachableBufferBytes({ ...result.value.metadata, wav: writtenWav }, writtenWav.buffer),
      44 + 4 * 48_000,
    );

    // Failed write returns audio failure without drawing any frames.
    const writeErr = await writeVideoSoundtrack({
      mix: {
        sound: { lines: [], cues: [], speakers: [] },
        frameRate: { numerator: 24, denominator: 1 },
        totalFrames: 12,
        read: async (): Promise<Uint8Array> => { throw new Error("unused"); },
      },
      soundtrack: "frames/soundtrack.wav",
      write: async (): Promise<void> => { throw new Error("disk full"); },
      warnings: [],
    });
    assert.equal(writeErr.success, false);
    assert.equal(writeErr.errors[0]?.path, "$input.write");
  });

  test("avoids copying schedule.frames into a redundant F-length seconds array on video-only render (#8759)", async (): Promise<void> => {
    for (const count of [8, 16]) {
      const durationSeconds: number = count / 4;
      const baseSchedule = createTestSchedule(
        createTestProduction([{ shot: "s", duration: durationSeconds }], { numerator: 4, denominator: 1 }),
        [count],
      );
      let mapCalls: number = 0;
      const guardedFrames = new Proxy(baseSchedule.frames, {
        get(target, prop, receiver) {
          if (prop === "map") {
            return (...args: Parameters<typeof target.map>) => {
              ++mapCalls;
              return target.map(...args);
            };
          }
          const value: unknown = Reflect.get(target, prop, receiver);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      const scheduledSubject: IAutoMovieCaptureSubject = {
        ...SUBJECT,
        durationSeconds,
        schedule: { ...baseSchedule, frames: guardedFrames },
      };
      const checkpoints: number[] = [];
      const { props }: IHost = host(scheduledSubject, {
        observe: (activity): void => {
          if (activity.stage === "draw-frame" && activity.type === "requested" && activity.frame !== undefined)
            checkpoints.push(activity.frame);
        },
      });
      const result: IAutoMovieDrawnVideoResult = requireVideoValue(await renderDrawnVideo(props));
      assert.equal(mapCalls, 0);
      assert.equal(result.frames.length, count);
      assert.deepEqual(checkpoints, Array.from({ length: count }, (_, i) => i));
      assert.deepEqual(result.cut, baseSchedule.deliveredCut);
    }
  });

  test("delivers staged sound sources across browser capture serialization and direct production reader (#8847, #9001)", async (): Promise<void> => {
    const rate = { numerator: 24, denominator: 1 } as const;
    const emptyMotion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "st-video-9001",
      digest: "",
      interval: { start: 0, end: 1 },
      relations: [],
      events: [],
      instants: [],
      curves: [],
      orders: [{ interval: { start: 0, end: 1 }, bodies: Int32Array.of() }],
      bodies: [],
    };
    const makeShot = (id: string, duration: number, yaw180: boolean) => ({
      type: "shot",
      id,
      name: null,
      scene: { type: "reference", target: "scene", id: "sc" },
      subjects: [],
      source: {
        start: { type: "second", seconds: 0 },
        end: { type: "second", seconds: duration },
      },
      placement: {
        type: "fixed",
        frame: {
          position: { x: 0, y: 0, z: 0 },
          rotation: yaw180
            ? { x: 0, y: 1, z: 0, w: 0 }
            : { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      solve: { type: "track" },
      lens: {
        focalLength: 50,
        sensorWidth: 36,
        sensorHeight: 24,
        shiftX: 0,
        shiftY: 0,
        near: 0.1,
        far: 100,
      },
      focus: { type: "distance", metres: 4 },
      exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
      clearance: { type: "refuse", radius: 0.1 },
      lightSet: null,
    });
    const members: Record<string, unknown>[] = [
      { type: "staging", id: "st-video-9001", bodies: [], tolerance: { distance: 0.01, angle: 0.1, time: 0.001 } },
      {
        type: "scene",
        id: "sc",
        name: null,
        staging: { type: "reference", target: "staging", id: "st-video-9001" },
        environment: null,
      },
      makeShot("shot-a", 0.25, false),
      makeShot("shot-b", 0.75, true),
      {
        type: "sequence",
        id: "seq-video-9001",
        name: "seq-video-9001",
        rate,
        entries: [
          { type: "play", id: "play-0", shot: { type: "reference", target: "shot", id: "shot-a" }, trim: null, playbackRate: 1, transition: null },
          { type: "play", id: "play-1", shot: { type: "reference", target: "shot", id: "shot-b" }, trim: null, playbackRate: 1, transition: null },
        ],
      },
    ];
    let traceSeq: number = 0;
    const request: IAutoMovieCompilerRequest = {
      trace: <V>(op: (req: IAutoMovieCompilerRequest) => V) => ({
        value: op(request),
        dependency: {
          complete: true,
          digest: `sha256:${String(++traceSeq).padStart(64, "0")}`,
        },
      }),
      run: (_site: unknown, evaluate: (ctx: unknown) => unknown) =>
        evaluate({
          index: () => [],
          service: (_name: string, fn: (input: unknown) => unknown, input: unknown) =>
            fn(input),
          member: (target: string, id: string) => {
            const hit = members.find((m) => m.type === target && m.id === id);
            return hit ? { id: hit.id, field: (name: string) => ({ value: hit[name] }) } : undefined;
          },
        }),
      with: (): IAutoMovieCompilerRequest => request,
      environment: {
        compile: () => ({ success: true, value: null }),
        display: () => ({ success: true, value: [] }),
        lights: () => ({ success: true, value: null }),
        lightSets: () => ({ success: true, value: [] }),
      },
      staging: {
        compile: () => ({ success: true, value: { motion: emptyMotion, report: { statements: [] } } }),
      },
    } as unknown as IAutoMovieCompilerRequest;
    const registry: IAutoMovieCompilerRegistry = {
      register: ({
        execute,
      }: {
        execute: (ctx: unknown, key: unknown) => unknown;
      }) => (ctx: unknown, key: unknown) => execute(ctx, key),
    } as unknown as IAutoMovieCompilerRegistry;
    const prepared = AutoMovieFilmOperations.install(registry)(request).prepare("seq-video-9001");
    assert.ok(prepared.success && prepared.value !== null);
    const trackedProd: IAutoMovieProductionReader = prepared.value;

    let cartOffsetX: number = 4;
    let siteOffsetX: number = 3;
    let cameraReads: number = 0;
    let stagedReads: number = 0;
    let layerReads: number = 0;
    const origLayerCamera = trackedProd.layerCamera.bind(trackedProd);
    // Film sends exact frame ratios to its retained reader. Only the fixture's
    // numeric trajectory and sample timestamp need seconds as a number.
    type Instant = number | { readonly n: bigint; readonly d: bigint };
    let ratioReads = 0;
    function secondsOf(instant: Instant): number {
      if (typeof instant === "number") return instant;
      ++ratioReads;
      assert.ok(instant.d > 0n);
      const seconds = Number(instant.n) / Number(instant.d);
      assert.ok(seconds >= 0 && seconds < Infinity);
      return seconds;
    }
    Object.defineProperties(trackedProd, {
      layerCamera: {
        configurable: true,
        value: (entryId: string, second: number) => {
          ++cameraReads;
          return origLayerCamera(entryId, second);
        },
      },
      layerStaged: {
        configurable: true,
        value: (_entryId: string, instant: Instant) => {
          ++stagedReads;
          const second = secondsOf(instant);
          return {
            success: true as const,
            value: {
              motion: { bodies: [{ id: "cart" }] },
              sample: {
                second,
                side: "right" as const,
                bodies: [
                  {
                    type: "present" as const,
                    frames: Float64Array.of(cartOffsetX, 0, -2, 0, 0, 0, 1),
                    values: Float64Array.of(),
                    loose: [],
                  },
                ],
              },
            },
          };
        },
      },
      layer: {
        configurable: true,
        value: (entryId: string, instant: Instant) => {
          ++layerReads;
          const second = secondsOf(instant);
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId,
              view: {
                environment: {
                  id: "env-video-9001",
                  key: "k-video-9001",
                  placements: [
                    {
                      id: "kiosk",
                      entryId: "kiosk",
                      path: ["kiosk"],
                      iterations: [],
                      frame: {
                        position: { x: siteOffsetX + second * 2, y: 0, z: -2 },
                        rotation: { x: 0, y: 0, z: 0, w: 1 },
                      },
                      model: null,
                      bounds: null,
                      anchored: false,
                      anchoredParts: [],
                    },
                  ],
                  spaces: [],
                },
                draws: [
                  {
                    placement: "kiosk",
                    model: {
                      affordances: [
                        {
                          id: "speaker",
                          kind: "site",
                          frame: {
                            translation: { x: 1, y: 0, z: 0 },
                            rotation: { x: 0, y: 0, z: 0, w: 1 },
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          };
        },
      },
    });

    const speech = createDialogueReceiptFixture({
      line: "l1",
      text: "hello",
      samples: Float32Array.from(
        { length: 24_000 },
        (_: unknown, index: number): number =>
          0.25 * AutoMovieGeometryMath.sin((2 * Math.PI * 1000 * index) / 48_000),
      ),
      sampleRate: 48_000,
    });
    const cueAudio = createDialogueReceiptFixture({
      line: "cue",
      text: "x",
      samples: new Float32Array(24_000).fill(0.1),
      sampleRate: 48_000,
    });
    const sources: Map<string, Uint8Array> = new Map([
      ["l1.pcm", speech.pcm],
      ["l1.json", speech.receiptBytes],
      ["cue.wav", cueAudio.pcm],
    ]);
    const read = async (path: string): Promise<Uint8Array> => {
      const found: Uint8Array | undefined = sources.get(path);
      if (found === undefined) throw new Error(`missing ${path}`);
      return found;
    };

    const hallRoom: IAutoMovieSoundRoom = {
      id: "hall",
      size: { volumeCubicMeters: 120, surfaceSquareMeters: 140 },
      reverberationTimeSeconds: 0.4,
      faces: [
        {
          id: "floor",
          outline: [
            { x: -10, y: -2, z: -10 },
            { x: -10, y: -2, z: 10 },
            { x: 10, y: -2, z: 10 },
            { x: 10, y: -2, z: -10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "ceil",
          outline: [
            { x: -10, y: 4, z: -10 },
            { x: 10, y: 4, z: -10 },
            { x: 10, y: 4, z: 10 },
            { x: -10, y: 4, z: 10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "west",
          outline: [
            { x: -10, y: -2, z: -10 },
            { x: -10, y: 4, z: -10 },
            { x: -10, y: 4, z: 10 },
            { x: -10, y: -2, z: 10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "east",
          outline: [
            { x: 10, y: -2, z: 10 },
            { x: 10, y: 4, z: 10 },
            { x: 10, y: 4, z: -10 },
            { x: 10, y: -2, z: -10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "north",
          outline: [
            { x: 10, y: -2, z: -10 },
            { x: 10, y: 4, z: -10 },
            { x: -10, y: 4, z: -10 },
            { x: -10, y: -2, z: -10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "south",
          outline: [
            { x: -10, y: -2, z: 10 },
            { x: -10, y: 4, z: 10 },
            { x: 10, y: 4, z: 10 },
            { x: 10, y: -2, z: 10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
      ],
    };

    const sound: IAutoMovieFilmSound = {
      lines: [
        {
          id: "l1",
          text: "hello",
          language: "en",
          startFrame: 0,
          pcm: "l1.pcm",
          receipt: "l1.json",
          source: { type: "body", path: ["cart"] },
        },
      ],
      cues: [
        {
          id: "kiosk-cue",
          asset: "cue.wav",
          sourceDurationFrames: 12,
          sourceOffsetFrame: 0,
          startFrame: 0,
          durationFrames: 12,
          gain: 1,
          fadeInFrames: 0,
          fadeOutFrames: 0,
          bus: "effects",
          source: { type: "site", path: ["kiosk", "speaker"] },
        },
        {
          id: "missing-cue",
          asset: "cue.wav",
          sourceDurationFrames: 6,
          sourceOffsetFrame: 0,
          startFrame: 0,
          durationFrames: 6,
          gain: 1,
          fadeInFrames: 0,
          fadeOutFrames: 0,
          bus: "effects",
          source: { type: "body", path: ["nonexistent"] },
        },
      ],
      speakers: [],
      rooms: [hallRoom],
    };

    const drawScene: IAutoMovieRenderDrawScene = {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      durationSeconds: 1,
      fps: 24,
      width: 2,
      height: 2,
      sound,
      production: trackedProd,
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
    };

    // 1. Browser capture describeDrawScene -> JSON CDP round-trip -> Node renderDrawnVideo (without production prop)
    //    matches direct in-process renderDrawnVideo({ production }) bit-for-bit on soundtrack WAV, digest, and warnings!
    function describeSound(): IAutoMovieCaptureSubject {
      const before = ratioReads;
      const subject = describeDrawScene("staged-video", drawScene);
      assert.ok(ratioReads > before);
      const trajectories = subject.soundSourcePreparation;
      const cart = trajectories?.lines?.["l1"]?.place;
      const kiosk = trajectories?.cues?.["kiosk-cue"]?.place;
      assert.ok(cart && kiosk);
      // JSON converts nonfinite coordinates to null. Check every original key first.
      for (const place of [cart, kiosk])
        for (const { position } of place.keys)
          for (const coordinate of [position.x, position.y, position.z])
            assert.ok(Math.abs(coordinate) < Infinity);
      assert.equal(cart.keys[0]!.position.x, cartOffsetX);
      assert.equal(kiosk.keys[0]!.position.x, siteOffsetX + 1);
      const cut = kiosk.keys.find(({ frame }) => frame === 6);
      assert.ok(cut?.cut);
      // At 6/24 seconds the listener turns 180 degrees and the kiosk has moved half a metre.
      assert.equal(cut.position.x, -(siteOffsetX + 1.5));
      return subject;
    }
    const describedSubject: IAutoMovieCaptureSubject = describeSound();
    const serializedSubject: IAutoMovieCaptureSubject = JSON.parse(
      JSON.stringify(describedSubject),
    ) as IAutoMovieCaptureSubject;
    assert.ok(serializedSubject.soundSourcePreparation !== undefined);

    const subjectWithoutPrep: IAutoMovieCaptureSubject = { ...serializedSubject };
    delete subjectWithoutPrep.soundSourcePreparation;

    const viaSerialized: IHost = host(serializedSubject, { read });
    const viaLiveReader: IHost = host(subjectWithoutPrep, { read, production: trackedProd });
    const serializedOutcome = await renderDrawnVideo(viaSerialized.props);
    const liveOutcome = await renderDrawnVideo(viaLiveReader.props);
    const serializedVideo: IAutoMovieDrawnVideoResult = requireVideoValue(serializedOutcome);
    const liveVideo: IAutoMovieDrawnVideoResult = requireVideoValue(liveOutcome);

    assert.ok(serializedVideo.sound !== undefined && liveVideo.sound !== undefined);
    assert.ok(viaSerialized.files.has("frames/soundtrack.wav"));
    assert.equal(serializedVideo.sound.sha256, liveVideo.sound.sha256);
    assert.deepEqual(
      viaSerialized.files.get("frames/soundtrack.wav"),
      viaLiveReader.files.get("frames/soundtrack.wav"),
    );
    assert.deepEqual(
      (serializedOutcome.warnings ?? []).map((w) => w.reason),
      (liveOutcome.warnings ?? []).map((w) => w.reason),
    );
    assert.ok(
      (serializedOutcome.warnings ?? []).some((w) => w.reason.includes("nonexistent")),
      "missing source warning must surface from serialized video delivery",
    );

    // 2. Trajectory edit & restore with identical sound list and recordings:
    //    re-describing after moving cart/site changes soundtrack.wav; restoring restores exact bytes!
    cartOffsetX = -4;
    siteOffsetX = -3;
    const editedSubject: IAutoMovieCaptureSubject = JSON.parse(
      JSON.stringify(describeSound()),
    ) as IAutoMovieCaptureSubject;
    const viaEdited: IHost = host(editedSubject, { read });
    const editedVideo: IAutoMovieDrawnVideoResult = requireVideoValue(
      await renderDrawnVideo(viaEdited.props),
    );
    assert.notEqual(editedVideo.sound?.sha256, liveVideo.sound?.sha256);
    assert.notDeepEqual(
      viaEdited.files.get("frames/soundtrack.wav"),
      viaLiveReader.files.get("frames/soundtrack.wav"),
    );

    cartOffsetX = 4;
    siteOffsetX = 3;
    const restoredSubject: IAutoMovieCaptureSubject = JSON.parse(
      JSON.stringify(describeSound()),
    ) as IAutoMovieCaptureSubject;
    const viaRestored: IHost = host(restoredSubject, { read });
    const restoredVideo: IAutoMovieDrawnVideoResult = requireVideoValue(
      await renderDrawnVideo(viaRestored.props),
    );
    assert.equal(restoredVideo.sound?.sha256, liveVideo.sound?.sha256);
    assert.deepEqual(
      viaRestored.files.get("frames/soundtrack.wav"),
      viaLiveReader.files.get("frames/soundtrack.wav"),
    );

    // 3. Silent and transparent deliveries skip audio mixing and source sampling completely.
    const camBefore: number = cameraReads;
    const stagedBefore: number = stagedReads;
    const layerBefore: number = layerReads;
    const silentHost: IHost = host(subjectWithoutPrep, {
      silent: true,
      production: trackedProd,
    });
    const transparentHost: IHost = host(subjectWithoutPrep, {
      background: "transparent",
      production: trackedProd,
    });
    const silentResult: IAutoMovieDrawnVideoResult = requireVideoValue(
      await renderDrawnVideo(silentHost.props),
    );
    const transparentResult: IAutoMovieDrawnVideoResult = requireVideoValue(
      await renderDrawnVideo(transparentHost.props),
    );
    assert.equal(silentResult.sound, undefined);
    assert.equal(transparentResult.sound, undefined);
    assert.equal(silentHost.files.has("frames/soundtrack.wav"), false);
    assert.equal(transparentHost.files.has("frames/soundtrack.wav"), false);
    assert.equal(cameraReads, camBefore);
    assert.equal(stagedReads, stagedBefore);
    assert.equal(layerReads, layerBefore);
  });
});

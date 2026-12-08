import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCaptureSubject,
  IAutoMovieDrawnPass,
  IAutoMovieDrawnVideoResult,
} from "@automovie/interface";

import type { IAutoMovieRenderDrawnVideoProps } from "../../draw/IAutoMovieRenderDrawnVideoProps";
import { renderDrawnVideo } from "./renderDrawnVideo";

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
          return [
            {
              pass: "beauty",
              picture: {
                width: 2,
                height: 2,
                pixels: new Uint8ClampedArray([
                  255, 0, 0, 128, 0, 0, 255, 255,
                  0, 255, 0, 255, 255, 255, 0, 128,
                ]),
              },
            },
          ];
        },
        speak: async (): Promise<void> => {
          events.push("speak");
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

  test("draws, writes and reports every native frame in order, then encodes once", async (): Promise<void> => {
    const { events, files, props }: IHost = host(SUBJECT, {});
    const result: IAutoMovieDrawnVideoResult = await renderDrawnVideo(props);
    assert.deepEqual(events, [
      "frame 0 beauty delivery undefined beauty",
      "write frames/frame_00000.png",
      "written 0",
      "frame 0.25 beauty delivery undefined beauty",
      "write frames/frame_00001.png",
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
        [0, 0, "frames/frame_00000.png"],
        [1, 0.25, "frames/frame_00001.png"],
      ],
    );
    // One picture drawn twice hashes the same.
    assert.equal(result.frames[0]?.hash, result.frames[1]?.hash);
    assert.deepEqual(result.frameRate, [4, 1]);
    assert.equal(result.args.at(-1), "out.mp4");
    assert.equal(result.args[result.args.indexOf("-i") + 1], "frames/frame_%05d.png");
    assert.equal("diagnostics" in result, false);
    assert.equal("sound" in result, false);
    assert.equal("cut" in result, false);
    assert.equal("controls" in result, false);
    // The opaque film drops alpha: an 8-bit RGB PNG, colour type 2.
    const png: Uint8Array | undefined = files.get("frames/frame_00000.png");
    assert.ok(png !== undefined, "the first frame is written");
    assert.deepEqual([...png.subarray(0, 8)], PNG_SIGNATURE);
    assert.equal(png[COLOUR_TYPE_OFFSET], 2);
  });

  test("wraps a transparent layer's straight-alpha frames as they are", async (): Promise<void> => {
    const { events, files, props }: IHost = host(SUBJECT, {
      background: "transparent",
      outputPath: "out.mov",
    });
    const result: IAutoMovieDrawnVideoResult = await renderDrawnVideo(props);
    assert.deepEqual(events, [
      "frame 0 beauty delivery transparent beauty",
      "write frames/frame_00000.png",
      "written 0",
      "frame 0.25 beauty delivery transparent beauty",
      "write frames/frame_00001.png",
      "written 1",
      "encode out.mov 2",
    ]);
    assert.deepEqual(result.args, [
      "-y", "-v", "error",
      "-framerate", "4/1",
      "-i", "frames/frame_%05d.png",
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
    assert.equal(files.get("frames/frame_00001.png")?.[COLOUR_TYPE_OFFSET], 6);
  });

  test("refuses a sound list beside a soundtrack before any effect", async (): Promise<void> => {
    const { events, props }: IHost = host(
      { ...SUBJECT, sound: { lines: [], cues: [], speakers: [] } },
      { audio: "song.wav" },
    );
    await assert.rejects(renderDrawnVideo(props), {
      message:
        'Subject "clip" declares both a sound list and the soundtrack "song.wav"; a film\'s sound comes from one of them.',
    });
    assert.deepEqual(events, []);
  });

  test("refuses control passes over a transparent background before any effect", async (): Promise<void> => {
    const { events, props }: IHost = host(SUBJECT, {
      background: "transparent",
      controls: { passes: ["depth"], frameDir: "controls" },
    });
    await assert.rejects(renderDrawnVideo(props), {
      message:
        'Subject "clip" cannot draw control passes over a transparent background; guide passes keep their own black background',
    });
    assert.deepEqual(events, []);
  });

  test("stops at a refused frame without a later write or an encode", async (): Promise<void> => {
    const { events, props }: IHost = host(SUBJECT, {}, 0.25);
    await assert.rejects(renderDrawnVideo(props), { message: "frame refused" });
    assert.deepEqual(events, [
      "frame 0 beauty delivery undefined beauty",
      "write frames/frame_00000.png",
      "written 0",
      "frame 0.25 beauty delivery undefined beauty",
    ]);
  });

  test("renders contiguous chunks across workers with bit-exact sequential parity", async (): Promise<void> => {
    const sevenFrames: IAutoMovieCaptureSubject = {
      ...SUBJECT,
      durationSeconds: 1.75,
    };
    const drawFrame = async (
      seconds: number,
      passes: readonly IAutoMovieDrawnPass["pass"][],
      delayMs: number,
    ): Promise<IAutoMovieDrawnPass[]> => {
      if (delayMs > 0)
        await new Promise((resolve: () => void): void => {
          setTimeout(resolve, delayMs);
        });
      const v: number = Math.round(seconds * 100) & 0xff;
      return passes.map((pass: IAutoMovieDrawnPass["pass"]): IAutoMovieDrawnPass => ({
        pass,
        picture: {
          width: 2,
          height: 2,
          pixels: new Uint8ClampedArray([
            v, 10, 20, 255, 30, v, 40, 255,
            50, 60, v, 255, v, v, v, 255,
          ]),
        },
        ...(pass === "beauty"
          ? {
              diagnostics: {
                time: { filmTime: seconds },
                findings: [],
                coverage: [],
              },
            }
          : {}),
      }));
    };

    const sequentialFiles: Map<string, Uint8Array> = new Map();
    const sequentialWritten: number[] = [];
    const sequential: IAutoMovieDrawnVideoResult = await renderDrawnVideo({
      ...host(sevenFrames, {
        controls: { passes: ["depth"], frameDir: "controls" },
        write: async (file: string, data: Uint8Array): Promise<void> => {
          sequentialFiles.set(file, data);
        },
        frameWritten: (
          frame: IAutoMovieDrawnVideoResult["frames"][number],
        ): void => {
          sequentialWritten.push(frame.index);
        },
      }).props,
      session: {
        subject: sevenFrames,
        frame: (seconds, passes) => drawFrame(seconds, passes, 0),
        speak: async (): Promise<void> => undefined,
      },
    });

    const parallelFiles: Map<string, Uint8Array> = new Map();
    const parallelWritten: number[] = [];
    const chunks: number[][] = [[], [], []];
    const makeWorker = (
      workerId: number,
      delayMs: number,
    ): Pick<IAutoMovieRenderDrawnVideoProps["session"], "frame" | "speak"> => ({
      frame: async (seconds, passes): Promise<IAutoMovieDrawnPass[]> => {
        chunks[workerId]!.push(Math.round(seconds * 4));
        return drawFrame(seconds, passes, delayMs);
      },
      speak: async (): Promise<void> => undefined,
    });
    const primary: Pick<
      IAutoMovieRenderDrawnVideoProps["session"],
      "frame" | "speak"
    > = makeWorker(0, 15);
    const parallel: IAutoMovieDrawnVideoResult = await renderDrawnVideo({
      ...host(sevenFrames, {
        controls: { passes: ["depth"], frameDir: "controls" },
        write: async (file: string, data: Uint8Array): Promise<void> => {
          parallelFiles.set(file, data);
        },
        frameWritten: (
          frame: IAutoMovieDrawnVideoResult["frames"][number],
        ): void => {
          parallelWritten.push(frame.index);
        },
      }).props,
      session: {
        subject: sevenFrames,
        ...primary,
      },
      workers: [makeWorker(1, 5), makeWorker(2, 0)],
    });

    assert.deepEqual(chunks, [
      [0, 1, 2],
      [3, 4],
      [5, 6],
    ]);
    assert.deepEqual(parallelWritten, sequentialWritten);
    assert.deepEqual(parallel.frames, sequential.frames);
    assert.deepEqual(parallel.diagnostics, sequential.diagnostics);
    assert.deepEqual(parallel.controls, sequential.controls);
    assert.equal(parallelFiles.size, sequentialFiles.size);
    for (const [file, bytes] of sequentialFiles)
      assert.deepEqual(parallelFiles.get(file), bytes);
  });
});

import assert from "node:assert/strict";
import type {
  IAutoMovieDrawCall,
  IAutoMovieDrawnPicture,
  IAutoMovieDrawnVideoResult,
  IAutoMovieRenderedFrameReceipt,
} from "@automovie/interface";
import { test } from "vitest";

import type { IAutoMovieRenderDrawnVideoProps } from "../../draw/IAutoMovieRenderDrawnVideoProps";
import type { IAutoMovieRenderPreviewProps } from "../../draw/IAutoMovieRenderPreviewProps";
import { AutoMovieRenderInspectionRequest } from "../../scene/inspection/AutoMovieRenderInspectionRequest";
import { requireVideoValue } from "../test/requireVideoValue";
import { renderPreview } from "./renderPreview";

test("feeds exactly the source interval through the selected diagnostic view and retimes its samples", async (): Promise<void> => {
  const calls: IAutoMovieDrawCall[] = [];
  const encoded: number[] = [];
  const overlay: boolean = true;
  const request: IAutoMovieRenderPreviewProps["request"] =
    AutoMovieRenderInspectionRequest.parseRequest((key: string): string | undefined =>
      key === "shade" ? "clay" : key === "grid" ? "-4,-4,4,4" : undefined,
    );
  const video = requireVideoValue(await renderPreview({
    session: {
      subject: { durationSeconds: 12 },
      draw: async (call: IAutoMovieDrawCall): Promise<Pick<IAutoMovieDrawnPicture, "picture">> => {
        const value: number = calls.push(call);
        const pixels: Uint8ClampedArray = new Uint8ClampedArray(16).fill(value);
        return { picture: { width: 2, height: 2, pixels } };
      },
    },
    spec: { target: "film", toneMapping: "none", codec: "h264", pixelFormat: "yuv420p", crf: 18 },
    from: 2, to: 4, fps: 10, width: 2, height: 2, slowMotion: 0.2,
    view: "side@focus=actor", request, overlay, outputPath: "preview.mp4",
    streamEncode: {
      begin: async (args: readonly string[], format: IAutoMovieRenderDrawnVideoProps.IStreamFormat): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => {
        assert.deepEqual(format.frameRate, { numerator: 2, denominator: 1 });
        assert.equal(format.frameCount, 20);
        assert.ok(args.includes("-an"));
        assert.equal(args[args.indexOf("-t") + 1], "10");
        assert.equal(args.at(-1), "preview.mp4");
        return {
          writeFrame: async ({ rgba }): Promise<void> => { encoded.push(rgba[0]!); },
          end: async (): Promise<void> => { assert.equal(encoded.length, 20); },
          abort: async (): Promise<never> => { throw new Error("Unexpected abort"); },
        };
      },
    },
  }));
  assert.equal(calls[0]?.seconds, 2);
  assert.equal(calls[19]?.seconds, 3.9);
  assert.equal(calls[0]?.frame.length, 20);
  assert.deepEqual(calls.at(-1)?.frame, []);
  assert.deepEqual(calls.map((call) => call.request), Array.from({ length: 20 }, () => request));
  assert.ok(calls.every((call) => call.view === "side@focus=actor" && call.drawInspectionDiagnostics));
  assert.equal(new Set(video.frames.map((frame) => frame.hash)).size, 20);
  assert.deepEqual(encoded, Array.from({ length: 20 }, (_, index) => index + 1));
});

test("returns the encoder's original failure and releases an interrupted stream", async (): Promise<void> => {
  const cause: Error = new Error("Encoder rejected the first frame");
  const request: IAutoMovieRenderPreviewProps["request"] =
    AutoMovieRenderInspectionRequest.parseRequest((): undefined => undefined);
  let drawn: number = 0;
  let aborted: number = 0;
  const result: Awaited<ReturnType<typeof renderPreview>> = await renderPreview({
    session: {
      subject: { durationSeconds: 3 },
      draw: async (): Promise<Pick<IAutoMovieDrawnPicture, "picture">> => {
        ++drawn;
        return { picture: { width: 2, height: 2, pixels: new Uint8ClampedArray(16) } };
      },
    },
    spec: { target: "film", toneMapping: "none", codec: "h264", pixelFormat: "yuv420p", crf: 18 },
    from: 1, to: 2, fps: 2, width: 2, height: 2, slowMotion: 1,
    view: "side@focus=actor", request, overlay: false, outputPath: "preview.mp4",
    streamEncode: {
      begin: async (): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => ({
        writeFrame: async (): Promise<never> => { throw cause; },
        end: async (): Promise<never> => assert.fail("An interrupted stream cannot finish"),
        abort: async (): Promise<void> => { ++aborted; },
      }),
    },
  });
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0]?.kind, "encode");
  assert.equal(result.errors[0]?.value, cause);
  assert.equal(result.errors[0]?.location?.filmTime, 1);
  assert.equal(drawn, 1);
  assert.equal(aborted, 1);
});

/** Encode the source frame number in each sample so retiming cannot hide a repeated draw. */
function followPreview(
  calls: IAutoMovieDrawCall[],
  encoded: number[],
): IAutoMovieRenderPreviewProps {
  return {
    session: {
      subject: { durationSeconds: 5 },
      async draw(
        call: IAutoMovieDrawCall,
      ): Promise<Pick<IAutoMovieDrawnPicture, "picture">> {
        calls.push(call);
        const pixels: Uint8ClampedArray = new Uint8ClampedArray(16);
        pixels[0] = Math.round(call.seconds * 15);
        return { picture: { width: 2, height: 2, pixels } };
      },
    },
    spec: {
      target: "film",
      toneMapping: "none",
      codec: "h264",
      pixelFormat: "yuv420p",
      crf: 18,
    },
    from: 2,
    to: 5,
    fps: 15,
    width: 2,
    height: 2,
    slowMotion: 1,
    view: "side@focus=actor@follow",
    request: AutoMovieRenderInspectionRequest.parseRequest(
      (key: string): string | undefined =>
        key === "grid" ? "-4,-4,4,4" : undefined,
    ),
    overlay: false,
    outputPath: "draft.mp4",
    streamEncode: {
      async begin(): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> {
        return {
          async writeFrame(
            frame: IAutoMovieRenderDrawnVideoProps.IStreamFrame,
          ): Promise<void> {
            encoded.push(frame.rgba[0]!);
          },
          end: async (): Promise<void> => undefined,
          abort: async (): Promise<void> => undefined,
        };
      },
    },
  };
}

test("follows each source sample and preserves the first two seconds of hashes at one-fifth speed", async (): Promise<void> => {
  const calls: IAutoMovieDrawCall[] = [];
  const encoded: number[] = [];
  const normal: IAutoMovieDrawnVideoResult = requireVideoValue(
    await renderPreview(followPreview(calls, encoded)),
  );
  const slow: IAutoMovieDrawnVideoResult = requireVideoValue(
    await renderPreview({ ...followPreview(calls, encoded), to: 4, slowMotion: 0.2 }),
  );
  const source: number[] = Array.from(
    { length: 45 },
    (_: unknown, index: number): number => index + 30,
  );
  assert.deepEqual(encoded, [...source, ...source.slice(0, 30)]);
  assert.equal(calls.length, 75);
  for (const [index, call] of calls.entries()) {
    const sample: number = index % 45;
    const video: IAutoMovieDrawnVideoResult = index < 45 ? normal : slow;
    assert.equal(call.seconds, 2 + sample / 15);
    assert.equal(video.frames[sample]?.seconds, call.seconds);
    assert.equal(video.frames[sample]?.index, sample);
    assert.equal(call.view, "side@focus=actor@follow");
    assert.equal(call.frame.length, 1);
    assert.equal(call.frame[0], call.seconds);
    assert.equal(call.framing, undefined);
    assert.equal(call.omitInspectionDiagnostics, true);
    assert.ok(call.request.grid);
  }
  assert.equal(normal.frames.length, 45);
  function digest(frame: IAutoMovieRenderedFrameReceipt): string {
    return frame.hash;
  }
  const hashes: string[] = normal.frames.map(digest);
  assert.equal(new Set(hashes).size, 45);
  assert.deepEqual(slow.frames.map(digest), hashes.slice(0, 30));
  assert.deepEqual(slow.frameRate, { numerator: 3, denominator: 1 });
  assert.equal(slow.args[slow.args.indexOf("-t") + 1], "10");
});

test("rejects invalid draft clocks, rasters and views before opening a stream or drawing", async (): Promise<void> => {
  const calls: IAutoMovieDrawCall[] = [];
  const preview: IAutoMovieRenderPreviewProps = followPreview(calls, []);
  let opened: number = 0;
  preview.streamEncode.begin = async (): Promise<never> => {
    ++opened;
    throw new Error("Unexpected stream");
  };
  const cases: readonly [Partial<IAutoMovieRenderPreviewProps>, string][] = [
    [{ from: -1 }, "preview-range"],
    [{ to: 2 }, "preview-range"],
    [{ to: 6 }, "preview-range"],
    [{ fps: 0 }, "frame-rate"],
    [{ slowMotion: 0 }, "frame-rate"],
    [{ slowMotion: 1.1 }, "frame-rate"],
    [{ width: 3 }, "raster"],
    [{ view: "film@follow" }, "view-request"],
  ];
  for (const [changes, kind] of cases) {
    const result: Awaited<ReturnType<typeof renderPreview>> =
      await renderPreview({ ...preview, ...changes });
    assert.equal(result.success, false);
    assert.equal(result.errors[0]?.kind, kind);
  }
  assert.equal(opened, 0);
  assert.equal(calls.length, 0);
});

test("keeps the failing source time and both causes when drawing and aborting a slow draft fail", async (): Promise<void> => {
  const draw: Error = new Error("Draw failed");
  const abort: Error = new Error("Abort failed");
  const preview: IAutoMovieRenderPreviewProps = followPreview([], []);
  preview.slowMotion = 0.2;
  preview.session.draw = async (): Promise<never> => { throw draw; };
  preview.streamEncode.begin = async (): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => ({
    writeFrame: async (): Promise<never> => assert.fail("Unexpected write"),
    end: async (): Promise<never> => assert.fail("Unexpected finish"),
    abort: async (): Promise<never> => { throw abort; },
  });
  const result: Awaited<ReturnType<typeof renderPreview>> = await renderPreview(preview);
  assert.equal(result.success, false);
  assert.equal(result.errors.length, 2);
  assert.equal(result.errors[0]?.kind, "draw");
  assert.equal(result.errors[0]?.value, draw);
  assert.equal(result.errors[0]?.location?.filmTime, 2);
  assert.equal(result.errors[1]?.kind, "cleanup");
  assert.equal(result.errors[1]?.value, abort);
});

test("preserves structured diagnostics when overlay is enabled and omits checks when overlay is off", async (): Promise<void> => {
  const drawCalls: Array<{ readonly drawDiag?: boolean; readonly omitDiag?: boolean }> = [];
  const basePreview = followPreview([], []);
  const withDiagnostics = (overlay: boolean): IAutoMovieRenderPreviewProps => ({
    ...basePreview,
    overlay,
    session: {
      ...basePreview.session,
      draw: async (call) => {
        drawCalls.push({
          drawDiag: call.drawInspectionDiagnostics,
          omitDiag: call.omitInspectionDiagnostics,
        });
        return {
          picture: { width: call.width, height: call.height, pixels: new Uint8ClampedArray(call.width * call.height * 4) },
          result: call.omitInspectionDiagnostics
            ? {}
            : {
                diagnostics: {
                  scope: "preview",
                  time: { filmTime: call.seconds },
                  findings: [
                    {
                      check: "collision",
                      key: "pair",
                      code: "scene-penetration",
                      paths: ["a", "b"],
                      category: "error" as const,
                      confidence: "confirmed" as const,
                      message: "Overlap in preview.",
                      witness: { time: { filmTime: call.seconds } },
                    },
                  ],
                  coverage: [],
                },
              },
        };
      },
    },
    streamEncode: {
      begin: async () => ({
        writeFrame: async () => undefined,
        end: async () => undefined,
        abort: async () => undefined,
      }),
    },
  });

  const onResult = await renderPreview(withDiagnostics(true));
  assert.ok(onResult.success);
  assert.ok(onResult.value.diagnostics !== undefined);
  assert.equal(onResult.value.diagnostics.episodes.length, drawCalls.length);
  assert.equal(onResult.value.diagnostics.episodes[0]!.first.finding.code, "scene-penetration");
  assert.equal(onResult.value.diagnostics.hasBlockingFinding, true);
  assert.equal(onResult.value.diagnostics.unresolvedRequiredCoverage, false);
  assert.ok(drawCalls.every(({ drawDiag, omitDiag }) => drawDiag === true && omitDiag === undefined));

  drawCalls.length = 0;
  const offResult = await renderPreview(withDiagnostics(false));
  assert.ok(offResult.success);
  assert.equal(offResult.value.diagnostics, undefined);
  assert.ok(drawCalls.every(({ drawDiag, omitDiag }) => drawDiag === undefined && omitDiag === true));
});

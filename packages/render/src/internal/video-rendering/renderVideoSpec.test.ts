import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRenderSpec, IAutoMovieSequenceRenderAdapters, IAutoMovieSequenceRenderFrame,
  IAutoMovieSequenceRenderPlan, IAutoMovieSequenceRenderResult,
} from "@automovie/interface";

import { renderVideoSpec } from "./renderVideoSpec";
import { requireVideoValue } from "../test/requireVideoValue";

describe("renderVideoSpec", (): void => {
  /** A 4 fps clip: its sample times are exact binary fractions. */
  const SPEC: IAutoMovieRenderSpec = {
    target: "clip",
    frameFormat: { fps: 4, width: 16, height: 16 },
    toneMapping: "none",
    codec: "h264",
    pixelFormat: "yuv420p",
    crf: 20,
  };

  /** Host adapters that log every effect and may refuse one frame. */
  function host(events: string[], refuse?: number): IAutoMovieSequenceRenderAdapters {
    return {
      captureFrame: async (
        { index, timeSeconds, path }: IAutoMovieSequenceRenderFrame,
        plan: IAutoMovieSequenceRenderPlan,
      ): Promise<string> => {
        assert.equal(path, `${plan.frameDir}/frame_0000${index}.png`);
        events.push(`capture ${plan.frameDir} ${index} ${timeSeconds}`);
        if (index === refuse) throw new Error("capture refused");
        await Promise.resolve();
        events.push(`done ${index}`);
        return `written-${index}.png`;
      },
      encode: async (args: string[], output: string): Promise<string> => {
        events.push(`encode ${args[args.indexOf("-i") + 1]} ${args.at(-1)} ${output}`);
        return "encoded.mp4";
      },
    };
  }

  test("captures each frame at its exact second, one after another, then encodes once", async (): Promise<void> => {
    const events: string[] = [];
    const result: IAutoMovieSequenceRenderResult = requireVideoValue(await renderVideoSpec(SPEC, 0.5, "capture", "result.mp4", host(events)));
    assert.deepEqual(events, [
      "capture capture 0 0",
      "done 0",
      "capture capture 1 0.25",
      "done 1",
      "encode capture/frame_%05d.png result.mp4 result.mp4",
    ]);
    assert.deepEqual(
      [result.output, result.frameCount, result.times, result.frameDir, result.inputPattern],
      ["encoded.mp4", 2, [0, 0.25], "capture", "capture/frame_%05d.png"],
    );
    assert.deepEqual(result.frames, [
      { index: 0, timeSeconds: 0, path: "written-0.png", shot: "clip", shotTimeSeconds: 0, blend: null },
      { index: 1, timeSeconds: 0.25, path: "written-1.png", shot: "clip", shotTimeSeconds: 0.25, blend: null },
    ]);
    assert.deepEqual(result.plan.target, { kind: "shot", id: "clip" });
    assert.deepEqual(result.plan.shots.map(({ shot, start, end }) => [shot, start, end]), [["clip", 0, 0.5]]);
  });

  test("refuses a clip without frames before any host effect", async (): Promise<void> => {
    const events: string[] = [];
    const result: Awaited<ReturnType<typeof renderVideoSpec>> = await renderVideoSpec(SPEC, 0, "capture", "result.mp4", host(events));
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]?.kind, "clock");
    assert.equal(result.errors[0]?.reason, "renderVideo requires at least one frame; fps 4 and duration 0 produced zero frames");
    assert.deepEqual(events, []);
  });

  test("gives a shortened last interval its own frame before the end", async (): Promise<void> => {
    const result: IAutoMovieSequenceRenderResult = requireVideoValue(await renderVideoSpec(SPEC, 0.5625, "capture", "result.mp4", host([])));
    assert.deepEqual(result.times, [0, 0.25, 0.5]);
  });

  test("stops at a refused capture without a later frame or an encode", async (): Promise<void> => {
    const events: string[] = [];
    const result: Awaited<ReturnType<typeof renderVideoSpec>> = await renderVideoSpec(SPEC, 0.75, "capture", "result.mp4", host(events, 1));
    assert.equal(result.success, false);
    assert.equal(result.errors[0]?.kind, "draw");
    assert.equal(result.errors[0]?.reason, "capture refused");
    assert.equal(result.errors[0]?.location?.filmTime, 0.25);
    assert.deepEqual(result.value?.frames.map(({ index, path }) => [index, path]), [[0, "written-0.png"]]);
    assert.deepEqual(result.value?.times, [0]);
    assert.deepEqual(events, ["capture capture 0 0", "done 0", "capture capture 1 0.25"]);
  });
});

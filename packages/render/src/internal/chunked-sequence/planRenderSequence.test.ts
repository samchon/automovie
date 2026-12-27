import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRenderSpec,
  IAutoMovieSequenceRenderPlan,
} from "@automovie/interface";

import { planRenderSequence } from "./planRenderSequence";

import { compileTestProduction } from "../test/engine/compileTestProduction";
import { createTestProduction } from "../test/engine/createTestProduction";
import { createTestSchedule } from "../test/engine/createTestSchedule";

function spec(fps: number, target: string = "Seq/One"): IAutoMovieRenderSpec {
  return {
    target,
    frameFormat: { fps, width: 64, height: 36 },
    toneMapping: "none",
    codec: "h264",
    pixelFormat: "yuv420p",
    crf: 20,
  };
}

describe("planRenderSequence", (): void => {
  test("restores only whole-frame openings on the output clock", (): void => {
    const fps: number = 24000 / 1001;
    for (const duration of [9 / fps, 9009 / 24000, 9.5 / fps]) {
      const plan: IAutoMovieSequenceRenderPlan = planRenderSequence({
        production: compileTestProduction([
          { shot: "a", duration }, { shot: "b", duration: 7 / fps },
        ], { numerator: 24000, denominator: 1001 }, "Seq/One"),
        spec: spec(fps),
      });
      assert.equal(plan.frames[8]!.shot, "a");
      assert.equal(plan.frames[10]!.shot, "b");
      if (duration === 9.5 / fps) {
        assert.equal(plan.frames[9]!.shot, "a");
        assert.equal(plan.times[9], 9009 / 24000);
      } else {
        assert.equal(plan.frames[9]!.shot, "b");
        assert.equal(plan.frames[9]!.shotTimeSeconds, 0);
        assert.equal(plan.times[9], duration);
      }
    }
  });

  test("abuts two cuts with no transition span and samples each frame's live shot", (): void => {
    const plan: IAutoMovieSequenceRenderPlan = planRenderSequence({
      production: createTestProduction([{ shot: "a", duration: 1 }, { shot: "b", duration: 1 }], 2, "Seq/One"),
      spec: spec(2),
    }, (reader) => createTestSchedule(reader, [2, 2]));
    // Two 1 s shots at 2 fps: frames at 0, 0.5, 1, 1.5 s.
    assert.deepEqual(plan.times, [0, 0.5, 1, 1.5]);
    assert.equal(plan.durationSeconds, 2);
    assert.deepEqual(plan.transitionSpans, []);
    assert.deepEqual(
      plan.frames.map((frame) => [frame.shot, frame.shotTimeSeconds, frame.blend]),
      [
        ["a", 0, null],
        ["a", 0.5, null],
        ["b", 0, null],
        ["b", 0.5, null],
      ],
    );
    assert.deepEqual(
      plan.shots.map((span) => [span.shot, span.start, span.end, span.played]),
      [
        ["a", 0, 1, 1],
        ["b", 1, 2, 1],
      ],
    );
  });

  test("plays each excerpt at its own rate and samples a dissolve between two rates", (): void => {
    // One 2 s excerpt from 0.5 s plays in 1 s at rate 2, then in 4 s at rate 0.5,
    // entering 0.5 s early under a dissolve: runtime 4.5 s, 18 frames at 4 fps.
    const plan: IAutoMovieSequenceRenderPlan = planRenderSequence({
      production: createTestProduction([
        { shot: "x", start: 0.5, duration: 1, rate: 2, dissolve: 0.5 },
        { shot: "x", start: 0.5, duration: 2, rate: 0.5 },
      ], 4, "Seq/One"),
      spec: spec(4),
    }, (reader) => createTestSchedule(reader, [2, 16], [
      { entry: 1, from: "x", to: "x", kind: "crossDissolve", start: 0.5, end: 1, duration: 0.5 },
    ]));
    assert.equal(plan.frameCount, 18);
    assert.deepEqual(
      plan.shots.map((span) => [span.played, span.trim?.duration, span.playbackRate]),
      [
        [1, 2, 2],
        [4, 2, 0.5],
      ],
    );
    assert.deepEqual(
      plan.transitionSpans.map((span) => [span.start, span.end]),
      [[0.5, 1]],
    );
    // At 0.75 s the incoming entry is 0.25 s in (0.5 + 0.25 x 0.5 = 0.625 s of
    // the shot) and the outgoing one 0.75 s in (0.5 + 0.75 x 2 = 2 s), halfway.
    const blended = plan.frames[3];
    assert.ok(blended !== undefined && blended.blend !== null);
    assert.deepEqual(
      [blended.shotTimeSeconds, blended.blend.shotTimeSeconds, blended.blend.alpha],
      [0.625, 2, 0.5],
    );
  });

  test("spans a transition from the previous entry over its own duration", (): void => {
    const plan: IAutoMovieSequenceRenderPlan = planRenderSequence({
      production: createTestProduction([
        { shot: "a", duration: 0.5, dissolve: 0.5 }, { shot: "b", duration: 1 },
      ], 4, "Seq/One"),
      spec: spec(4),
    }, (reader) => createTestSchedule(reader, [2, 4], [
      { entry: 1, from: "a", to: "b", kind: "crossDissolve", start: 0.5, end: 1, duration: 0.5 },
    ]));
    // The dissolve overlaps the outgoing tail: b enters at 0.5 s, runtime 1.5 s.
    assert.deepEqual(plan.transitionSpans, [
      { entry: 1, from: "a", to: "b", kind: "crossDissolve", start: 0.5, end: 1, duration: 0.5 },
    ]);
    assert.equal(plan.frameCount, 6);
    const blended = plan.frames[3];
    assert.ok(blended !== undefined);
    assert.equal(blended.shot, "b");
    assert.deepEqual(blended.blend, {
      shot: "a",
      shotTimeSeconds: 0.75,
      alpha: 0.5,
      kind: "crossDissolve",
    });
  });

  test("derives default paths from the sequence title and keeps caller paths", (): void => {
    const defaults: IAutoMovieSequenceRenderPlan = planRenderSequence({
      production: createTestProduction([{ shot: "a", duration: 1 }, { shot: "b", duration: 1 }], 2, "봄날의 기억"),
      spec: { ...spec(2), target: "봄날의 기억" },
    }, (reader) => createTestSchedule(reader, [2, 2]));
    assert.deepEqual(
      [defaults.frameDir, defaults.inputPattern, defaults.outputPath, defaults.firstFrame, defaults.lastFrame],
      [
        "frames/봄날의 기억",
        "frames/봄날의 기억/frame_%01d.png",
        "봄날의 기억.mp4",
        "frames/봄날의 기억/frame_0.png",
        "frames/봄날의 기억/frame_3.png",
      ],
    );
    const custom: IAutoMovieSequenceRenderPlan = planRenderSequence({
      production: createTestProduction([{ shot: "a", duration: 1 }, { shot: "b", duration: 1 }], 2, "Seq/One"),
      spec: spec(2),
      frameDir: "out/f",
      outputPath: "out/v.mp4",
    }, (reader) => createTestSchedule(reader, [2, 2]));
    assert.deepEqual(
      [custom.frameDir, custom.inputPattern, custom.outputPath, custom.frames[1]?.path],
      ["out/f", "out/f/frame_%01d.png", "out/v.mp4", "out/f/frame_1.png"],
    );
    assert.equal(custom.ffmpegArgs.at(-1), "out/v.mp4");
  });

  test("requires the retained frame rate and omits absent markers and rates", (): void => {
    const plan: IAutoMovieSequenceRenderPlan = planRenderSequence({
      production: createTestProduction([{ shot: "a", duration: 1 }, { shot: "b", duration: 1 }], 2, "Seq/One"),
      spec: spec(2),
    }, (reader) => createTestSchedule(reader, [2, 2]));
    assert.deepEqual([plan.sequenceFps, plan.renderFps], [2, 2]);
    assert.throws(() => planRenderSequence({
      production: createTestProduction([{ shot: "a", duration: 1 }], 24, "Seq/One"),
      spec: spec(2),
    }, (reader) => createTestSchedule(reader, [24])), /must match/);
    assert.equal("editorialMarkers" in plan, false);
    assert.equal(plan.shots.some((span) => "playbackRate" in span), false);
  });

  test("refuses a spec aimed at another target", (): void => {
    assert.throws(
      () => planRenderSequence({ production: createTestProduction([{ shot: "a", duration: 1 }, { shot: "b", duration: 1 }], 2, "Seq/One"), spec: spec(2, "other") },
        () => assert.fail("A different target needs no schedule.")),
      /render spec target "other" must equal sequence "Seq\/One"/,
    );
  });
});

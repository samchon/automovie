import type { IAutoMovieCompilerStaging, IAutoMovieSkinTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { foldStagedTube } from "../test/render/foldStagedTube";
import { prepareSkinSamples } from "./prepareSkinSamples";

const { motion } = foldStagedTube();
const track: IAutoMovieSkinTrack = {
  part: "tube",
  reach: new Int32Array(),
  keys: [0, 0.5, 0.5, 1].map((second, index) => ({
    second,
    ...(index === 0 && { heldUntil: 0.5 }),
    surface: {
      corrected: new Int16Array(), unit: 0, shading: new Int16Array(),
      vertices: new Int32Array(), shifts: new Float64Array(),
      shaded: new Int32Array(), turns: new Float32Array(),
    },
  })),
};

test("uses solved limits and holds but asks for both unproved sides and the outside of a cut", (): void => {
  const asked: unknown[] = [];
  const reported: unknown[] = [];
  const taken: unknown[] = [];
  const refused = prepareSkinSamples({
    take: (_, interval, side): void => { taken.push([interval.start, interval.end, side]); },
  }, { ...motion, interval: { start: 0, end: 1 } }, {
    request: { staging: "test", model: "tube", demand: { tolerance: { angle: 0.1 } } },
    tracks: [track],
    samples: [
      { second: 0.123 }, { second: 0.5, side: "left" }, { second: 0.5 }, { second: 1, side: "left" },
      { second: 1 }, { second: 0.713 }, { second: 0.713, side: "left" }, { second: 0.713, side: "right" },
    ],
    staging: {
      skins: ({ demand }) => {
        assert.deepEqual(demand?.tolerance, { angle: 0.1 });
        asked.push(demand?.point);
        return { success: true, value: [] };
      },
    },
    report: ({ demand }): void => { reported.push(demand?.point); },
  });
  assert.deepEqual(asked, [
    { second: 1, side: "right" }, { second: 0.713, side: "right" }, { second: 0.713, side: "left" },
  ]);
  assert.deepEqual(reported, asked);
  assert.deepEqual(refused, {});
  assert.deepEqual(taken, [
    [0, 1, "right"], [1, 1, "right"], [0.713, 0.713, "right"], [0.713, 0.713, "left"],
  ]);
});

test("one unproved part needs a point and the ordered findings survive a refusal and a partial answer", (): void => {
  const tracks = [track, { ...track, part: "layer", keys: [track.keys[3]!] }];
  const issue = {
    domain: "compiler", kind: "unsupported", severity: "error", producer: "skins",
    segments: ["body"], sources: [], iterations: [], path: "body", value: "body",
    expected: "A solved motion", reason: "A trajectory is unread.", fix: "Request the whole trajectory.",
  } as const;
  type Answer = ReturnType<IAutoMovieCompilerStaging["skins"]>;
  const answers: Answer[] = [null, [track]].map((value): Answer => ({
    success: false, value, errors: [issue], warnings: [{ ...issue, kind: "undecided", severity: "warning" }],
  }));
  const reported: Answer[] = [];
  const taken: (readonly IAutoMovieSkinTrack[])[] = [];
  const asked: unknown[] = [];
  const refused = prepareSkinSamples({ take: (value): void => { taken.push(value); } }, motion, {
    request: { staging: "test", model: "tube" },
    tracks,
    samples: [{ second: 0.125 }, { second: 2 }, { second: 2, side: "right" }, { second: 2, side: "left" }],
    staging: { skins: ({ demand }) => {
      asked.push(demand?.point);
      return answers[asked.length - 1]!;
    } },
    report: (_, answer): void => {
      assert.equal(asked.length, 2);
      reported.push(answer);
    },
  });
  assert.deepEqual(asked, [{ second: 0.125, side: "right" }, { second: 2, side: "left" }]);
  assert.deepEqual(reported, answers);
  assert.deepEqual(refused, { right: new Set([0.125]) });
  // The refusal leaves the interval available without caching its preview as an exact point.
  assert.deepEqual(taken, [tracks, [track]]);
});

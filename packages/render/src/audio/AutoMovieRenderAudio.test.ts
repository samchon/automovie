import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieRenderAudio } from "../index";

test("a silent master retains the WAVE and reports the loudness gate once without reading any assets", async (): Promise<void> => {
  let reads = 0;
  const mixed = await AutoMovieRenderAudio.mixFilmSound({
    sound: { lines: [], speakers: [], cues: [] },
    frameRate: { numerator: 30000, denominator: 1001 },
    totalFrames: 30,
    read: async (): Promise<Uint8Array> => { ++reads; return new Uint8Array(); },
  });
  assert.ok(mixed.success);
  assert.equal(reads, 0);
  assert.equal(mixed.value.wav.length, 44 + 48_048 * 4);
  assert.ok(mixed.value.wav.subarray(44).every((value) => value === 0));
  assert.equal(mixed.value.analysis.integratedLoudness, null);
  assert.deepEqual(mixed.warnings?.map(({ severity, path }) => [severity, path]), [
    ["warning", "$input.rendered.loudness.intent.integratedLufs"],
  ]);
  assert.match(mixed.warnings![0]!.reason, /gate/u);
});

test("an audible effect is mastered once without a missing loudness warning", async (): Promise<void> => {
  const pulse = Float32Array.from({ length: 48_000 }, (_, i) => i % 48 < 24 ? 0.1 : -0.1);
  const bytes = AutoMovieRenderAudio.encodeWavPcm16(pulse, pulse, 48_000);
  const reads: string[] = [];
  const mixed = await AutoMovieRenderAudio.mixFilmSound({
    sound: {
      lines: [], speakers: [],
      cues: [{
        id: "effect", asset: "pulse.wav", sourceDurationFrames: 24, sourceOffsetFrame: 0,
        startFrame: 0, durationFrames: 24, gain: 1, fadeInFrames: 0, fadeOutFrames: 0, bus: "effects",
      }],
    },
    frameRate: { numerator: 24, denominator: 1 },
    totalFrames: 24,
    read: async (path): Promise<Uint8Array> => { reads.push(path); return bytes; },
  });
  assert.ok(mixed.success);
  assert.deepEqual(reads, ["pulse.wav"]);
  assert.equal(mixed.value.wav.length, 44 + 48_000 * 4);
  assert.ok(mixed.value.wav.subarray(44).some((value) => value !== 0));
  const { analysis, loudness } = mixed.value;
  assert.ok(analysis.integratedLoudness !== null);
  assert.ok(Math.abs(analysis.integratedLoudness - loudness.intent.integratedLufs) <= loudness.intent.toleranceLu);
  assert.deepEqual(mixed.warnings ?? [], []);
});

import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";

import {
  AutoMovieViewerAudio,
  type IAutoMovieViewerAudioCue,
} from "../index";
import { AudioRecording } from "../internal/test/playback/AudioRecording";

describe("AutoMovieViewerAudio", (): void => {
  afterEach((): void => {
    vi.unstubAllGlobals();
  });

  const baseCue: IAutoMovieViewerAudioCue = {
    id: "dialogue",
    asset: "dialogue",
    digest: "v1",
    clock: "film",
    start: 1,
    offset: 0,
    duration: null,
    rate: 1,
    gain: 1,
    pan: 0,
  };

  test("createSource reports negative elapsed before first start and after pause", async (): Promise<void> => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    device.currentTime = 12;
    device.outputLatency = 0.02;
    const source = AutoMovieViewerAudio.createSource({
      context: device.context,
      decoded: { dialogue: { buffer: AudioRecording.buffer(4), digest: "v1" } },
      cues: [baseCue],
    });

    assert.ok(source.elapsed() < 0);
    await source.play(1, 1);
    device.currentTime = 13.02;
    assert.ok(Math.abs(source.elapsed() - 1) < 1e-12);
    source.pause();
    assert.ok(source.elapsed() < 0);
    source.dispose();
  });

  test("planPlayback schedules sounding and future cues, omits ended cues, and reports missing or changed assets", (): void => {
    const planned = AutoMovieViewerAudio.planPlayback({
      clock: {
        clock: "film",
        interval: [0, 30],
        second: 2,
        rate: 2,
        mode: "once",
        playing: true,
        grid: null,
      },
      cues: [
        { ...baseCue, id: "live", asset: "live", start: 0, offset: 0.5, gain: 0.6 },
        { ...baseCue, id: "later", asset: "later", start: 4, duration: 2, rate: 0.5, pan: -0.5 },
        { ...baseCue, id: "ended", asset: "ended", start: 0, duration: 1 },
      ],
      assets: [
        { asset: "live", digest: "v1", duration: 8 },
        { asset: "later", digest: "v1", duration: 6 },
        { asset: "ended", digest: "v1", duration: 4 },
      ],
    });
    assert.equal(planned.success, true);
    assert.deepEqual(
      planned.value.map((s) => ({
        asset: s.asset,
        delay: s.delay,
        offset: s.offset,
        duration: s.duration,
        playbackRate: s.playbackRate,
        pan: s.pan,
      })),
      [
        { asset: "live", delay: 0, offset: 2.5, duration: 5.5, playbackRate: 2, pan: 0 },
        { asset: "later", delay: 1, offset: 0, duration: 1, playbackRate: 1, pan: -0.5 },
      ],
    );

    const partial = AutoMovieViewerAudio.planPlayback({
      clock: {
        clock: "film",
        interval: [0, 10],
        second: 0,
        rate: 1,
        mode: "once",
        playing: true,
        grid: null,
      },
      cues: [
        { ...baseCue, id: "ok", asset: "ok" },
        { ...baseCue, id: "missing", asset: "missing" },
        { ...baseCue, id: "stale", asset: "stale", digest: "v2" },
      ],
      assets: [
        { asset: "ok", digest: "v1", duration: 3 },
        { asset: "stale", digest: "v1", duration: 3 },
      ],
    });
    assert.equal(partial.success, false);
    assert.deepEqual(partial.value?.map((s) => s.asset), ["ok"]);
    assert.equal(partial.errors.length, 2);
  });

  test("playCues schedules Web Audio starts unchanged and stops idempotently", (): void => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    device.currentTime = 4;
    const played = AutoMovieViewerAudio.playCues({
      context: device.context,
      at: 6,
      decoded: {
        dialogue: { buffer: AudioRecording.buffer(5), digest: "v1" },
      },
      cues: [{ ...baseCue, start: 2, offset: 0.5, gain: 0.4, pan: 0.25, rate: 1.5 }],
      clock: {
        clock: "film",
        interval: [0, 20],
        second: 1,
        rate: 2,
        mode: "once",
        playing: true,
        grid: null,
      },
    });
    assert.equal(played.success, true);
    assert.equal(device.sources.length, 1);
    assert.deepEqual(device.sources[0]!.start, [6.5, 0.5, 4.5]);
    assert.equal(device.sources[0]!.rate, 3);
    assert.equal(device.panners[0]!.pan, 0.25);

    played.value();
    played.value();
    assert.equal(device.sources[0]!.stopped, 1);
    assert.equal(device.sources[0]!.disconnected, 1);
    assert.equal(device.panners[0]!.disconnected, 1);
  });

  test("createSource plays public cues through the given context and stops on dispose", async (): Promise<void> => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    device.currentTime = 12;
    device.outputLatency = 0.02;
    const source = AutoMovieViewerAudio.createSource({
      context: device.context,
      decoded: { dialogue: { buffer: AudioRecording.buffer(4), digest: "v1" } },
      cues: [baseCue],
    });

    await source.play(1, 1);
    assert.equal(device.sources.length, 1);
    assert.equal(device.sources[0]!.rate, 1);
    source.dispose();
    assert.equal(device.sources[0]!.stopped, 1);
  });

  test("createSource reports planner warnings on both once and loop paths", async (): Promise<void> => {
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
        }
      },
    );
    const device: AudioRecording.Context = new AudioRecording.Context();
    const onceFindings: AutoMovieViewerAudio.IFinding[] = [];
    const warnedCue: IAutoMovieViewerAudioCue = {
      ...baseCue,
      start: 0,
      gain: -0.5,
      pan: 2,
    };
    const onceSource = AutoMovieViewerAudio.createSource({
      context: device.context,
      decoded: { dialogue: { buffer: AudioRecording.buffer(4), digest: "v1" } },
      cues: [warnedCue],
      report: (findings): void => void onceFindings.push(...findings),
    });
    await onceSource.play(0, 1);
    assert.deepEqual(
      onceFindings.map((finding) => finding.path),
      ["$input.cues[0].gain", "$input.cues[0].pan"],
    );
    onceSource.dispose();

    const loopFindings: AutoMovieViewerAudio.IFinding[] = [];
    const loopSource = AutoMovieViewerAudio.createSource({
      context: device.context,
      decoded: { dialogue: { buffer: AudioRecording.buffer(4), digest: "v1" } },
      cues: [warnedCue],
      report: (findings): void => void loopFindings.push(...findings),
    });
    await loopSource.play(0.5, 1, { start: 0, end: 2 });
    assert.deepEqual(
      loopFindings.map((finding) => finding.path),
      ["$input.cues[0].gain", "$input.cues[0].pan"],
    );
    loopSource.dispose();
  });

  test("createSource honors an explicit clock domain regardless of cue order", async (): Promise<void> => {
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
        }
      },
    );
    const device: AudioRecording.Context = new AudioRecording.Context();
    const findings: AutoMovieViewerAudio.IFinding[] = [];
    const source = AutoMovieViewerAudio.createSource({
      context: device.context,
      clock: "production",
      decoded: {
        filmCue: { buffer: AudioRecording.buffer(4), digest: "v1" },
        prodCue: { buffer: AudioRecording.buffer(4), digest: "v1" },
      },
      cues: [
        { ...baseCue, id: "filmCue", asset: "filmCue", clock: "film", start: 0 },
        {
          ...baseCue,
          id: "prodCue",
          asset: "prodCue",
          clock: "production",
          start: 0,
        },
      ],
      report: (items): void => void findings.push(...items),
    });
    await source.play(0, 1);
    assert.equal(device.sources.length, 1);
    assert.ok(findings.some((finding) => finding.path === "$input.cues[0]"));
    source.dispose();

    // Explicit clock mismatch also bypasses nativeLoop so the cue is not played natively.
    const loopDevice: AudioRecording.Context = new AudioRecording.Context();
    const loopFindings: AutoMovieViewerAudio.IFinding[] = [];
    const loopSource = AutoMovieViewerAudio.createSource({
      context: loopDevice.context,
      clock: "production",
      decoded: { dialogue: { buffer: AudioRecording.buffer(4), digest: "v1" } },
      cues: [{ ...baseCue, clock: "film", start: 0 }],
      report: (items): void => void loopFindings.push(...items),
    });
    await loopSource.play(0.5, 1, { start: 0, end: 2 });
    assert.ok(loopFindings.some((finding) => finding.path === "$input.cues[0]"));
    loopSource.dispose();
  });
});

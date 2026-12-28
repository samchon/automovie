import assert from "node:assert/strict";
import { AutoMovieRenderAudio } from "@automovie/render";
import { afterEach, describe, test, vi } from "vitest";

import { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { AudioRecording } from "../test/playback/AudioRecording";
import type { IInspectorSound } from "./IInspectorSound";
import { createInspectorSound } from "./createInspectorSound";
import { mixInspectorSound } from "./mixInspectorSound";

describe("createInspectorSound", (): void => {
  afterEach((): void => {
    vi.unstubAllGlobals();
  });

  interface IScene {
    device: AudioRecording.Context;
    playhead: AutoMovieViewerInspectorPlayhead;
    sound: IInspectorSound;
    states: IAutoMovieViewerInspectorScene.ISoundState[];
  }

  /** A ten second subject whose soundtrack decodes to ten seconds. */
  function mount(
    mix: () => Promise<
      | { wav: Uint8Array; sha256: string; notice: string | null }
      | {
          pcm: Float32Array;
          sampleRate: number;
          channels: number;
          sha256: string;
          notice: string | null;
        }
    > = () =>
      Promise.resolve({
        wav: new Uint8Array(10),
        sha256: "sha256:one",
        notice: null,
      }),
  ): IScene {
    const device: AudioRecording.Context = new AudioRecording.Context();
    const playhead: AutoMovieViewerInspectorPlayhead =
      new AutoMovieViewerInspectorPlayhead();
    playhead.setDuration(10);
    const states: IAutoMovieViewerInspectorScene.ISoundState[] = [];
    const sound: IInspectorSound = createInspectorSound({
      playhead,
      mix,
      open: (): AudioContext => device.context,
      report: (state): void => void states.push(state),
    });
    return { device, playhead, sound, states };
  }

  function settle(): Promise<void> {
    return new Promise<void>((resolve): void => {
      setImmediate((): void => resolve());
    });
  }

  test("moves the playhead by wall time until the sound is on, then by what was heard", async (): Promise<void> => {
    const { device, playhead, sound, states } = mount();
    playhead.play();
    sound.advance(1);
    assert.equal(playhead.getSnapshot().seconds, 1);
    sound.turn(true);
    sound.advance(1);
    assert.equal(playhead.getSnapshot().seconds, 2);
    await settle();
    assert.deepEqual(states.map(({ status }) => status), ["preparing", "on"]);

    // The picture waits for the sound to start at the same second.
    sound.advance(1);
    assert.equal(playhead.getSnapshot().seconds, 2);
    await settle();
    assert.deepEqual(device.sources[0]!.start?.slice(0, 2), [0, 2]);
    device.currentTime = 0.5;
    sound.advance(99);
    assert.equal(playhead.getSnapshot().seconds, 2.5);
  });

  test("starts the sound again after a seek or another speed, and stops it with the playhead", async (): Promise<void> => {
    const { device, playhead, sound } = mount();
    sound.turn(true);
    await settle();
    playhead.play();
    sound.advance(0);
    await settle();
    playhead.seek(6);
    sound.advance(0);
    await settle();
    playhead.setRate(2);
    sound.advance(0);
    await settle();
    assert.deepEqual(
      device.sources.map(({ start, rate, stopped }) => [start?.[1], rate, stopped]),
      [
        [0, 1, 1],
        [6, 1, 1],
        [6, 2, 0],
      ],
    );
    // Four subject seconds remain, two wall seconds at double speed.
    device.currentTime = 5;
    sound.advance(0);
    assert.deepEqual(
      [playhead.getSnapshot().seconds, playhead.getSnapshot().playing],
      [10, false],
    );
    assert.equal(device.sources[2]!.stopped, 1);
  });

  test("lets the device repeat a range without starting again at the wrap", async (): Promise<void> => {
    vi.stubGlobal("OfflineAudioContext", AudioRecording.Context);
    const { device, playhead, sound } = mount();
    sound.turn(true);
    await settle();
    playhead.set({ interval: [2, 4], mode: "loop" });
    playhead.play();
    sound.advance(0);
    await settle();
    device.currentTime = 3;
    sound.advance(0);
    sound.advance(0);
    assert.equal(playhead.getSnapshot().seconds, 3);
    assert.equal(device.sources.length, 1);
  });

  test("tells a failed mix, plays on without it and mixes again when asked again", async (): Promise<void> => {
    let tries: number = 0;
    const { playhead, sound, states } = mount(() => {
      ++tries;
      return Promise.reject(new Error("no such file"));
    });
    sound.turn(true);
    await settle();
    assert.deepEqual(states.at(-1), { status: "off", message: "no such file" });
    playhead.play();
    sound.advance(1);
    assert.equal(playhead.getSnapshot().seconds, 1);
    sound.turn(true);
    await settle();
    assert.equal(tries, 2);
  });

  test("drops a mix that arrives after disposal before copying or decoding it", async () => {
    const gate = AudioRecording.hold();
    let copies = 0;
    let decodes = 0;
    const { device, sound, states } = mount(async () => {
      await gate.promise;
      const wav = new Uint8Array(10);
      Object.defineProperty(wav, "slice", { value: () => {
        ++copies;
        return new Uint8Array(10);
      } });
      return { wav, sha256: "sha256:one", notice: null };
    });
    device.decodeAudioData = async () => {
      ++decodes;
      return AudioRecording.buffer(10);
    };
    sound.turn(true);
    sound.dispose();
    const before = states.slice();
    gate.release();
    await settle();
    assert.deepEqual(states, before);
    assert.deepEqual([copies, decodes, device.sources.length, device.closed], [0, 0, 0, 1]);
  });

  test("reuses a mix started before sound was switched off when it is enabled again", async () => {
    const gate = AudioRecording.hold();
    let mixes = 0;
    let decodes = 0;
    const { device, playhead, sound, states } = mount(async () => {
      ++mixes;
      await gate.promise;
      return { wav: new Uint8Array(10), sha256: "sha256:one", notice: "mixed" };
    });
    device.decodeAudioData = async () => {
      ++decodes;
      return AudioRecording.buffer(10);
    };
    sound.turn(true);
    sound.turn(false);
    gate.release();
    await settle();
    assert.deepEqual(states.at(-1), { status: "off", message: "mixed" });
    assert.equal(device.sources.length, 0);
    sound.turn(true);
    playhead.play();
    sound.advance(0);
    await settle();
    assert.deepEqual(states.at(-1), { status: "on", message: "mixed" });
    assert.deepEqual([mixes, decodes, device.sources.length, device.closed], [1, 1, 1, 0]);
    sound.dispose();
    assert.equal(device.closed, 1);
  });

  test("silences and closes the device once when it ends", async (): Promise<void> => {
    const { device, playhead, sound } = mount();
    sound.turn(true);
    await settle();
    playhead.play();
    sound.advance(0);
    await settle();
    sound.dispose();
    sound.dispose();
    assert.deepEqual([device.sources[0]!.stopped, device.closed], [1, 1]);
  });

  test("closes the device although its sound cannot be disconnected", async (): Promise<void> => {
    const { device, playhead, sound } = mount();
    sound.turn(true);
    await settle();
    playhead.play();
    sound.advance(0);
    await settle();
    const refusal: Error = new Error("no disconnection");
    Object.assign(device.sources[0]!, { disconnect: (): never => { throw refusal; } });
    assert.throws((): void => sound.dispose(), (error: unknown): boolean => error === refusal);
    assert.equal(device.closed, 1);
  });

  test("leaves no refusal of a closing device unheard", async (): Promise<void> => {
    const { device, sound } = mount();
    sound.turn(true);
    await settle();
    let heard: number = 0;
    const closing: Promise<void> = Promise.reject(new Error("already closed"));
    const listen: Promise<void>["then"] = closing.then.bind(closing);
    // The test hears it too, so that an unheard one fails here and not in the process.
    void listen(undefined, (): void => {});
    closing.then = ((done, refused) => {
      if (typeof refused === "function") ++heard;
      return listen(done, refused);
    }) as Promise<void>["then"];
    device.close = (): Promise<void> => closing;
    sound.dispose();
    assert.equal(heard, 1);
  });

  test("fills AudioBuffer directly from float PCM without decodeAudioData or 16-bit rounding", async (): Promise<void> => {
    const pcm: Float32Array = Float32Array.of(0.1234567, -0.2345678, 0.3456789, -0.4567891);
    let decodes: number = 0;
    const { device, playhead, sound, states } = mount(async () => ({
      pcm,
      sampleRate: 2,
      channels: 2,
      sha256: "sha256:pcm",
      notice: null,
    }));
    device.decodeAudioData = async (): Promise<AudioBuffer> => {
      ++decodes;
      return AudioRecording.buffer(1);
    };
    sound.turn(true);
    await settle();
    assert.equal(decodes, 0);
    assert.equal(states.at(-1)?.status, "on");
    playhead.play();
    sound.advance(0);
    await settle();
    const played: AudioBuffer | null = device.sources[0]?.buffer ?? null;
    assert.ok(played !== null);
    assert.equal(played.numberOfChannels, 2);
    assert.equal(played.duration, 1);
    assert.deepEqual(Array.from(played.getChannelData(0)), [pcm[0], pcm[2]]);
    assert.deepEqual(Array.from(played.getChannelData(1)), [pcm[1], pcm[3]]);
    sound.dispose();
  });

  test("mixInspectorSound returns direct float32 PCM without WAVE encoding and plays with zero decodeAudioData calls", async (): Promise<void> => {
    const result = await mixInspectorSound({
      instance: {
        fps: 24,
        durationSeconds: 0.25,
        sound: { lines: [], cues: [], speakers: [] },
      },
    });
    assert.equal("pcm" in result, true);
    assert.equal("wav" in result, false);
    assert.ok(result.pcm instanceof Float32Array);
    assert.equal(result.sampleRate, 48_000);
    assert.equal(result.channels, 2);
    assert.equal(result.pcm.length, 48_000 * 0.25 * 2);
    // An empty soundtrack emits the loudness-gate warning, now preserved on notice.
    assert.equal(typeof result.notice, "string");
    assert.ok(result.notice!.includes("loudness gate"));

    let decodes: number = 0;
    const { device, sound, states } = mount(() => Promise.resolve(result));
    device.decodeAudioData = async (): Promise<AudioBuffer> => {
      ++decodes;
      return AudioRecording.buffer(1);
    };
    sound.turn(true);
    await settle();
    assert.equal(decodes, 0);
    assert.equal(states.at(-1)?.status, "on");
    sound.dispose();

    // Positive control: a missing recording reports a notice alongside the fallback mix.
    const missing = await mixInspectorSound({
      instance: {
        fps: 24,
        durationSeconds: 0.25,
        sound: {
          lines: [],
          cues: [
            {
              id: "effect",
              asset: "missing.wav",
              sourceDurationFrames: 6,
              sourceOffsetFrame: 0,
              startFrame: 0,
              durationFrames: 6,
              gain: 1,
              fadeInFrames: 0,
              fadeOutFrames: 0,
              bus: "effects",
            },
          ],
          speakers: [],
        },
      },
    });
    assert.equal(typeof missing.notice, "string");
    assert.ok(missing.notice!.includes("missing.wav"));
    assert.ok(missing.pcm instanceof Float32Array);

    // Authentic typed base PCM + finding from real mixFilmPcm (no casts or partial mocks).
    const baseMixed = await AutoMovieRenderAudio.mixFilmPcm({
      sound: { lines: [], cues: [], speakers: [] },
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 6,
      read: () => Promise.reject(new Error("unused")),
    });
    assert.ok(baseMixed.success && baseMixed.warnings && baseMixed.warnings.length > 0);
    const sampleFinding = baseMixed.warnings[0]!;

    // Clean mix (no errors, no warnings) yields null notice.
    const clean = await mixInspectorSound({
      instance: { fps: 24, durationSeconds: 0.25 },
      mix: async () => ({
        success: true,
        value: baseMixed.value,
      }),
    });
    assert.strictEqual(clean.pcm, baseMixed.value.pcm);
    assert.equal(clean.notice, null);

    // Warning-only mix preserves PCM and reports each warning reason once.
    const warnOnly = await mixInspectorSound({
      instance: { fps: 24, durationSeconds: 0.25 },
      mix: async () => ({
        success: true,
        value: baseMixed.value,
        warnings: [
          { ...sampleFinding, reason: "clipped loud cue" },
          { ...sampleFinding, reason: "clipped loud cue" },
        ],
      }),
    });
    assert.strictEqual(warnOnly.pcm, baseMixed.value.pcm);
    assert.equal(warnOnly.notice, "clipped loud cue");

    // Usable-error mix preserves PCM, deduplicates exact (severity, path, reason)
    // duplicates, and keeps distinct path or severity observations sharing the same reason text.
    const errAndWarn = await mixInspectorSound({
      instance: { fps: 24, durationSeconds: 0.25 },
      mix: async () => ({
        success: false,
        value: baseMixed.value,
        errors: [
          { ...sampleFinding, severity: "error", path: "sound.lines[0]", reason: "missing dialogue file" },
          { ...sampleFinding, severity: "error", path: "sound.lines[0]", reason: "missing dialogue file" },
          { ...sampleFinding, severity: "error", path: "sound.lines[1]", reason: "missing dialogue file" },
        ],
        warnings: [
          { ...sampleFinding, severity: "warning", path: "sound.cues[0]", reason: "gain clamped" },
          { ...sampleFinding, severity: "warning", path: "sound.lines[0]", reason: "missing dialogue file" },
        ],
      }),
    });
    assert.strictEqual(errAndWarn.pcm, baseMixed.value.pcm);
    assert.equal(
      errAndWarn.notice,
      "missing dialogue file\nmissing dialogue file\ngain clamped\nmissing dialogue file",
    );
  });
});

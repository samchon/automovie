import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";

import { AudioRecording } from "../test/playback/AudioRecording";
import { AutoMovieViewerAudio } from "../../audio/AutoMovieViewerAudio";
import type { IAutoMovieViewerAudioCue } from "../../audio/IAutoMovieViewerAudioCue";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import { createAudioSource } from "./createAudioSource";

describe("createAudioSource", (): void => {
  afterEach((): void => {
    vi.unstubAllGlobals();
  });

  const cue: IAutoMovieViewerAudioCue = {
    ...{ id: "voice", asset: "voice", digest: "one", clock: "film" },
    ...{ start: 1, offset: 0, duration: null, rate: 1, gain: 1, pan: 0 },
  };

  function open(
    device: AudioRecording.Context,
    cues: readonly IAutoMovieViewerAudioCue[] = [cue],
    report?: (findings: readonly AutoMovieViewerAudio.IFinding[]) => void,
  ): Required<AutoMovieViewerTransport.IAudio> {
    return AutoMovieViewerAudio.createSource({
      context: device.context,
      decoded: { voice: { buffer: AudioRecording.buffer(4), digest: "one" } },
      ...{ cues, report },
    });
  }

  test("starts a cue inside itself at any speed and tells the time heard", async (): Promise<void> => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    device.currentTime = 10;
    device.outputLatency = 0.05;
    const audio = open(device);
    await audio.play(2, 1.5);
    assert.deepEqual(device.sources[0]!.start, [10, 1, 3]);
    assert.equal(device.sources[0]!.rate, 1.5);
    assert.ok(audio.elapsed() < 0);
    device.currentTime = 11.05;
    assert.ok(Math.abs(audio.elapsed() - 1) < 1e-12);
    audio.pause();
    audio.pause();
    assert.equal(device.sources[0]!.stopped, 1);
  });

  test("starts nothing after the last cue ended and reads a device without a latency", async (): Promise<void> => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    device.outputLatency = undefined;
    const audio = open(device);
    await audio.play(5, 1);
    device.currentTime = 2;
    assert.equal(device.sources.length, 0);
    assert.equal(audio.elapsed(), 2);
  });

  test("repeats an interval on the device, entering the pass at the asked second", async (): Promise<void> => {
    const passes: AudioRecording.Context[] = [];
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
          passes.push(this);
        }
      },
    );
    const device: AudioRecording.Context = new AudioRecording.Context();
    device.currentTime = 3;
    const audio = open(device);
    await audio.play(2, 2, { start: 0.5, end: 3.5 });
    // Three film seconds at double speed are one and a half wall seconds.
    assert.equal(passes[0]!.length, 72_000);
    assert.deepEqual(passes[0]!.sources[0]!.start, [0.25, 0, 2.5]);
    const [source] = device.sources;
    assert.deepEqual(
      [source!.loop, source!.loopStart, source!.loopEnd, source!.start],
      [true, 0, 1.5, [3, 0.75]],
    );
  });

  test("drops a start that a later pause superseded", async (): Promise<void> => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    const audio = open(device);
    const started: Promise<void> = audio.play(2, 1);
    audio.pause();
    await started;
    assert.equal(device.sources.length, 0);
  });

  test("plays what it can and reports the cue whose asset is missing", async (): Promise<void> => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    const paths: string[] = [];
    const audio = open(
      device,
      [cue, { ...cue, id: "lost", asset: "lost" }],
      (findings): void => void paths.push(...findings.map(({ path }) => path)),
    );
    await audio.play(1, 1);
    assert.equal(device.sources.length, 1);
    assert.deepEqual(paths, ["$input.cues[1].asset"]);
  });

  test("reports missing assets even when no cue has a decoded asset", async (): Promise<void> => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    const paths: string[] = [];
    const audio = AutoMovieViewerAudio.createSource({
      context: device.context,
      decoded: {},
      cues: [{ ...cue, id: "lost", asset: "lost" }],
      report: (findings): void =>
        void paths.push(...findings.map(({ path }) => path)),
    });
    await audio.play(1, 1);
    assert.equal(device.sources.length, 0);
    assert.deepEqual(paths, ["$input.cues[0].asset"]);
  });

  test("reports an invalid cue rate while still playing valid cues", async (): Promise<void> => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    const paths: string[] = [];
    const audio = open(
      device,
      [cue, { ...cue, id: "zero-rate", rate: 0 }],
      (findings): void => void paths.push(...findings.map(({ path }) => path)),
    );
    await audio.play(1, 1);
    assert.equal(device.sources.length, 1);
    assert.deepEqual(paths, ["$input.cues[1]"]);
  });

  test("loops a single unity-gain center-panned cue natively without OfflineAudioContext", async (): Promise<void> => {
    const passes: AudioRecording.Context[] = [];
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
          passes.push(this);
        }
      },
    );
    const device: AudioRecording.Context = new AudioRecording.Context();
    device.currentTime = 5;
    const audio = open(device, [{ ...cue, start: 0 }]);
    await audio.play(1.25, 1, { start: 0.5, end: 3.5 });
    assert.equal(passes.length, 0);
    const [source] = device.sources;
    assert.deepEqual(
      [source!.loop, source!.loopStart, source!.loopEnd, source!.start],
      [true, 0.5, 3.5, [5, 1.25]],
    );
    audio.pause();
    await audio.play(2, 1, { start: 0.5, end: 3.5 });
    assert.equal(passes.length, 0);
    assert.equal(device.sources.length, 2);
    audio.dispose();
  });

  test("reuses the rendered loop buffer across seeks and pauses until bounds or rate change", async (): Promise<void> => {
    const passes: AudioRecording.Context[] = [];
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
          passes.push(this);
        }
      },
    );
    const device: AudioRecording.Context = new AudioRecording.Context();
    const audio = open(device);
    await audio.play(2, 2, { start: 0.5, end: 3.5 });
    audio.pause();
    await audio.play(1.5, 2, { start: 0.5, end: 3.5 });
    assert.equal(passes.length, 1);
    assert.equal(device.sources.length, 2);
    await audio.play(1.5, 1.5, { start: 0.5, end: 3.5 });
    assert.equal(passes.length, 2);
    audio.dispose();
  });

  test("bypasses nativeLoop and reports findings for out-of-range cue offsets in loop mode", async (): Promise<void> => {
    const passes: AudioRecording.Context[] = [];
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
          passes.push(this);
        }
      },
    );
    for (const invalid of [
      { ...cue, start: 0, offset: -1 },
      { ...cue, start: 0, offset: 5 },
    ]) {
      const before: number = passes.length;
      const device: AudioRecording.Context = new AudioRecording.Context();
      const paths: string[] = [];
      const audio = open(
        device,
        [invalid],
        (findings): void => void paths.push(...findings.map(({ path }) => path)),
      );
      await audio.play(1.25, 1, { start: 0.5, end: 3.5 });
      assert.equal(passes.length, before + 1);
      assert.deepEqual(paths, ["$input.cues[0]"]);
      audio.dispose();
    }
  });

  for (const count of [8, 16])
    test(`renders one pending loop for ${count} seeks and starts only the last`, async () => {
      const gate = AudioRecording.hold();
      let renders = 0;
      vi.stubGlobal(
        "OfflineAudioContext",
        class extends AudioRecording.Context {
          public override async startRendering(): Promise<AudioBuffer> {
            ++renders;
            await gate.promise;
            return super.startRendering();
          }
        },
      );
      const device = new AudioRecording.Context();
      const reports: number[] = [];
      const audio = open(device, [cue, { ...cue, id: "bad", offset: -1 }],
        (items) => { reports.push(items.length); });
      const seeks: Promise<void>[] = [];
      for (let i = 1; i <= count; ++i) {
        seeks.push(audio.play(0.5 + i / count, 2, { start: 0.5, end: 3.5 }));
        await Promise.resolve();
      }
      gate.release();
      await Promise.all(seeks);
      assert.equal(renders, 1);
      assert.deepEqual(reports, [1]);
      assert.deepEqual(device.sources.map((source) => source.start), [[0, 0.5]]);
      audio.dispose();
    });

  test("one-shot resume hears the admitted revision and the next play agrees with a fresh source", async () => {
    const device = new AudioRecording.Context();
    const gate = AudioRecording.hold();
    device.resume = () => gate.promise;
    const original = AudioRecording.buffer(4);
    const decoded = { voice: { buffer: original, digest: "one" } };
    const voice = { ...cue };
    const request = { context: device.context, cues: [voice], decoded };
    const audio = AutoMovieViewerAudio.createSource(request);
    const playing = audio.play(1, 1);
    voice.offset = 0.5;
    voice.pan = -0.5;
    decoded.voice = { buffer: AudioRecording.buffer(5), digest: "two" };
    voice.digest = "two";
    gate.release();
    await playing;
    assert.equal(device.sources[0]!.buffer, original);
    assert.deepEqual(device.sources[0]!.start, [0, 0, 4]);
    assert.equal(device.panners[0]!.pan, 0);
    await audio.play(1, 1);
    const fresh = AutoMovieViewerAudio.createSource(request);
    await fresh.play(1, 1);
    for (const index of [1, 2]) {
      assert.equal(device.sources[index]!.buffer, decoded.voice.buffer);
      assert.deepEqual(device.sources[index]!.start, [0, 0.5, 4.5]);
      assert.equal(device.panners[index]!.pan, -0.5);
    }
    fresh.dispose();
    audio.dispose();
    assert.equal(device.closed, 0);
    assert.ok(device.sources.every(({ stopped, disconnected }) => stopped === 1 && disconnected === 1));
  });

  test("a pending mix ignores unused buffers and a superseded rejection cannot evict its replacement", async () => {
    const device = new AudioRecording.Context();
    const gate = AudioRecording.hold();
    const second = AudioRecording.hold();
    const passes: AudioRecording.Context[] = [];
    const decoded = {
      voice: { buffer: AudioRecording.buffer(4), digest: "one" },
      other: { buffer: AudioRecording.buffer(1), digest: "unused" },
    };
    const audio = createAudioSource({
      context: device.context, cues: [{ ...cue, gain: 0.25 }], decoded,
    }, {
      createOfflineContext: (channels, length) => {
        const pass = new AudioRecording.Context(channels, length);
        passes.push(pass);
        const position = passes.length;
        const render = pass.startRendering.bind(pass);
        pass.startRendering = async () => {
          if (position === 1) {
            await gate.promise;
            throw new Error("obsolete mix");
          }
          await second.promise;
          return render();
        };
        return pass as unknown as OfflineAudioContext;
      },
    });
    const range = { start: 1, end: 3 };
    const first = audio.play(1, 1, range);
    await Promise.resolve();
    decoded.other.buffer = AudioRecording.buffer(2);
    const reused = audio.play(1.25, 1, range);
    await Promise.resolve();
    assert.equal(passes.length, 1);
    decoded.voice.buffer = AudioRecording.buffer(4);
    const latest = audio.play(1.5, 1, range);
    await Promise.resolve();
    assert.equal(passes.length, 2);
    second.release();
    await latest;
    gate.release();
    await Promise.all([first, reused]);
    assert.equal(device.sources.length, 1);
    assert.deepEqual(device.sources[0]!.start, [0, 0.5]);
    assert.equal(passes[1]!.sources[0]!.buffer, decoded.voice.buffer);
    Object.defineProperty(decoded, "other", { get: () => { throw new Error("unused asset read"); } });
    await audio.play(2, 1, range);
    assert.equal(passes.length, 2);
    assert.equal(device.sources[1]!.buffer, device.sources[0]!.buffer);
    audio.dispose();
    assert.deepEqual(passes.map((pass) => pass.sources[0]!.disconnected), [1, 1]);
  });

  test("settles same-range revisions in reverse order and reuses only the current mix", async () => {
    const gates = [AudioRecording.hold(), AudioRecording.hold()];
    const passes: AudioRecording.Context[] = [];
    const device = new AudioRecording.Context();
    const voice = { ...cue, gain: 0.5 };
    const original = AudioRecording.buffer(4);
    const decoded = { voice: { buffer: original, digest: "one" } };
    const reports: string[][] = [];
    const audio = createAudioSource({
      context: device.context, decoded, cues: [voice, { ...cue, id: "bad", offset: -1 }],
      report: (items) => { reports.push(items.map(({ path }) => path)); },
    }, {
      createOfflineContext: (channels, length) => {
        const pass = new AudioRecording.Context(channels, length);
        const gate = gates[passes.length];
        passes.push(pass);
        const render = pass.startRendering.bind(pass);
        pass.startRendering = async () => {
          if (gate) await gate.promise;
          return render();
        };
        return pass as unknown as OfflineAudioContext;
      },
    });
    const range = { start: 1, end: 3 };
    const older = audio.play(1, 1, range);
    const replacement = AudioRecording.buffer(4);
    decoded.voice.buffer = replacement;
    await Promise.resolve();
    assert.equal(passes[0]!.sources[0]!.buffer, original);
    const newer = audio.play(1.5, 1, range);
    await Promise.resolve();
    assert.equal(passes.length, 2);
    assert.equal(passes[1]!.sources[0]!.buffer, replacement);
    gates[1]!.release();
    await newer;
    gates[0]!.release();
    await older;
    assert.equal(device.sources.length, 1);
    assert.deepEqual(device.sources[0]!.start, [0, 0.5]);
    assert.deepEqual(reports, [["$input.cues[1]"]]);
    assert.deepEqual(passes.map((pass) => pass.sources[0]!.disconnected), [1, 1]);
    await audio.play(2, 1, range);
    assert.equal(device.sources[1]!.buffer, device.sources[0]!.buffer);
    assert.equal(passes.length, 2);
    voice.gain = 0.25;
    await audio.play(2, 1, range);
    assert.equal(passes.length, 3);
    voice.gain = 0.5;
    await audio.play(2, 1, range);
    assert.equal(passes.length, 4);
    decoded.voice.digest = voice.digest = "two";
    await audio.play(2, 1, range);
    assert.equal(passes.length, 5);
    audio.dispose();
    assert.ok(device.sources.every(({ disconnected, stopped }) => disconnected === 1 && stopped === 1));
  });

  test("releases a native source when panner creation fails and retries cleanly", async () => {
    const device = new AudioRecording.Context();
    const audio = open(device);
    const create = device.createStereoPanner.bind(device);
    const fault = new Error("panner unavailable");
    device.createStereoPanner = () => { throw fault; };
    const range = { start: 1, end: 3 };
    await assert.rejects(audio.play(1, 1, range), (error) => error === fault);
    assert.equal(device.sources[0]!.disconnected, 1);
    assert.equal(device.sources[0]!.stopped, 1);
    assert.ok(audio.elapsed() < 0);
    device.createStereoPanner = create;
    await audio.play(1, 1, range);
    audio.dispose();
    assert.equal(device.panners[0]!.disconnected, 1);
    assert.equal(device.sources[1]!.disconnected, 1);
  });

  test("a rejected offline mix releases every node and cannot satisfy a retry", async () => {
    const device = new AudioRecording.Context();
    const passes: AudioRecording.Context[] = [];
    const fault = new Error("render refused");
    const audio = createAudioSource({
      context: device.context, decoded: { voice: { buffer: AudioRecording.buffer(4), digest: "one" } },
      cues: [{ ...cue, gain: 0.5 }],
    }, {
      createOfflineContext: (channels, length) => {
        const pass = new AudioRecording.Context(channels, length);
        if (!passes.length) pass.startRendering = () => Promise.reject(fault);
        passes.push(pass);
        return pass as unknown as OfflineAudioContext;
      },
    });
    const range = { start: 1, end: 3 };
    await assert.rejects(audio.play(1, 1, range), (error) => error === fault);
    assert.equal(device.sources.length, 0);
    await audio.play(1, 1, range);
    assert.equal(passes.length, 2);
    for (const pass of passes) {
      assert.equal(pass.sources[0]!.stopped, 1);
      assert.equal(pass.sources[0]!.disconnected, 1);
      assert.equal(pass.panners[0]!.disconnected, 1);
    }
    audio.dispose();
  });

  test("does not cache or report a superseded loop render that finishes late", async (): Promise<void> => {
    let releaseFirst!: () => void;
    const firstBlocked: Promise<void> = new Promise<void>((resolve): void => {
      releaseFirst = resolve;
    });
    const passes: AudioRecording.Context[] = [];
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
          passes.push(this);
        }
        public override async startRendering(): Promise<AudioBuffer> {
          if (passes.length === 1) await firstBlocked;
          return super.startRendering();
        }
      },
    );
    const device: AudioRecording.Context = new AudioRecording.Context();
    const reported: number[] = [];
    const audio = open(
      device,
      [cue, { ...cue, id: "bad", offset: -1 }],
      (findings): void => void reported.push(findings.length),
    );
    const first: Promise<void> = audio.play(1, 2, { start: 0.5, end: 3.5 });
    // Let first pass await context.resume() and enter startRendering().
    await Promise.resolve();
    const second: Promise<void> = audio.play(1, 2, { start: 0.5, end: 2.5 });
    await second;
    assert.equal(passes.length, 2);
    assert.equal(reported.length, 1);

    // First render completes late: must not overwrite cachedLoop or report again.
    releaseFirst();
    await first;
    assert.equal(reported.length, 1);

    // Playing the second loop again must still hit cachedLoop without a 3rd render.
    await audio.play(1.5, 2, { start: 0.5, end: 2.5 });
    assert.equal(passes.length, 2);
    audio.dispose();
  });

  test("routes both mono and stereo native loops through a centered StereoPannerNode matching playAudioCues and disconnects on pause", async (): Promise<void> => {
    const passes: AudioRecording.Context[] = [];
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
          passes.push(this);
        }
      },
    );
    for (const channels of [1, 2]) {
      const device: AudioRecording.Context = new AudioRecording.Context();
      const audio = AutoMovieViewerAudio.createSource({
        context: device.context,
        decoded: {
          voice: { buffer: AudioRecording.buffer(4, channels), digest: "one" },
        },
        cues: [{ ...cue, start: 0 }],
      });
      await audio.play(1, 1, { start: 0.5, end: 3.5 });
      assert.equal(passes.length, 0);
      assert.equal(device.panners.length, 1);
      assert.equal(device.panners[0]!.pan, 0);
      audio.pause();
      assert.equal(device.sources[0]!.stopped, 1);
      assert.equal(device.sources[0]!.disconnected, 1);
      assert.equal(device.panners[0]!.disconnected, 1);
      audio.dispose();
    }
  });

  test("stops and leaves no orphan source when report pauses, disposes, or throws", async (): Promise<void> => {
    const passes: AudioRecording.Context[] = [];
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
          passes.push(this);
        }
      },
    );

    // 1. Fresh loop render: report calls dispose() -> must not start a source.
    const deviceFresh: AudioRecording.Context = new AudioRecording.Context();
    let audioFresh!: Required<AutoMovieViewerTransport.IAudio>;
    audioFresh = open(deviceFresh, [cue, { ...cue, id: "bad", offset: -1 }], (): void => {
      audioFresh.dispose();
    });
    await audioFresh.play(1, 2, { start: 0.5, end: 3.5 });
    assert.equal(deviceFresh.sources.length, 0);

    // 2. Cached loop hit: report calls pause() -> must not start a new source.
    const deviceCached: AudioRecording.Context = new AudioRecording.Context();
    let pauseOnReport: boolean = false;
    let audioCached!: Required<AutoMovieViewerTransport.IAudio>;
    audioCached = open(deviceCached, [cue, { ...cue, id: "bad", offset: -1 }], (): void => {
      if (pauseOnReport) audioCached.pause();
    });
    await audioCached.play(1, 2, { start: 0.5, end: 3.5 });
    assert.equal(deviceCached.sources.length, 1);
    pauseOnReport = true;
    await audioCached.play(1.5, 2, { start: 0.5, end: 3.5 });
    assert.equal(deviceCached.sources.length, 1);
    audioCached.dispose();

    // 3. Non-loop playAudioCues: report throws -> started source must be stopped and disconnected.
    const deviceThrow: AudioRecording.Context = new AudioRecording.Context();
    const audioThrow = open(deviceThrow, [cue, { ...cue, id: "lost", asset: "lost" }], (): void => {
      throw new Error("reporter boom");
    });
    await assert.rejects(audioThrow.play(1, 1), /reporter boom/u);
    assert.equal(deviceThrow.sources.length, 1);
    assert.equal(deviceThrow.sources[0]!.stopped, 1);
    assert.equal(deviceThrow.sources[0]!.disconnected, 1);
    audioThrow.dispose();
  });

  test("names what stopped a sound before what its cleanup refuses", async (): Promise<void> => {
    const [failure, cleanup]: Error[] = ["no sound", "no disconnection"].map((text) => new Error(text));
    /** Every source refuses to be disconnected, and to start when told so. */
    function refuse(starts: boolean): AudioRecording.Context {
      const device: AudioRecording.Context = new AudioRecording.Context();
      const create: () => object = device.createBufferSource.bind(device);
      device.createBufferSource = (): object => Object.assign(create(), {
        disconnect: (): never => { throw cleanup; },
        ...(starts ? {} : { start: (): never => { throw failure; } }),
      });
      return device;
    }
    async function refusal(playing: Promise<void>): Promise<readonly unknown[]> {
      const error: unknown = await playing.then(
        (): never => assert.fail("a refused sound played"),
        (cause: unknown): unknown => cause,
      );
      assert.ok(error instanceof AggregateError);
      return error.errors;
    }
    // A loop on the device whose start is refused.
    const loop: AudioRecording.Context = refuse(false);
    assert.deepEqual(
      await refusal(open(loop, [{ ...cue, start: 0 }]).play(1, 1, { start: 0.5, end: 3.5 })),
      [failure, cleanup],
    );
    assert.equal(loop.panners[0]!.disconnected, 1);
    // A sound that plays until its reader refuses what it is told.
    const told: AudioRecording.Context = refuse(true);
    assert.deepEqual(
      await refusal(open(told, [cue, { ...cue, id: "lost", asset: "lost" }], (): never => { throw failure; }).play(1, 1)),
      [failure, cleanup],
    );
    assert.equal(told.panners[0]!.disconnected, 1);
  });

  test("plans native loops through audioStarts and falls back when planned duration is shorter than the loop", async (): Promise<void> => {
    const passes: AudioRecording.Context[] = [];
    vi.stubGlobal(
      "OfflineAudioContext",
      class extends AudioRecording.Context {
        public constructor(channels: number, length: number) {
          super(channels, length);
          passes.push(this);
        }
      },
    );
    // For start=0.1, offset=0.2, buffer.duration=0.5, loop=[0.2, 0.4]:
    // film.audioStarts plans offset=0.30000000000000004 and duration=0.19999999999999996
    // (< loop span 0.2), whereas a manual cue.start + (buffer.duration - cue.offset)
    // check evaluates to 0.4 and would wrongly take a native loop shorter than the span.
    const shortDevice: AudioRecording.Context = new AudioRecording.Context();
    const shortAudio = AutoMovieViewerAudio.createSource({
      context: shortDevice.context,
      decoded: { voice: { buffer: AudioRecording.buffer(0.5), digest: "one" } },
      cues: [{ ...cue, start: 0.1, offset: 0.2, duration: null }],
    });
    await shortAudio.play(0.2, 1, { start: 0.2, end: 0.4 });
    assert.equal(passes.length, 1);
    shortAudio.dispose();

    // A cue with a non-zero offset whose planned duration covers the loop still
    // uses the native loop with bounds derived from audioStarts.
    const offsetDevice: AudioRecording.Context = new AudioRecording.Context();
    offsetDevice.currentTime = 7;
    const offsetAudio = AutoMovieViewerAudio.createSource({
      context: offsetDevice.context,
      decoded: { voice: { buffer: AudioRecording.buffer(6), digest: "one" } },
      cues: [{ ...cue, start: 0.25, offset: 0.5, duration: 4 }],
    });
    await offsetAudio.play(1.25, 1, { start: 0.5, end: 3.5 });
    assert.equal(passes.length, 1);
    const [source] = offsetDevice.sources;
    assert.deepEqual(
      [source!.loop, source!.loopStart, source!.loopEnd, source!.start],
      [true, 0.75, 3.75, [7, 1.5]],
    );
    offsetAudio.dispose();
  });

  test("dispose still clears cache when active stop throws", async (): Promise<void> => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    const audio = open(device, [{ ...cue, start: 0 }]);
    await audio.play(1, 1, { start: 0.5, end: 3.5 });
    // Force active stop to throw on disconnect during dispose().
    const badSource = device.sources[0] as AudioRecording.ISource & { disconnect: () => void };
    badSource.disconnect = (): void => {
      throw new Error("disconnect boom");
    };
    assert.throws((): void => audio.dispose(), /disconnect boom/u);
    // Subsequent play must be a no-op because disposed = true was set before pause().
    await audio.play(1, 1, { start: 0.5, end: 3.5 });
    assert.equal(device.sources.length, 1);
  });

  test("starts an empty loop without OfflineAudioContext or silent buffer nodes while still validating missing assets and invalid offsets", async (): Promise<void> => {
    const passes: AudioRecording.Context[] = [];
    const createOfflineContext = (
      channels: number,
      length: number,
    ): OfflineAudioContext => {
      const ctx = new AudioRecording.Context(channels, length);
      passes.push(ctx);
      return ctx as unknown as OfflineAudioContext;
    };
    const device: AudioRecording.Context = new AudioRecording.Context();
    device.currentTime = 4;
    device.outputLatency = 0.02;
    const silent = createAudioSource(
      { context: device.context, decoded: {}, cues: [] },
      { createOfflineContext },
    );
    // Repeated seeks and fractional wraps at two playback rates skip OfflineAudioContext.
    for (const [rate, startAt] of [[1, 1.25], [1.5, 2.75], [1.5, 0.5]] as const) {
      device.currentTime = 4;
      await silent.play(startAt, rate, { start: 0.5, end: 3.5 });
      assert.equal(passes.length, 0);
      assert.equal(device.sources.length, 0);
      device.currentTime = 5.02;
      assert.ok(Math.abs(silent.elapsed() - 1) < 1e-12);
    }
    silent.pause();
    assert.equal(silent.elapsed(), -1);

    // Pause or dispose superseding resume leaves an empty loop unstarted.
    const pending: Promise<void> = silent.play(1, 1, { start: 0.5, end: 3.5 });
    silent.dispose();
    await pending;
    assert.equal(silent.elapsed(), -1);
    assert.equal(passes.length, 0);

    // Out-of-range offset (seconds < loop.start) bypasses the empty-loop shortcut
    // so invalid offsets retain original fallback behavior rather than silently succeeding.
    const outOfRangeDevice: AudioRecording.Context = new AudioRecording.Context();
    const outOfRange = createAudioSource(
      { context: outOfRangeDevice.context, decoded: {}, cues: [] },
      { createOfflineContext },
    );
    await outOfRange.play(0.1, 1, { start: 0.5, end: 3.5 });
    assert.equal(passes.length, 1);
    assert.equal(outOfRangeDevice.sources.length, 1);
    outOfRange.dispose();

    // Positive control: non-empty cues with missing asset still report through loop rendering.
    const missingDevice: AudioRecording.Context = new AudioRecording.Context();
    const paths: string[] = [];
    const missing = createAudioSource(
      {
        context: missingDevice.context,
        decoded: {},
        cues: [{ ...cue, id: "lost", asset: "lost" }],
        report: (findings): void =>
          void paths.push(...findings.map(({ path }) => path)),
      },
      { createOfflineContext },
    );
    await missing.play(1, 1, { start: 0.5, end: 3.5 });
    assert.equal(passes.length, 2);
    assert.deepEqual(paths, ["$input.cues[0].asset"]);
    missing.dispose();
  });
});

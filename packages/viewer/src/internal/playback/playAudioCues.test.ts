import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieViewerAudio,
  type IAutoMovieViewerAudioCue,
} from "../../index";
import { AudioRecording } from "../test/playback/AudioRecording";
import { playAudioCues } from "./playAudioCues";

describe("playAudioCues", (): void => {
  /** Two cues of one asset that sound together. */
  function sound(device: AudioRecording.Context): ReturnType<typeof playAudioCues> {
    return playAudioCues({
      context: device.context,
      decoded: { a: { buffer: AudioRecording.buffer(10), digest: "one" } },
      cues: ["first", "second"].map((id) => ({
        id, clock: "film", digest: "one", asset: "a", start: 0, gain: 1, offset: 0, duration: null, rate: 1, pan: 0,
      })),
      clock: {
        clock: "film", interval: [0, 20], second: 2, rate: 1,
        grid: null, mode: "once", playing: true,
      },
    });
  }

  test("disconnects every node although one of them refuses", (): void => {
    const device: AudioRecording.Context = new AudioRecording.Context();
    const { value: stop } = sound(device);
    const refusal: Error = new Error("already disconnected");
    Object.assign(device.sources[0]!, { disconnect: (): never => { throw refusal; } });
    assert.throws((): void => stop!(), (error: unknown): boolean => error === refusal);
    assert.deepEqual(device.sources.map(({ stopped }): number => stopped), [1, 1]);
    assert.equal(device.sources[1]!.disconnected, 1);
    assert.deepEqual(device.panners.map(({ disconnected }): number => disconnected), [1, 1]);
  });

  test("names the refused start before a refused cleanup", (): void => {
    const [start, cleanup]: Error[] = ["no start", "no disconnection"].map((text) => new Error(text));
    const device: AudioRecording.Context = new AudioRecording.Context();
    const create: () => object = device.createBufferSource.bind(device);
    device.createBufferSource = (): object => Object.assign(create(), {
      start: (): never => { throw start; },
      disconnect: (): never => { throw cleanup; },
    });
    assert.throws((): unknown => sound(device), (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors, [start, cleanup]);
      return true;
    });
    assert.deepEqual(device.panners.map(({ disconnected }): number => disconnected), [1]);
  });

  test("wires each active cue through gain and panner with exact start parameters and stops idempotently", (): void => {
    interface IStarted {
      buffer: AudioBuffer | null;
      playbackRate: number;
      gain: number;
      pan: number;
      startArgs: readonly [number, number, number];
      stopped: number;
      disconnected: number;
      chain: string[];
    }
    const started: IStarted[] = [];
    const destination = { name: "destination" } as unknown as AudioDestinationNode;
    const context = {
      currentTime: 10,
      destination,
      createBufferSource: (): AudioBufferSourceNode => {
        const entry: IStarted = {
          buffer: null,
          playbackRate: 1,
          gain: 1,
          pan: 0,
          startArgs: [0, 0, 0],
          stopped: 0,
          disconnected: 0,
          chain: [],
        };
        started.push(entry);
        const source = {
          get buffer(): AudioBuffer | null {
            return entry.buffer;
          },
          set buffer(value: AudioBuffer | null) {
            entry.buffer = value;
          },
          playbackRate: {
            get value(): number {
              return entry.playbackRate;
            },
            set value(value: number) {
              entry.playbackRate = value;
            },
          },
          connect: (target: { name?: string }): unknown => {
            entry.chain.push(target.name ?? "node");
            return target;
          },
          start: (when: number, offset: number, duration: number): void => {
            entry.startArgs = [when, offset, duration];
          },
          stop: (): void => {
            entry.stopped += 1;
            if (entry.stopped === 1 && started.indexOf(entry) === 0)
              throw new Error("already ended");
          },
          disconnect: (): void => {
            entry.disconnected += 1;
          },
        };
        return source as unknown as AudioBufferSourceNode;
      },
      createGain: (): GainNode => {
        const entry: IStarted = started[started.length - 1]!;
        const node = {
          disconnect: (): void => {},
          name: "gain",
          gain: {
            set value(value: number) {
              entry.gain = value;
            },
          },
          connect: (target: { name?: string }): unknown => {
            entry.chain.push(target.name ?? "node");
            return target;
          },
        };
        return node as unknown as GainNode;
      },
      createStereoPanner: (): StereoPannerNode => {
        const entry: IStarted = started[started.length - 1]!;
        const node = {
          disconnect: (): void => {},
          name: "panner",
          pan: {
            set value(value: number) {
              entry.pan = value;
            },
          },
          connect: (target: { name?: string }): unknown => {
            entry.chain.push(target.name ?? "node");
            return target;
          },
        };
        return node as unknown as StereoPannerNode;
      },
    } as unknown as AudioContext;

    const bufferA = { duration: 10 } as unknown as AudioBuffer;
    const bufferB = { duration: 4 } as unknown as AudioBuffer;
    const bufferC = { duration: 4 } as unknown as AudioBuffer;
    const playback = playAudioCues({
      context,
      decoded: {
        a: { buffer: bufferA, digest: "one" },
        b: { buffer: bufferB, digest: "two" },
        c: { buffer: bufferC, digest: "three" },
      },
      cues: [
        { id: "a", clock: "film", digest: "one", asset: "a", start: 0, gain: 0.5, offset: 1, duration: null, rate: 1, pan: 0 },
        { id: "missing", clock: "film", digest: "missing", asset: "missing", start: 4, gain: 1, duration: null, rate: 1, offset: 0, pan: 0 },
        { id: "b", clock: "film", digest: "two", asset: "b", start: 5, gain: 0.8, duration: 2, rate: 0.5, pan: -0.75, offset: 0 },
        { id: "c", clock: "film", digest: "three", asset: "c", start: 0, gain: 1, duration: 1, rate: 1, offset: 0, pan: 0 },
      ],
      clock: {
        clock: "film", interval: [0, 20], second: 2, rate: 2,
        grid: null, mode: "once", playing: true,
      },
    });

    assert(!playback.success && playback.value !== null);
    assert.equal(playback.errors[0]?.path, "$input.cues[1].asset");
    const stop = playback.value;
    assert.equal(started.length, 2);
    assert.equal(started[0]!.buffer, bufferA);
    assert.equal(started[0]!.playbackRate, 2);
    assert.equal(started[0]!.gain, 0.5);
    assert.equal(started[0]!.pan, 0);
    assert.deepEqual(started[0]!.startArgs, [10, 3, 7]);
    assert.deepEqual(started[0]!.chain, ["gain", "panner", "destination"]);

    assert.equal(started[1]!.buffer, bufferB);
    assert.equal(started[1]!.playbackRate, 1);
    assert.equal(started[1]!.gain, 0.8);
    assert.equal(started[1]!.pan, -0.75);
    assert.deepEqual(started[1]!.startArgs, [11.5, 0, 1]);
    assert.deepEqual(started[1]!.chain, ["gain", "panner", "destination"]);

    // Stopping continues past an already-ended source and is idempotent on repeat calls.
    stop();
    stop();
    assert.equal(started[0]!.stopped, 1);
    assert.equal(started[0]!.disconnected, 1);
    assert.equal(started[1]!.stopped, 1);
    assert.equal(started[1]!.disconnected, 1);
  });

  test("Evaluate bounded audio scheduling without changing seek behavior", async (): Promise<void> => {
    interface ITimer {
      readonly id: number;
      readonly callback: () => void;
      readonly delayMs: number;
      cancelled: boolean;
    }
    function createScheduler(): {
      readonly schedule: AutoMovieViewerAudio.IAudioScheduler;
      readonly active: () => ITimer[];
      readonly fireNext: () => void;
    } {
      let nextId: number = 1;
      const timers: ITimer[] = [];
      return {
        schedule: {
          set: (callback: () => void, delayMs: number): unknown => {
            const entry: ITimer = { id: nextId++, callback, delayMs, cancelled: false };
            timers.push(entry);
            return entry.id;
          },
          clear: (handle: unknown): void => {
            for (const entry of timers)
              if (entry.id === handle) entry.cancelled = true;
          },
        },
        active: (): ITimer[] => timers.filter((entry) => !entry.cancelled),
        fireNext: (): void => {
          const next: ITimer | undefined = timers.find((entry) => !entry.cancelled);
          assert.ok(next !== undefined, "expected an active scheduling timer");
          next.cancelled = true;
          next.callback();
        },
      };
    }

    function buildCues(count: number): IAutoMovieViewerAudioCue[] {
      // Overlapping 1.5s cues starting every 1.0s.
      return Array.from({ length: count }, (_: unknown, i: number): IAutoMovieViewerAudioCue => ({
        id: `cue-${i}`,
        clock: "film",
        digest: "one",
        asset: "a",
        start: i,
        gain: 0.5 + (i % 3) * 0.1,
        offset: 0,
        duration: 1.5,
        rate: 1,
        pan: (i % 2 === 0 ? -0.25 : 0.25),
      }));
    }

    const initialCounts: number[] = [];
    const eagerCounts: number[] = [];
    for (const count of [8, 16]) {
      const cues: IAutoMovieViewerAudioCue[] = buildCues(count);
      const decoded: Record<string, AutoMovieViewerAudio.IDecoded> = {
        a: { buffer: AudioRecording.buffer(10), digest: "one" },
      };

      // Eager reference control (no lookahead): queues all N cues immediately.
      const eagerDevice = new AudioRecording.Context();
      eagerDevice.currentTime = 10;
      const eager = AutoMovieViewerAudio.playCues({
        context: eagerDevice.context,
        decoded,
        cues,
        clock: {
          clock: "film",
          interval: [0, 30],
          second: 0,
          rate: 1,
          grid: null,
          mode: "once",
          playing: true,
        },
      });
      assert.equal(eager.success, true);
      eagerCounts.push(eagerDevice.sources.length);
      const expectedStarts = eagerDevice.sources.map((s) => s.start);
      eager.value();

      // Bounded lookahead (2.0s window) with delayed scheduling callback (fires 0.5s late, still before cue start).
      const boundedDevice = new AudioRecording.Context();
      boundedDevice.currentTime = 10;
      const clock = createScheduler();
      const bounded = AutoMovieViewerAudio.playCues({
        context: boundedDevice.context,
        decoded,
        cues,
        lookahead: 2,
        schedule: clock.schedule,
        clock: {
          clock: "film",
          interval: [0, 30],
          second: 0,
          rate: 1,
          grid: null,
          mode: "once",
          playing: true,
        },
      });
      assert.equal(bounded.success, true);
      initialCounts.push(boundedDevice.sources.length);
      assert.ok(boundedDevice.sources.length <= 3, `expected bounded initial sources, got ${boundedDevice.sources.length}`);

      // Pump deterministic clock through all cues with a 0.4s delayed timer callback: zero gap, exact starts.
      while (clock.active().length > 0) {
        const nextDelaySec: number = clock.active()[0]!.delayMs / 1000;
        boundedDevice.currentTime += nextDelaySec + 0.4;
        clock.fireNext();
      }
      assert.deepEqual(
        boundedDevice.sources.map((s) => s.start),
        expectedStarts,
        `bounded scheduling must match eager starts for ${count} cues`,
      );
      bounded.value();
      assert.equal(clock.active().length, 0);
      assert.ok(boundedDevice.sources.every((s) => s.stopped === 1 && s.disconnected === 1));

      // Pause / seek forward / reverse / edit / undo / dispose via public createSource.
      const sourceDevice = new AudioRecording.Context();
      sourceDevice.currentTime = 20;
      const sourceClock = createScheduler();
      const source = AutoMovieViewerAudio.createSource({
        context: sourceDevice.context,
        decoded,
        cues,
        lookahead: 2,
        schedule: sourceClock.schedule,
      });
      await source.play(0, 1);
      const afterStart: number = sourceDevice.sources.length;
      assert.equal(afterStart, 3);
      assert.equal(sourceClock.active().length, 1);
      source.pause();
      assert.equal(sourceClock.active().length, 0);
      assert.equal(sourceDevice.sources.length, afterStart);

      // Forward seek to second 5 (cue-4 overlapping + cue-5, cue-6, cue-7), then reverse seek back to second 1.
      sourceDevice.currentTime = 25;
      await source.play(5, 1);
      const afterForward: number = sourceDevice.sources.length;
      assert.equal(afterForward - afterStart, 4);
      assert.deepEqual(sourceDevice.sources[afterStart]!.start, [25, 1, 0.5]);
      assert.deepEqual(sourceDevice.sources[afterStart + 1]!.start, [25, 0, 1.5]);

      sourceDevice.currentTime = 26;
      await source.play(1, 1);
      const afterReverse: number = sourceDevice.sources.length;
      assert.equal(afterReverse - afterForward, 4); // cue-0 overlapping at offset 1.0 + cue-1, cue-2, cue-3
      assert.deepEqual(sourceDevice.sources[afterForward]!.start, [26, 1, 0.5]);
      source.dispose();
      assert.equal(sourceClock.active().length, 0);

      // Edit first cue start and undo on fresh source.
      const editedCues: IAutoMovieViewerAudioCue[] = [
        { ...cues[0]!, start: 0.25 },
        ...cues.slice(1),
      ];
      const editDevice = new AudioRecording.Context();
      editDevice.currentTime = 30;
      const editClock = createScheduler();
      const editedSource = AutoMovieViewerAudio.createSource({
        context: editDevice.context,
        decoded,
        cues: editedCues,
        lookahead: 2,
        schedule: editClock.schedule,
      });
      await editedSource.play(0, 1);
      assert.deepEqual(editDevice.sources[0]!.start, [30.25, 0, 1.5]);
      assert.equal(editDevice.sources.length, 3);
      editedSource.dispose();
      assert.equal(editClock.active().length, 0);
    }

    assert.deepEqual(eagerCounts, [8, 16]);
    assert.deepEqual(initialCounts, [3, 3]);
  });
});

import assert from "node:assert/strict";
import { afterEach, describe, test, vi } from "vitest";

import { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { AudioRecording } from "../test/playback/AudioRecording";
import type { IInspectorSound } from "./IInspectorSound";
import { createInspectorSound } from "./createInspectorSound";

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
    mix: () => Promise<{
      wav: Uint8Array;
      sha256: string;
      notice: string | null;
    }> = () =>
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
});

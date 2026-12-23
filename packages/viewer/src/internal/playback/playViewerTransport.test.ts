import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import {
  driveViewerTransport,
  type IDrivenViewerTransport,
} from "../test/playback/driveViewerTransport";
import { pauseViewerTransport } from "./pauseViewerTransport";
import { playViewerTransport } from "./playViewerTransport";
import { seekViewerTransport } from "./seekViewerTransport";
import { setViewerTransport } from "./setViewerTransport";
import { setViewerTransportSound } from "./setViewerTransportSound";
import { tickViewerTransport } from "./tickViewerTransport";

describe("playViewerTransport", (): void => {
  /** A sound source that records its starts and settles them when told to. */
  interface ISound {
    audio: AutoMovieViewerTransport.IAudio;
    starts: unknown[][];
    pauses: number;
    elapsed: number;
    pending: { settle(): void; refuse(error: Error): void }[];
  }

  function record(master: boolean): ISound {
    const sound: ISound = {
      starts: [],
      pauses: 0,
      elapsed: 0,
      pending: [],
      audio: {
        play: (...start: unknown[]): Promise<void> => {
          sound.starts.push(start);
          return new Promise<void>((resolve, reject): void => {
            sound.pending.push({ settle: resolve, refuse: reject });
          });
        },
        pause: (): void => {
          ++sound.pauses;
        },
        ...(master ? { elapsed: (): number => sound.elapsed } : {}),
      },
    };
    return sound;
  }

  test("starts again at the interval's start from its end or outside it", async (): Promise<void> => {
    for (const second of [0.5, 2, 3]) {
      const driven: IDrivenViewerTransport = driveViewerTransport({
        settings: { interval: [1, 2] },
      });
      seekViewerTransport(driven.state, second);
      const { jump } = driven.state.snapshot;
      await playViewerTransport(driven.state);
      assert.equal(driven.state.snapshot.seconds, 1);
      assert.equal(driven.state.snapshot.jump, jump + 1);
      assert.equal(driven.state.snapshot.playing, true);
    }
  });

  test("anchors the picture only once the sound started", async (): Promise<void> => {
    const sound: ISound = record(false);
    const driven: IDrivenViewerTransport = driveViewerTransport({
      audio: sound.audio,
      settings: { rate: 0.5 },
    });
    seekViewerTransport(driven.state, 1.5);
    const started: Promise<void> = playViewerTransport(driven.state);
    driven.elapse(3);
    assert.equal(tickViewerTransport(driven.state), false);
    assert.deepEqual(sound.starts, [[1.5, 0.5, undefined]]);
    sound.pending[0]!.settle();
    await started;
    driven.elapse(1);
    tickViewerTransport(driven.state);
    assert.equal(driven.state.snapshot.seconds, 2);
  });

  test("lets a source that tells its time drive the picture", async (): Promise<void> => {
    const sound: ISound = record(true);
    const driven: IDrivenViewerTransport = driveViewerTransport({
      audio: sound.audio,
    });
    const started: Promise<void> = playViewerTransport(driven.state);
    // The device had already sounded for a while when the promise resolved.
    sound.elapsed = 0.2;
    sound.pending[0]!.settle();
    await started;
    driven.elapse(3);
    tickViewerTransport(driven.state);
    assert.equal(driven.state.snapshot.seconds, 0.2);
    // Muting hands over to the wall clock at the reached second.
    sound.elapsed = 0.5;
    setViewerTransportSound(driven.state, false);
    driven.elapse(1);
    tickViewerTransport(driven.state);
    assert.equal(driven.state.snapshot.seconds, 1.5);
    assert.equal(driven.state.snapshot.playing, true);
  });

  test("waits for a sound that is scheduled to begin later", async (): Promise<void> => {
    const sound: ISound = record(true);
    const driven: IDrivenViewerTransport = driveViewerTransport({
      audio: sound.audio,
    });
    const started: Promise<void> = playViewerTransport(driven.state);
    sound.elapsed = -0.1;
    sound.pending[0]!.settle();
    await started;
    assert.equal(tickViewerTransport(driven.state), false);
    assert.equal(driven.state.snapshot.playing, true);
  });

  test("hands a repeated interval to the source, and restarts it on a change", async (): Promise<void> => {
    const sound: ISound = record(false);
    const driven: IDrivenViewerTransport = driveViewerTransport({
      audio: sound.audio,
      settings: { interval: [1, 3], mode: "loop" },
    });
    const started: Promise<void> = playViewerTransport(driven.state);
    sound.pending[0]!.settle();
    await started;
    driven.elapse(0.5);
    setViewerTransport(driven.state, { rate: 2 });
    assert.deepEqual(sound.starts, [
      [1, 1, { start: 1, end: 3 }],
      [1.5, 2, { start: 1, end: 3 }],
    ]);
  });

  test("drops a superseded start together with its refusal", async (): Promise<void> => {
    for (const end of ["settle", "refuse"] as const) {
      const sound: ISound = record(false);
      const driven: IDrivenViewerTransport = driveViewerTransport({
        audio: sound.audio,
      });
      const started: Promise<void> = playViewerTransport(driven.state);
      pauseViewerTransport(driven.state);
      sound.pending[0]![end](new Error("late"));
      await started;
      assert.equal(driven.state.snapshot.playing, false);
      assert.equal(driven.state.snapshot.error, null);
    }
  });

  test("records and rethrows a sound refusal, stopped", async (): Promise<void> => {
    const sound: ISound = record(false);
    const driven: IDrivenViewerTransport = driveViewerTransport({
      audio: sound.audio,
    });
    const started: Promise<void> = playViewerTransport(driven.state);
    sound.pending[0]!.refuse(new Error("no sound"));
    await assert.rejects(started, /no sound/u);
    assert.equal(driven.state.snapshot.error, "no sound");
    assert.equal(driven.state.snapshot.playing, false);
  });

  test("plays silently when the sound is off", async (): Promise<void> => {
    const sound: ISound = record(true);
    const driven: IDrivenViewerTransport = driveViewerTransport({
      audio: sound.audio,
    });
    setViewerTransportSound(driven.state, false);
    await playViewerTransport(driven.state);
    driven.elapse(1);
    tickViewerTransport(driven.state);
    assert.deepEqual(sound.starts, []);
    assert.equal(driven.state.snapshot.seconds, 1);
  });
});

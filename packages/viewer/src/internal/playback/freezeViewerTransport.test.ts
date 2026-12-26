import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  driveViewerTransport,
  type IDrivenViewerTransport,
} from "../test/playback/driveViewerTransport";
import { freezeViewerTransport } from "./freezeViewerTransport";
import { pauseViewerTransport } from "./pauseViewerTransport";
import { playViewerTransport } from "./playViewerTransport";
import { tickViewerTransport } from "./tickViewerTransport";

describe("freezeViewerTransport", (): void => {
  test("stands from the first freeze to the last release and never plays the held time", async (): Promise<void> => {
    const driven: IDrivenViewerTransport = driveViewerTransport();
    await playViewerTransport(driven.state);
    driven.elapse(1);
    tickViewerTransport(driven.state);
    const outer: (resume: boolean) => void = freezeViewerTransport(driven.state);
    driven.elapse(5);
    const inner: (resume: boolean) => void = freezeViewerTransport(driven.state);
    outer(true);
    outer(true);
    driven.elapse(5);
    assert.equal(tickViewerTransport(driven.state), false);
    inner(true);
    assert.equal(driven.state.snapshot.playing, true);
    driven.elapse(0.5);
    tickViewerTransport(driven.state);
    assert.equal(driven.state.snapshot.seconds, 1.5);
  });

  test("holds nothing when the sound cannot be silenced for it", async (): Promise<void> => {
    let refuses: boolean = false;
    const driven: IDrivenViewerTransport = driveViewerTransport({
      audio: {
        play: async (): Promise<void> => {},
        pause: (): void => { if (refuses) throw new Error("no silence"); },
      },
    });
    await playViewerTransport(driven.state);
    refuses = true;
    assert.throws((): unknown => freezeViewerTransport(driven.state), /no silence/u);
    assert.equal(driven.state.snapshot.playing, false);
    refuses = false;
    // Nobody got a release, so a later start must not wait for one.
    await playViewerTransport(driven.state);
    assert.equal(driven.state.snapshot.playing, true);
  });

  test("resumes only what played, and only when every release asks for it", async (): Promise<void> => {
    const stopped: IDrivenViewerTransport = driveViewerTransport();
    freezeViewerTransport(stopped.state)(true);
    assert.equal(stopped.state.snapshot.playing, false);

    const refused: IDrivenViewerTransport = driveViewerTransport();
    await playViewerTransport(refused.state);
    const first: (resume: boolean) => void = freezeViewerTransport(refused.state);
    const second: (resume: boolean) => void = freezeViewerTransport(refused.state);
    first(false);
    second(true);
    assert.equal(refused.state.snapshot.playing, false);
  });

  test("applies a play or a pause made meanwhile at the last release", async (): Promise<void> => {
    const started: IDrivenViewerTransport = driveViewerTransport();
    const start: (resume: boolean) => void = freezeViewerTransport(started.state);
    await playViewerTransport(started.state);
    assert.equal(started.state.snapshot.playing, false);
    start(true);
    assert.equal(started.state.snapshot.playing, true);

    const paused: IDrivenViewerTransport = driveViewerTransport();
    await playViewerTransport(paused.state);
    const pause: (resume: boolean) => void = freezeViewerTransport(paused.state);
    pauseViewerTransport(paused.state);
    pause(true);
    assert.equal(paused.state.snapshot.playing, false);
  });
});

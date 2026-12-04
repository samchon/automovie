import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

import { AutoMovieViewerInspectorPlayhead } from "../index";

describe("inspector playhead", (): void => {
  test("approaches its end at the playback rate and restarts at zero as a jump", (): void => {
    const playhead: AutoMovieViewerInspectorPlayhead = new AutoMovieViewerInspectorPlayhead();
    playhead.play();
    assert.equal(playhead.getSnapshot().playing, false);
    playhead.setDuration(2);
    playhead.seek(8);
    assert.equal(playhead.getSnapshot().seconds, 2);
    playhead.seek(-3);
    playhead.setRate(0.5);
    playhead.advance(1);
    assert.equal(playhead.getSnapshot().seconds, 0);
    playhead.play();
    playhead.advance(1);
    assert.deepEqual(playhead.getSnapshot(), {
      seconds: 0.5, durationSeconds: 2, playing: true, rate: 0.5, jump: 2,
    });
    playhead.advance(-1);
    assert.equal(playhead.getSnapshot().seconds, 0.5);
    playhead.advance(3);
    assert.equal(playhead.getSnapshot().seconds, 2);
    assert.equal(playhead.getSnapshot().playing, false);
    playhead.play();
    assert.deepEqual(playhead.getSnapshot(), {
      seconds: 0, durationSeconds: 2, playing: true, rate: 0.5, jump: 3,
    });
  });

  test("retains old snapshots and tells only subscribed listeners of actual changes", (): void => {
    const playhead: AutoMovieViewerInspectorPlayhead = new AutoMovieViewerInspectorPlayhead();
    const initial = playhead.getSnapshot();
    const seen: AutoMovieViewerInspectorPlayhead.ISnapshot[] = [];
    const unsubscribe = playhead.subscribe((): void => { seen.push(playhead.getSnapshot()); });
    playhead.setDuration(2);
    playhead.seek(0);
    playhead.pause();
    assert.throws(() => playhead.setRate(0), /rate.*positive/);
    assert.throws(() => playhead.setDuration(-1), /duration.*positive/);
    const current = playhead.getSnapshot();
    assert.deepEqual(seen, [current]);
    assert.equal(initial.durationSeconds, 0);
    assert.equal(current.durationSeconds, 2);
    assert.notEqual(current, initial);
    unsubscribe();
    playhead.seek(1);
    assert.equal(seen.length, 1);
  });
});

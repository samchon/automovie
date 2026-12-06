import type { IAutoMoviePlaybackEvent } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveCaptureCue } from "./resolveCaptureCue";

/** A cue played by an entry at a source second and a film second. */
function played(id: string, entry: number, time: number, globalTime: number): IAutoMoviePlaybackEvent {
  return {
    id,
    kind: "hit",
    source: "scriptedCue",
    time,
    actor: "hero",
    target: null,
    object: null,
    point: { x: 1, y: 2, z: 3 },
    actionIndex: null,
    reaction: null,
    entry,
    shot: `shot-${entry}`,
    shotTime: time,
    globalTime,
  };
}

/** A ten-second subject that plays "door" twice and "bell" once. */
const SUBJECT = {
  name: "s",
  durationSeconds: 10,
  playedCues: [played("door", 0, 1, 1), played("bell", 1, 0.5, 4.5), played("door", 2, 1, 8)],
};

describe("resolveCaptureCue", (): void => {
  test("selects the one played occurrence, or the one an entry names, as a copy", (): void => {
    const bell: Readonly<IAutoMoviePlaybackEvent> = resolveCaptureCue(SUBJECT, { id: "bell" });
    assert.deepEqual(bell, played("bell", 1, 0.5, 4.5));
    assert.notEqual(bell.point, SUBJECT.playedCues[1]?.point);
    assert.equal(resolveCaptureCue(SUBJECT, { id: "door", entry: 2 }).globalTime, 8);
  });

  test("refuses a cue the subject does not play, listing the occurrences of that id", (): void => {
    assert.throws(
      (): unknown => resolveCaptureCue(SUBJECT, { id: "gong" }),
      { message: 'Subject s has no played cue "gong".' },
    );
    assert.throws(
      (): unknown => resolveCaptureCue(SUBJECT, { id: "door", entry: 1 }),
      { message: 'Subject s has no played cue "door" at entry 1. Available: entry 0 at 1 s, entry 2 at 8 s.' },
    );
    assert.throws(
      (): unknown => resolveCaptureCue({ name: "bare", durationSeconds: 1 }, { id: "door" }),
      { message: 'Subject bare has no played cue "door".' },
    );
  });

  test("refuses an id played more than once without an entry", (): void => {
    assert.throws(
      (): unknown => resolveCaptureCue(SUBJECT, { id: "door" }),
      { message: 'Subject s plays cue "door" more than once: entry 0 at 1 s, entry 2 at 8 s. Supply entry to choose one occurrence.' },
    );
  });

  test("refuses a played clock off the subject or a source time unlike the shot's", (): void => {
    for (const event of [
      played("late", 0, 1, 10.5),
      played("early", 0, 1, -0.5),
      { ...played("moved", 0, 1, 2), shotTime: 1.5 },
    ])
      assert.throws(
        (): unknown => resolveCaptureCue({ name: "s", durationSeconds: 10, playedCues: [event] }, { id: event.id }),
        { message: `Subject s has invalid source timing for played cue "${event.id}".` },
      );
    // The subject's last second still lands on it.
    assert.equal(
      resolveCaptureCue({ name: "s", durationSeconds: 10, playedCues: [played("end", 0, 1, 10)] }, { id: "end" }).globalTime,
      10,
    );
  });
});

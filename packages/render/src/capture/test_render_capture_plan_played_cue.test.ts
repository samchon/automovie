import type {
  IAutoMovieCaptureSubject,
  IAutoMoviePlaybackEvent,
} from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * A source cue selects one played entry and its bounded native neighborhood.
 *
 * Scenarios:
 *
 * 1. A cue played by two entries without an entry lists both occurrences and
 *    refuses; an absent entry, a cue mixed with time keys and an entry without
 *    a cue refuse.
 * 2. Entry zero with radius one plans native frames five through seven and a
 *    separate continuous pose at the played output second.
 * 3. The pose cell carries the cue id, the on-grid frame keeps its legacy instant
 *    label, and the request formats back to its cue keys.
 * 4. The opening cue uses frame zero, while the terminal cue keeps its own pose
 *    after the last native frame. A cue just past that second refuses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names repeated source events, their played entry, the continuous pose and its native neighborhood.
 * @evidence contracts/development/testing.md#behavioral-verification Parses requests through the capture grammar, then checks the planner's ambiguity, retained event metadata, file addresses and legacy beat.
 * @evidence contracts/development/testing.md#independent-expectations At 24 Hz, frame six is exactly 0.25 s. A cue at 0.2500002 s shares its millisecond caption yet lies between native samples. Radius one gives frames five through seven, and the separate pose has no native frame.
 */
export function test_render_capture_plan_played_cue(): void {
  const source: IAutoMoviePlaybackEvent = {
    id: "seat.contact",
    kind: "attach",
    source: "scriptedCue",
    time: 0.5000004,
    shotTime: 0.5000004,
    actor: "actor",
    target: "partner",
    object: "cup",
    point: null,
    actionIndex: 0,
    reaction: null,
    shot: "seat-shot",
    entry: 0,
    globalTime: 0.2500002,
  };
  const subject: IAutoMovieCaptureSubject = {
    name: "seat",
    durationSeconds: 2.5,
    fps: 24,
    width: 128,
    height: 64,
    views: [],
    drawables: [],
    marks: [],
    instants: [{ seconds: 0.25, label: "legacy beat" }],
    playedCues: [
      source,
      { ...source, entry: 1, globalTime: 1.5000008 },
      { ...source, id: "seat.open", time: 0, shotTime: 0, globalTime: 0 },
      { ...source, id: "seat.close", entry: 1, globalTime: 2.5 },
      { ...source, id: "seat.late", entry: 1, globalTime: 2.5000002 },
    ],
  };
  function plan(query: string) {
    return AutoMovieRenderCapture.plan({
      request: AutoMovieRenderCapture.parsePlanRequest(
        new URLSearchParams(query),
      ),
      subject,
      cuts: [],
    });
  }
  assert.throws(
    () => plan("cue=seat.contact"),
    /entry 0 at 0\.2500002 s, entry 1 at 1\.5000008 s/u,
  );
  assert.throws(() => plan("cue=seat.contact&entry=2"), /no played cue/u);
  assert.throws(() => plan("cue=seat.contact&events=0.2"), /cue excludes/u);
  assert.throws(() => plan("entry=0"), /entry requires cue/u);

  const selected = plan("cue=seat.contact&entry=0&window=1");
  const cue: IAutoMoviePlaybackEvent | undefined = selected.playedCue;
  assert.notEqual(cue, source);
  TestValidator.equals(
    "selected occurrence identity",
    [cue?.id, cue?.entry, cue?.shot, cue?.actor, cue?.kind],
    [source.id, source.entry, source.shot, source.actor, source.kind],
  );
  TestValidator.predicate(
    "selected occurrence clocks",
    cue !== undefined &&
      nclose(cue.globalTime, source.globalTime, 1e-12) &&
      nclose(cue.shotTime, source.shotTime, 1e-12),
  );
  const window = selected.windows[0];
  TestValidator.equals(
    "native neighbourhood",
    [
      selected.windows.length,
      window?.kind,
      window?.frame,
      window?.first,
      window?.last,
      window?.clipped,
    ],
    [1, "event", 6, 5, 7, false],
  );
  TestValidator.predicate(
    "window keeps the played second",
    window !== undefined && nclose(window.seconds, source.globalTime, 1e-12),
  );
  TestValidator.equals(
    "frame addresses",
    selected.times.map(({ frame }) => frame),
    [5, 6, null, 7],
  );
  TestValidator.predicate(
    "frame and pose seconds",
    [5 / 24, 0.25, source.globalTime, 7 / 24].every(
      (seconds: number, k: number): boolean =>
        nclose(selected.times[k]!.seconds, seconds, 1e-12),
    ),
  );
  assert.equal(selected.cells[1]!.label, "legacy beat");
  assert.equal(selected.cells[2]!.label, "seat.contact");
  assert.match(selected.cells[2]!.name, /-pose-/u);
  assert.deepEqual(AutoMovieRenderCapture.formatPlanRequest(selected.request), [
    ["cue", "seat.contact"],
    ["entry", "0"],
    ["window", "1"],
  ]);

  const opening = plan("cue=seat.open&window=1");
  assert.deepEqual(
    opening.times.map(({ frame }) => frame),
    [0, 1],
  );
  assert.equal(opening.times[0]?.seconds, 0);
  assert.equal(opening.windows[0]?.clipped, true);

  const closing = plan("cue=seat.close&entry=1&window=1");
  assert.deepEqual(
    closing.times.map(({ frame }) => frame),
    [58, 59, null],
  );
  assert.equal(closing.windows[0]?.frame, 59);
  assert.equal(closing.windows[0]?.clipped, true);
  assert.equal(closing.times.at(-1)?.seconds, 2.5);
  assert.equal(closing.cells.at(-1)?.label, "seat.close");
  assert.match(closing.cells.at(-1)!.name, /-pose-/u);
  assert.throws(() => plan("cue=seat.late&entry=1"), /invalid source timing/u);
}

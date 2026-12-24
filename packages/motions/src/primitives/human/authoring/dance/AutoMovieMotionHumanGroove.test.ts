import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import {
  actingAt, actingBends, actingEvent, actingMoves, actingOrder, actingPast,
} from "../../../../executable/cases/feature/actingCase";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanGroove as Groove } from "./AutoMovieMotionHumanGroove";

test("a tempo clock opens and closes half a beat outside the beats and lasts exactly their number", () => {
  const { phases, windows, at, total, last } = Groove.clock({ bpm: 120, count: 4 });
  const shares = phases.map(({ length }) => {
    assert.ok(typeof length === "object" && length.type === "paced");
    assert.deepEqual(length.pace, { amount: 120, seconds: 60 });
    return length.amount as number;
  });
  assert.equal(shares.reduce((sum, share) => sum + share, 0), 4);
  assert.deepEqual(phases.map(({ name }) => name), [
    "upbeat", "beat.1", "beat.1.2", "beat.2", "beat.2.2", "beat.3", "beat.3.2", "beat.4",
  ]);
  assert.deepEqual(windows[0], { leave: "upbeat", time: "beat.1", close: "beat.1.2" });
  assert.deepEqual(windows[3], { leave: "beat.3.2", time: "beat.4", close: "end" });
  assert.equal(last, "end");
  assert.deepEqual([at(-1), at(0), at(3), at(total)], ["upbeat", "beat.1", "beat.2.2", "end"]);
  // A part outside the music is no instant of the clock.
  for (const part of [-2, total + 1])
    assert.ok(at(part) !== "end" && phases.every(({ name }) => name !== at(part)), `${part}`);
});

test("a groove sways, lifts the shoulders in turn and nods on its beats, for any body and by its energy", () => {
  for (const [body, energy] of [["m-average", 1], ["f-small", 0.5]] as const) {
    const clock = Groove.clock({ bpm: 80, count: 4 });
    const hips = (from: string, to: string, x: number, metres: number) => ({
      type: "travel" as const, point: { type: "joint" as const, bone: "hips" as const },
      from: actingEvent(from), to: actingEvent(to), along: { x, y: 0, z: 0 }, minimum: metres * energy * 0.75,
    });
    assert.deepEqual(playHumanOperand({
      name: `groove-${body}`, performers: [{ subject: "a", body }], phases: { phases: clock.phases },
      declare: () => Groove.over({
        beats: clock.windows, energy,
        moves: [
          { type: "sway", shift: 0.04, twist: 6 }, Groove.shoulders({ degrees: 8 }), Groove.nod({ degrees: 10, pattern: [1, 0] }),
          { type: "joints", angles: { chest: [10, 0, 0] }, pattern: [0, 1], snap: 0.1 },
          { type: "bounce", knee: 20, pitch: 0, pattern: [0, 0, 0, 1] },
        ],
      }),
      promises: [
        actingOrder("beat.1", "beat.2", "beat.3", "beat.4"),
        // Four beats of the tempo, half a beat ahead of the first and after the last.
        { type: "last", from: actingEvent("start"), to: actingEvent("end"), minimum: 3 - 1e-6, maximum: 3 + 1e-6 },
        hips("start", "beat.1", 1, 0.04), hips("beat.1", "beat.2", -1, 0.08), hips("beat.2", "beat.3", 1, 0.08),
        actingBends("leftShoulder", "abduction", "beat.1", 8 * energy), actingBends("leftShoulder", "abduction", "beat.2", 0),
        actingBends("rightShoulder", "abduction", "beat.2", 8 * energy),
        actingBends("head", "flexion", "beat.1", 10 * energy), actingBends("head", "flexion", "beat.2", 0),
        actingBends("head", "flexion", "beat.3", 10 * energy),
        // The left hip leads the way across to the right.
        actingPast("hipLeft", "ahead", "hipRight", actingAt("beat.1.2"), 0.005),
        // A snap has not begun on its beat and is still held on the one it skips.
        actingBends("chest", "flexion", "beat.2", 0), actingBends("chest", "flexion", "beat.3", 10 * energy),
        {
          type: "travel", measure: "height", point: { type: "joint", bone: "hips" },
          from: actingEvent("beat.3"), to: actingEvent("beat.4"), maximum: -0.002,
        },
        actingMoves("soleLeft", "start", "end", { maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE }),
      ],
    }), [], body);
  }
});

test("a move placed outside the music is refused", () => {
  const { phases, windows, at, total } = Groove.clock({ bpm: 80, count: 2 });
  const beats = [windows[0]!, { ...windows[1]!, close: at(total + 1) }];
  const nods = (windows: typeof beats) => playHumanOperand.refusals({
    name: "groove-outside", phases: { phases },
    declare: () => Groove.over({ beats: windows, moves: [Groove.nod({ degrees: 10 })] }),
  });
  assert.match(nods(beats)[0] ?? "played", / timing /);
  // The same nods on the clock's own beats play.
  assert.deepEqual(nods([...windows]), []);
});

test("an opening goes ahead of the music and keeps its own seconds", () => {
  const { phases, windows } = Groove.clock({ bpm: 100, count: 1, opening: 0.4 });
  assert.deepEqual(phases[0], { name: "opening", length: 0.4, fixed: true, event: false });
  assert.deepEqual(phases.map(({ name }) => name), ["opening", "upbeat", "beat.1"]);
  assert.deepEqual(windows, [{ leave: "upbeat", time: "beat.1", close: "end" }]);
});

test("a cue track places every beat on its own cue", () => {
  const { phases } = Groove.clock({
    bpm: 100, count: 2, parts: 4, lock: { of: "song", event: "beat", mode: "exact" }, release: 0.5,
  });
  const ends = phases.slice(0, -1).map(({ name, length }) => {
    assert.ok(typeof length === "object" && length.type === "beat");
    return [name, length.index, length.lead];
  });
  assert.deepEqual(ends, [
    ["opening", 0, 0.5], ["upbeat", 0, 0.25], ["upbeat.2", 0, 0],
    ["beat.1", 1, 0.75], ["beat.1.2", 1, 0.5], ["beat.1.3", 1, 0.25], ["beat.1.4", 1, 0],
    ["beat.2", 2, 0.75], ["beat.2.2", 2, 0.5],
  ]);
  assert.deepEqual(phases[phases.length - 1], { name: "release", length: 0.5, fixed: true });
});

test("a swing is gone at both ends of the music and crosses sides from beat to beat", () => {
  const { windows } = Groove.clock({ bpm: 100, count: 3 });
  const [first, turn, second] = Groove.over({
    beats: windows, energy: 0.5, moves: [{ type: "sway", shift: 0.04, twist: 6 }],
  });
  assert.ok(first?.type === "trunkLean" && second?.type === "trunkLean" && turn?.type === "trunkTurn");
  assert.deepEqual(first.props.toward, { type: "heading", azimuth: 90 });
  assert.deepEqual(second.props.toward, { type: "heading", azimuth: -90 });
  assert.deepEqual([first.props.start, first.props.end, first.props.peak], ["upbeat", "beat.2", 0.5]);
  assert.deepEqual([second.props.start, second.props.end], ["beat.1", "beat.3"]);
  assert.deepEqual([turn.props.start, turn.props.end], ["beat.1", "beat.2"]);
});

test("a pattern leaves beats out and a snap starts on the beat and holds to the next one", () => {
  const { windows } = Groove.clock({ bpm: 100, count: 4 });
  const pops = Groove.over({
    beats: windows, moves: [Groove.shoulders({ degrees: 10, pattern: [0, 1], snap: 0.08 })],
  });
  assert.equal(pops.length, 2);
  const [left, right] = pops;
  assert.ok(left?.type === "add" && right?.type === "add");
  assert.deepEqual([left.props.start, left.props.rise, left.props.end], ["beat.2", 0.08, "beat.4"]);
  assert.deepEqual(left.props.angles, { leftShoulder: [0, 10, 0] });
  assert.deepEqual(right.props.angles, { rightShoulder: [0, 10, 0] });
  assert.equal(right.props.end, "end");
});

test("both shoulders together and the nod keep one set of angles for every beat", () => {
  assert.deepEqual(Groove.shoulders({ degrees: 6, together: true }), {
    type: "joints", angles: { leftShoulder: [0, 6, 0], rightShoulder: [0, 6, 0] },
  });
  assert.deepEqual(Groove.nod({ degrees: 9, pattern: [1, 0] }), {
    type: "joints", angles: { head: [9, 0, 0] }, pattern: [1, 0],
  });
});

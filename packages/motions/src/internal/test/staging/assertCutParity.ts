import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieStagedSample } from "@automovie/interface";
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import type { IPlayedActs } from "./IPlayedActs";
import { assertActJoins } from "./assertActJoins";
import { assertJoined } from "./assertJoined";
import { assertNear } from "./assertNear";
import { distanceOf } from "./distanceOf";
import { withStageCompiler } from "./withStageCompiler";

/**
 * Compare two performances of one act. Calling it off keeps its public
 * moments and the history up to the cut. A contact still in force ends
 * there. A later one never starts, even when its planned beat survives.
 */
export function assertCutParity(
  whole: Required<IPlayedActs>,
  cut: Required<IPlayedActs>,
  id: string,
  second: number,
): void {
  const { planned, stopped } = assertHistory(whole, cut, id, second);

  for (const event of cut.motion.events) {
    if (event.relation < 0 || event.second < second) continue;
    assert.equal(event.second, second, "no later contact event");
    assert.equal(event.kind, "end", "only releases at cancellation");
    assert.deepEqual(event.statement, cut.motion.relations[event.relation]!.statement);
  }
  const prior = whole.motion.relations.filter(({ interval }) => interval.start < second);
  assert.equal(cut.motion.relations.length, prior.length, id + " contacts before cancellation");
  for (const [i, relation] of prior.entries()) {
    const actual = cut.motion.relations[i]!;
    const where = relation.statement.path.join("/");
    assert.deepEqual(actual.statement, relation.statement, where);
    assert.deepEqual(actual.a, relation.a, where);
    assert.deepEqual(actual.b, relation.b, where);
    assertNear(actual.interval.start, relation.interval.start, where + " starts", 0.001);
    assertNear(actual.interval.end, Math.min(second, relation.interval.end), where + " ends", 0.001);
    if (relation.interval.end > second) {
      const releases = cut.motion.events.filter((event) => event.kind === "end" && event.relation === i);
      assert.equal(releases.length, 1, where + " releases once");
      assert.equal(releases[0]!.second, second, where + " releases at cancellation");
      assert.deepEqual(releases[0]!.statement, relation.statement);
    }
  }

  // Addresses include pass indices. The relation numbers are local to each play.
  const active = (play: Required<IPlayedActs>, at: number, side: "left" | "right") =>
    Array.from(play.reader.read({ second: at, side }).relations, (i) => play.motion.relations[i]!.statement);
  for (const [i, event] of planned.entries()) {
    if (event.second >= second) continue;
    for (const side of ["left", "right"] as const)
      assert.deepEqual(active(cut, stopped[i]!.second, side), active(whole, event.second, side),
        `${id} contacts at ${event.second} from the ${side}`);
  }
  assert.deepEqual(active(cut, second, "left"), active(whole, second, "left"), id + " incoming contacts");
  assert.deepEqual(active(cut, second, "right"), [], id + " outgoing contacts");

  const incoming = replay(whole, second);
  const stoppedAt = replay(cut, second);
  assertMotion(whole, incoming.left, cut, stoppedAt.left);
  // Pure animator stops at the cut pose rather than coasting under inertia.
  assertPose(cut, stoppedAt.left, cut, stoppedAt.right);
}

export namespace assertCutParity {
  /** Repeat the interruption without the compiler entries of the preceding uncut play. */
  export function replayCut(play: () => Required<IPlayedActs>): Required<IPlayedActs> {
    const first = play();
    withStageCompiler.fresh(() => assertJoined.replay(first, play()));
    return first;
  }

  /**
   * Interrupt one moving act. Keep the history and contacts of the other acts in the staging.
   * The act calls off its own way and that of each listed child act beside it.
   */
  export function movingAct(
    whole: Required<IPlayedActs>,
    interrupted: Required<IPlayedActs>,
    id: string,
    body: string,
    part: string | null,
    next: string = "end",
    children: readonly string[] = [],
  ): void {
    const second = interrupted.second("cut");
    const index = interrupted.motion.bodies.findIndex((member) => member.id === body);
    const owned = ([act, member, part]: readonly string[]) =>
      act === id && (member === "way" || (member !== undefined && children.includes(member) && part === "way"));
    assertHistory(whole, interrupted, id, second, next, owned);
    const { left: incomingPose } = replay(whole, second);
    const { left, right } = replay(interrupted, second);
    const moving = left.bodies[index];
    assert.ok(moving?.type === "present" && moving.rates && moving.velocities);
    assert.ok(moving.rates.some((rate) => Math.abs(rate) > 0.001) ||
      moving.velocities.some((rate) => Math.abs(rate) > 0.001), id + " moves into the cut");
    assertActJoins(interrupted, body, part === null ? [null] : [null, part], ["cut"]);

    // The interruption releases only what this act calls off without teleporting the pose.
    assertMotion(whole, incomingPose, interrupted, left);
    assertPose(interrupted, left, interrupted, right);

    // A stance beside the way or another act can keep its own contacts.
    const active = (play: Required<IPlayedActs>, side: "left" | "right") =>
      Array.from(play.reader.read({ second, side }).relations, (i) => play.motion.relations[i]!.statement);
    const before = active(whole, "left");
    assert.deepEqual(active(interrupted, "left"), before, id + " incoming contacts");
    assert.deepEqual(active(interrupted, "right"), active(whole, "right").filter(({ path }) => !owned(path)), id + " continuing contacts");
    const expected = whole.motion.relations.filter(({ interval, statement }) => !owned(statement.path) || interval.start < second);
    assert.equal(interrupted.motion.relations.length, expected.length, id + " retained contacts");
    for (const [i, relation] of expected.entries()) {
      const actual = interrupted.motion.relations[i]!;
      const name = relation.statement.path.join("/");
      assert.deepEqual(actual.statement, relation.statement, name);
      assert.deepEqual(actual.a, relation.a, name);
      assert.deepEqual(actual.b, relation.b, name);
      assertNear(actual.interval.start, relation.interval.start, name + " begins", 0.001);
      const end = owned(relation.statement.path) ? Math.min(second, relation.interval.end) : relation.interval.end;
      assertNear(actual.interval.end, end, name + " ends", 0.001);
    }
    const releases = interrupted.motion.events.filter(({ statement, kind, second: at }) =>
      owned(statement.path) && kind !== "instant" && at >= second);
    for (const event of releases) {
      assert.equal(event.kind, "end");
      assert.equal(event.second, second);
    }
    const ended = releases.filter(({ relation }) => relation >= 0).map(({ relation }) => relation);
    const incoming = Array.from(left.relations)
      .filter((relation) => owned(interrupted.motion.relations[relation]!.statement.path));
    assert.deepEqual(ended.sort((a, b) => a - b), incoming.sort((a, b) => a - b), id + " each contact releases once");
  }

  /** A release without a successor or impact changes contacts without teleporting the pose. */
  export function release(play: Required<IPlayedActs>, second: number): void {
    const { motion, reader } = play;
    const before = reader.read({ second, side: "left", rates: true });
    const after = reader.read({ second, side: "right", rates: true });
    assertPose(play, before, play, after);
    assert.equal(after.relations.length, 0, "no contact remains after release");
    const ended = motion.events.filter((event) => event.relation >= 0 && event.second >= second);
    for (const event of ended) {
      assert.equal(event.kind, "end", "no contact starts after release");
      assert.equal(event.second, second, "no later contact event");
      assert.deepEqual(event.statement, motion.relations[event.relation]!.statement);
    }
    assert.deepEqual(ended.map(({ relation }) => relation).sort((a, b) => a - b),
      [...before.relations].sort((a, b) => a - b), "each incoming contact releases once");
  }
}

/** Compare planned clocks, including repeated passes, and the contacts before cancellation. */
function assertHistory(
  whole: Required<IPlayedActs>, cut: Required<IPlayedActs>, id: string, second: number, next: string = "end",
  cancelled?: (path: readonly string[]) => boolean,
) {
  assert.ok(whole.motion.interval.start < second && second < whole.motion.interval.end);
  assert.ok(cut.motion.interval.start < second && second < cut.motion.interval.end);
  assert.deepEqual(cut.motion.bodies.map(({ id }) => id), whole.motion.bodies.map(({ id }) => id));
  // A nested clock can repeat. Compare its address with all pass indices before reading the time.
  const moments = ({ motion }: IPlayedActs) => motion.instants.filter(({ statement }) => statement.path[0] === id);
  const beats = moments(whole);
  const retained = moments(cut);
  assert.deepEqual(retained.map(({ statement }) => statement), beats.map(({ statement }) => statement));
  for (const [i, { statement, second: at }] of beats.entries()) {
    const actual = retained[i]!.second;
    const path = statement.path.join("/");
    const where = `${path} pass ${statement.passes} planned moment`;
    if (at === null) assert.equal(actual, null, where);
    else if (at >= second && actual === null) continue;
    else {
      assert.ok(actual !== null, where);
      assertNear(actual, at, where, 0.001);
    }
    if (statement.path.length === 2 && actual !== null) assertNear(cut.second(path), whole.second(path), where, 0.001);
  }
  const events = ({ motion }: IPlayedActs) => motion.events.filter((event) =>
    event.statement.path[0] === id && (event.kind === "instant" || (event.second < second && event.relation >= 0)));
  // The schedule above retains every beat. A cancelled way emits no event at or after its cut.
  const planned = events(whole).filter((event) => {
    if (event.second < second) return true;
    if (cancelled?.(event.statement.path)) return false;
    if (event.kind === "instant") {
      const idx = beats.findIndex((beat) => isDeepStrictEqual(beat.statement, event.statement));
      if (idx >= 0 && retained[idx]!.second === null) return false;
    }
    return true;
  });
  const stopped = events(cut);
  for (const event of stopped)
    if (cancelled?.(event.statement.path))
      assert.ok(event.second < second, event.statement.path.join("/") + " fired after cancellation");
  // An open hold has an arrival but no end. Check the specific beat beyond the interruption.
  const target = id + "/" + next;
  assert.ok(beats.some((beat) => beat.statement.path.join("/") === target && beat.second !== null && beat.second > second), target);
  assert.equal(stopped.length, planned.length, id + " beat and contact events");
  for (const [i, event] of planned.entries()) {
    const actual = stopped[i]!;
    const where = event.statement.path.join("/") + " " + event.kind;
    assert.deepEqual(actual.statement, event.statement, where);
    assert.equal(actual.kind, event.kind, where);
    assert.deepEqual(actual.bodies, event.bodies, where);
    assertNear(actual.second, event.second, where, 0.001);
    if (event.kind === "instant") {
      const index = beats.findIndex((beat) => isDeepStrictEqual(beat.statement, event.statement));
      assert.ok(index >= 0, where);
      assert.equal(actual.second, retained[index]!.second, where + " cut clock");
      assert.equal(event.second, beats[index]!.second, where + " original clock");
      if (event.statement.path.length !== 2) continue;
      const name = event.statement.path.join("/");
      assert.equal(actual.second, cut.second(name), name + " cut event");
      assert.equal(event.second, whole.second(name), name + " original event");
    }
  }
  return { planned, stopped };
}

/** Replay both sides of every seam in reverse order, including the cut inside a moving span. */
function replay({ motion, reader }: Required<IPlayedActs>, second: number) {
  const times = new Set(motion.events.map((event) => event.second));
  for (const { interval } of motion.groups ?? []) {
    times.add(interval.start);
    times.add(interval.end);
  }
  times.add(second);
  const requests = [...times].sort((a, b) => a - b).flatMap((at) =>
    (["left", "right"] as const).map((side) => ({ second: at, side, rates: true })));
  const samples = requests.map((request) => reader.read(request));
  assert.deepEqual(reader.batch(requests.reverse()), [...samples].reverse(), "reversed reads across the cut");
  const index = samples.findIndex((sample) => sample.second === second);
  assert.ok(index >= 0 && samples[index]!.side === "left" && samples[index + 1]?.side === "right");
  return { left: samples[index]!, right: samples[index + 1]! };
}

/** Compare world poses and joint values without requiring post-cut inertial coasting. */
function assertPose(
  reference: Required<IPlayedActs>, before: IAutoMovieStagedSample,
  play: Required<IPlayedActs>, after: IAutoMovieStagedSample,
): void {
  assert.equal(after.second, before.second);
  for (const [index, { id, rig }] of reference.motion.bodies.entries()) {
    const where = `${id} at ${after.second} from the ${after.side}`;
    const a = before.bodies[index], b = after.bodies[index];
    assert.ok(a?.type === "present", where);
    assert.ok(b?.type === "present", where);
    const initial = reference.pose(id, before), actual = play.pose(id, after);
    for (const link of rig.links) {
      const from = initial(link.id), to = actual(link.id);
      assertNear(distanceOf(from.position, to.position), 0, `${where} ${link.id} position`);
      assertNear(AutoMovieGeometryQuaternion.angle(from.rotation, to.rotation), 0, `${where} ${link.id} rotation`, Math.PI / 360);
    }
    for (const [i, { of, motion }] of rig.coordinates.entries()) {
      const tolerance = motion === "turn" ? 0.5 : 0.001;
      assertNear(b.values[i]!, a.values[i]!, `${where} ${of} coordinate`, tolerance);
    }
  }
}

/** Compare world motion as well as the joint values and rates that carry it forward. */
function assertMotion(
  reference: Required<IPlayedActs>, before: IAutoMovieStagedSample,
  play: Required<IPlayedActs>, after: IAutoMovieStagedSample,
): void {
  assert.equal(after.second, before.second);
  for (const [index, { id, rig }] of reference.motion.bodies.entries()) {
    const where = `${id} at ${after.second} from the ${after.side}`;
    const a = before.bodies[index], b = after.bodies[index];
    assert.ok(a?.type === "present" && a.rates && a.velocities, where);
    assert.ok(b?.type === "present" && b.rates && b.velocities, where);
    assert.equal(a.velocities.length, 6 * rig.links.length, where);
    assert.equal(b.velocities.length, a.velocities.length, where);
    const initial = reference.pose(id, before), actual = play.pose(id, after);
    for (const link of rig.links) {
      const from = initial(link.id), to = actual(link.id);
      assertNear(distanceOf(from.position, to.position), 0, `${where} ${link.id} position`);
      assertNear(AutoMovieGeometryQuaternion.angle(from.rotation, to.rotation), 0, `${where} ${link.id} rotation`, Math.PI / 360);
    }
    for (const [i, { of, motion }] of rig.coordinates.entries()) {
      const tolerance = motion === "turn" ? 0.5 : 0.001;
      assertNear(b.values[i]!, a.values[i]!, `${where} ${of} coordinate`, tolerance);
      assertNear(b.rates[i]!, a.rates[i]!, `${where} ${of} rate`, tolerance);
    }
    for (const [i, speed] of a.velocities.entries())
      assertNear(b.velocities[i]!, speed, `${where} velocity ${i}`, i % 6 < 3 ? 0.001 : 0.5);
  }
}

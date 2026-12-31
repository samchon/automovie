import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieStagedInstant, IAutoMovieStagedSample } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";
import { assertNear } from "./assertNear";
import { distanceOf } from "./distanceOf";

/** Parts keep their pose between beats. Pass the instant itself for names repeated in a cycle. */
export function assertJoined(
  play: Required<IPlayedActs>,
  body: string,
  parts: readonly (string | null)[],
  moments: readonly (string | IAutoMovieStagedInstant)[],
): void {
  const index = play.motion.bodies.findIndex(({ id }) => id === body);
  assert.ok(index >= 0, body);
  for (const beat of moments) {
    const moment = typeof beat === "string" ? beat : beat.statement.path.join("/");
    const at = typeof beat === "string" ? play.second(beat) : beat.second;
    assert.ok(at !== null, moment);
    const events = play.motion.events.filter((event) => event.second === at);
    const instants = events.filter(({ kind, statement }) => kind === "instant" && statement.path.join("/") === moment);
    assert.ok(instants.length > 0, moment);
    if (typeof beat !== "string")
      assert.ok(instants.some(({ statement }) => statement.passes.length === beat.statement.passes.length &&
        statement.passes.every((pass, i) => pass === beat.statement.passes[i])), `${moment} pass ${beat.statement.passes}`);
    const left = play.reader.read({ second: at, side: "left", rates: true });
    const right = play.reader.read({ second: at, side: "right", rates: true });
    const before = play.pose(body, left);
    const after = play.pose(body, right);
    for (const part of parts) {
      const a = before(part), b = after(part);
      assertNear(distanceOf(a.position, b.position), 0, `${part ?? "the root"} goes on at ${moment}`);
      assertNear(AutoMovieGeometryQuaternion.angle(a.rotation, b.rotation), 0, `${part ?? "the root"} turns at ${moment}`, Math.PI / 360);
    }
    const a = left.bodies[index], b = right.bodies[index];
    assert.ok(a?.type === "present" && a.velocities && a.rates);
    assert.ok(b?.type === "present" && b.velocities && b.rates);
    // A contact or impact can change rates. An impact also goes on through what holds across it. Away from such events they must join.
    const changed = events.some(({ kind, bodies, relation }) =>
      (kind === "impact" || kind === "change" || relation >= 0) && bodies.includes(index)) ||
      hitThrough(play, events.filter(({ kind }) => kind === "impact").flatMap(({ bodies }) => Array.from(bodies)), left, right).has(index);
    if (changed) {
      for (const rates of [a.velocities, b.velocities, a.rates, b.rates])
        assert.ok(rates.every(Number.isFinite), `${body} rates at ${moment}`);
    } else {
      for (const [i, rate] of a.velocities.entries())
        assertNear(b.velocities[i]!, rate, `${body} velocity ${i} at ${moment}`, i % 6 < 3 ? 0.001 : 0.5);
      for (const [i, rate] of a.rates.entries()) {
        const { motion } = play.motion.bodies[index]!.rig.coordinates[i]!;
        assertNear(b.rates[i]!, rate, `${body} rate ${i} at ${moment}`, motion === "slide" || motion === "channel" ? 0.001 : 0.5);
      }
    }
    for (const sample of [left, right]) checkRelations(play, sample);
  }
}

/** The bodies that an impact meets, and those that a contact joins to one of them on both of its sides. */
function hitThrough({ motion }: IPlayedActs, met: readonly number[], left: IAutoMovieStagedSample, right: IAutoMovieStagedSample): ReadonlySet<number> {
  const hit = new Set(met);
  const after = new Set(right.relations);
  const joins = Array.from(left.relations).filter((number) => after.has(number)).flatMap((number) => {
    const { a, b } = motion.relations[number]!;
    return a.type === "fixed" && b.type === "fixed" && a.body >= 0 && b.body >= 0 ? [[a.body, b.body] as const] : [];
  });
  for (let size = -1; size !== hit.size;) {
    size = hit.size;
    for (const pair of joins) if (pair.some((body) => hit.has(body))) for (const body of pair) hit.add(body);
  }
  return hit;
}

/** Check active relations from their own intervals, including the closed side at either end of playback. */
function checkRelations({ motion }: IPlayedActs, sample: IAutoMovieStagedSample): void {
  const { second } = sample;
  const fromLeft = second === motion.interval.end || (second !== motion.interval.start && sample.side === "left");
  const expected: number[] = [];
  for (const [number, { interval: { start, end } }] of motion.relations.entries()) {
    if (fromLeft ? start < second && second <= end : start <= second && second < end)
      expected.push(number);
  }
  assert.deepEqual(Array.from(sample.relations), expected, `contacts at ${second} from the ${sample.side}`);
}

export namespace assertJoined {
  /** Compare each side with the same side of an independent play, even at a deliberate change of speed. */
  export function replay(first: Required<IPlayedActs>, next: Required<IPlayedActs>): void {
    assert.deepEqual(next.motion.events, first.motion.events, "event order, participants and contacts");
    assert.deepEqual(next.motion.instants, first.motion.instants, "declared moments and passes");
    assert.deepEqual(next.motion.groups, first.motion.groups, "group intervals and cycle passes");
    assert.deepEqual(next.motion.bodies.map(({ id }) => id), first.motion.bodies.map(({ id }) => id), "body order");
    const joins = new Set(first.motion.events.map(({ second }) => second));
    for (const { interval } of first.motion.groups ?? []) {
      joins.add(interval.start);
      joins.add(interval.end);
    }
    for (const second of joins) for (const side of ["left", "right"] as const) {
      const ask = { second, side, rates: true };
      const a = first.reader.read(ask), b = next.reader.read(ask);
      checkRelations(first, a);
      assert.deepEqual(b.relations, a.relations);
      assert.equal(b.bodies.length, a.bodies.length);
      for (const [i, body] of a.bodies.entries()) {
        const other = b.bodies[i];
        const where = `${first.motion.bodies[i]!.id} at ${second} from the ${side}`;
        assert.equal(other?.type, body.type, where);
        if (body.type === "absent") continue;
        assert.ok(other?.type === "present" && body.velocities && body.rates, where);
        assert.ok(body.velocities.every(Number.isFinite) && body.rates.every(Number.isFinite), where);
        assert.deepEqual(other.frames, body.frames, where);
        assert.deepEqual(other.values, body.values, where);
        assert.deepEqual(other.velocities, body.velocities, where);
        assert.deepEqual(other.rates, body.rates, where);
      }
    }
  }
}

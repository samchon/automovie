import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";
import type { IAutoMovieResolvedLink, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPlayedActs } from "./IPlayedActs";

/**
 * Check each declared surface against a sphere fixed in their common holder.
 * Work in that frame so motion shared by the sphere and every digit cancels.
 */
export function checkGripGap(
  { motion, reader }: Required<IPlayedActs>,
  body: string,
  parts: readonly string[],
  sphere: string,
): ReadonlyMap<string, number> {
  const actor = motion.bodies.findIndex(({ id }) => id === body);
  const target = motion.bodies.findIndex(({ id }) => id === sphere);
  const hand = motion.bodies[actor]!;
  const ball = motion.bodies[target]!;
  assert.ok(!hand.parted?.length && !ball.parted?.length);
  assert.equal(ball.rig.links.length, 1);
  const [shape, ...extra] = ball.rig.rig.links[0]!.solids;
  assert.ok(shape?.kind === "sphere" && extra.length === 0);
  assert.deepEqual(shape.transform.position, { x: 0, y: 0, z: 0 });
  const centre = AutoMovieGeometrySeparationOperations.prepareSeparationCore(shape);
  const cuts = new Set([motion.interval.start, motion.interval.end]);
  const holder = ball.placements[0]!;
  assert.ok(holder.type === "held" && holder.body === actor, JSON.stringify(holder));
  // Check the reach independently of the collision cores. In these grips
  // the chain and the sphere centre stay within a hand span of the wrist.
  // The longest chain measures (100 + 45 + 28 + 20) mm at unit scale, plus
  // the 30 mm lateral offset. At 1.1 scale this is still within 0.25 m.
  const span = 0.25;
  let offset = 0;
  for (const placement of ball.placements) {
    assert.ok(placement.type === "held" && placement.body === actor && placement.link === holder.link);
    const place = motion.curves[placement.place]!;
    assert.equal(AutoMovieGeometryCubicPieceOperations.stagedCurveVaries(place, 0), false);
    const c = place.coefficients;
    offset = Math.max(offset, length(c[0]!, c[4]!, c[8]!));
    assert.ok(offset <= span);
    cuts.add(placement.interval.start);
    cuts.add(placement.interval.end);
  }
  const checked = new Set<IAutoMovieStagedCurve>();
  const surfaces = parts.flatMap((part) => {
    const link = hand.rig.links.findIndex(({ id }) => id === part);
    const { solids } = hand.rig.rig.links.find(({ id }) => id === part)!;
    assert.ok(solids.length > 0 && link >= 0, part);
    return solids.map((solid) => {
      assert.ok(solid.kind !== "mesh" && solid.kind !== "terrain");
      const core = AutoMovieGeometrySeparationOperations.prepareSeparationCore(solid);
      const turns: { curve: IAutoMovieStagedCurve; radius: number }[] = [];
      // Every point of the solid is inside the prepared sphere. Walking up
      // the chain adds each joint displacement by the triangle inequality.
      let radius = up(length(core.centre[0]!, core.centre[1]!, core.centre[2]!) + core.reach);
      for (let i: number = link; i !== holder.link;) {
        assert.ok(i > 0, `${part} does not descend from the sphere's holder`);
        const joint: IAutoMovieResolvedLink = hand.rig.links[i]!;
        for (let c: number = joint.first; c < joint.first + joint.count; ++c) {
          assert.equal(hand.rig.coordinates[c]!.unit, "deg");
          const index = hand.coordinates[c]!;
          if (index < 0) continue;
          const curve = motion.curves[index]!;
          assert.ok(curve.kind === "scalar" && !curve.repeats);
          if (!checked.has(curve)) {
            for (const t of curve.times) cuts.add(t);
            checkRates(curve);
            checked.add(curve);
          }
          turns.push({ curve, radius });
        }
        const { x, y, z } = hand.rig.rig.joints![joint.joint]!.frame.position;
        radius = up(radius + length(x, y, z));
        i = joint.parent;
      }
      assert.ok(radius > 0 && radius <= span, JSON.stringify({ part, radius, span }));
      // A point within radius of the wrist is at most radius + offset
      // from the ball's centre. The surface is one ball radius closer.
      const farthest = up(up(radius + offset) - shape.radius);
      return { part, link, core, turns, farthest };
    });
  });
  assert.ok(surfaces.length > 0);
  const work = AutoMovieGeometrySeparationOperations.createSeparationWorkspace([centre, ...surfaces.map(({ core }) => core)]);
  const out = AutoMovieGeometrySeparationOperations.createSeparation();
  const read = (second: number, side: "left" | "right", due: readonly number[]) => {
    const { bodies } = reader.read({ second, side });
    const a = bodies[actor];
    const b = bodies[target];
    assert.ok(a?.type === "present" && b?.type === "present");
    const gaps = new Float64Array(surfaces.length);
    for (const index of due) {
      const { core, link, part, farthest } = surfaces[index]!;
      assert.ok(AutoMovieGeometrySeparationOperations.separateCores(core, a.frames, 7 * link, centre, b.frames, 0, Infinity, work, out));
      assert.ok(out.distance >= 0 && out.distance <= farthest, JSON.stringify({ part, second, side, distance: out.distance, farthest }));
      gaps[index] = out.distance;
    }
    return gaps;
  };
  const check = (a: number, b: number, left: Float64Array, right: Float64Array, due: readonly number[]): void => {
    const open = due.filter((index) => {
      let speed = 0;
      for (const { curve, radius } of surfaces[index]!.turns) {
        const { piece, outside } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, a, "right");
        if (outside) continue;
        const rate = boundRate(curve, piece, a, b);
        const width = curve.times[piece + 1]! - curve.times[piece]!;
        assert.ok(rate >= 0 && rate * width <= 9 * 360);
        if (rate > 0) speed = up(speed + up(radius * up(rate * up(Math.PI / 180))));
      }
      return checkGripGap.needsSample(left[index]!, right[index]!, speed, b - a);
    });
    if (!open.length) return;
    const mid = a + (b - a) / 2;
    assert.ok(mid > a && mid < b, `Unresolved interval ${JSON.stringify({ a, b, parts: open.map((i) => surfaces[i]!.part) })}`);
    const middle = read(mid, "right", open);
    check(a, mid, left, middle, open);
    check(mid, b, middle, right, open);
  };
  const all = [...surfaces.keys()];
  const times = [...cuts].filter((t) => t >= motion.interval.start && t <= motion.interval.end).sort((a, b) => a - b);
  const closing = new Map<string, number>();
  for (let i = 1; i < times.length; ++i) {
    const a = times[i - 1]!;
    const b = times[i]!;
    const left = read(a, "right", all);
    const right = read(b, "left", all);
    check(a, b, left, right, all);
    if (b === motion.interval.end) {
      for (const [index, { part }] of surfaces.entries())
        closing.set(part, Math.min(closing.get(part) ?? Infinity, right[index]!));
    }
  }
  return closing;
}

export namespace checkGripGap {
  /**
   * For two nonnegative endpoint gaps, a penetration needs more travel
   * than their sum. A stationary pair keeps even an exact tangent.
   */
  export function needsSample(left: number, right: number, speed: number, seconds: number): boolean {
    return speed !== 0 && -up(-(left + right)) < up(speed * up(seconds));
  }
}

/**
 * Finger axes stay within a turn. For a cubic over that range, Markov's
 * polynomial inequality bounds speed times duration by 3 squared times
 * the range. Check the derivative hull independently of the local bound.
 */
function checkRates({ times, coefficients }: IAutoMovieStagedCurve): void {
  for (let i = 0; i + 1 < times.length; ++i) {
    const width = times[i + 1]! - times[i]!;
    const hull = AutoMovieGeometryCubicPieceOperations.cubicHullBounds(coefficients, 4 * i, up(width));
    assert.ok(hull.max - hull.min <= 360 && hull.maxAbsRate * width <= 9 * 360);
  }
}

/** Enclose the quadratic rate on a subinterval of one cubic, including its interior extremum. */
function boundRate(curve: IAutoMovieStagedCurve, piece: number, a: number, b: number): number {
  const { times, coefficients } = curve;
  const c1 = coefficients[4 * piece + 1]!;
  const c2 = coefficients[4 * piece + 2]!;
  const c3 = coefficients[4 * piece + 3]!;
  if (c2 === 0 && c3 === 0) return Math.abs(c1);
  const lo = Math.max(0, -up(times[piece]! - a));
  const hi = up(b - times[piece]!);
  // All local times are nonnegative. Bound each signed derivative term
  // on this bracket, once for the rate and once for its negative.
  const bound = (sign: number): number => {
    const u = sign * c2 > 0 ? hi : lo;
    const v = sign * c3 > 0 ? hi : lo;
    return up(up(sign * c1 + up(2 * sign * c2 * u)) + up(up(up(3 * sign * c3) * v) * v));
  };
  return Math.max(bound(1), bound(-1));
}

function length(x: number, y: number, z: number): number {
  return up(Math.sqrt(up(up(up(x * x) + up(y * y)) + up(z * z))));
}

/** One relative binary64 spacing covers rounding in either direction. */
function up(value: number): number {
  return value + Math.max(Number.MIN_VALUE, Math.abs(value) * Number.EPSILON);
}

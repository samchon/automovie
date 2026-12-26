import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";
import type { IAutoMovieResolvedLink, IAutoMovieStagedCurve, IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";

/**
 * Check each declared surface against a sphere fixed in their common holder.
 * Work in that frame so motion shared by the sphere and every digit cancels.
 */
export function checkGripGap(
  motion: IAutoMovieStagedMotion,
  body: string,
  parts: readonly string[],
  sphere: string,
): void {
  const actor = motion.bodies.findIndex(({ id }) => id === body);
  const target = motion.bodies.findIndex(({ id }) => id === sphere);
  const hand = motion.bodies[actor]!;
  const ball = motion.bodies[target]!;
  assert.ok(!hand.parted?.length && !ball.parted?.length);
  assert.equal(ball.rig.links.length, 1);
  const [shape, ...extra] = ball.rig.rig.links[0]!.solids;
  assert.ok(shape?.kind === "sphere" && extra.length === 0);
  assert.deepEqual(shape.transform.position, { x: 0, y: 0, z: 0 });
  const centre = Separation.prepareSeparationCore(shape);
  const cuts = new Set([motion.interval.start, motion.interval.end]);
  const holder = ball.placements[0]!;
  assert.ok(holder.type === "held" && holder.body === actor, JSON.stringify(holder));
  for (const placement of ball.placements) {
    assert.ok(placement.type === "held" && placement.body === actor && placement.link === holder.link);
    assert.equal(Cubic.stagedCurveVaries(motion.curves[placement.place]!, 0), false);
    cuts.add(placement.interval.start);
    cuts.add(placement.interval.end);
  }
  const surfaces = parts.flatMap((part) => {
    const link = hand.rig.links.findIndex(({ id }) => id === part);
    const { solids } = hand.rig.rig.links.find(({ id }) => id === part)!;
    assert.ok(solids.length > 0 && link >= 0, part);
    return solids.map((solid) => {
      assert.ok(solid.kind !== "mesh" && solid.kind !== "terrain");
      const core = Separation.prepareSeparationCore(solid);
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
          for (const t of curve.times) cuts.add(t);
          turns.push({ curve, radius });
        }
        const { x, y, z } = hand.rig.rig.joints![joint.joint]!.frame.position;
        radius = up(radius + length(x, y, z));
        i = joint.parent;
      }
      return { part, link, core, turns };
    });
  });
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success && surfaces.length > 0);
  const work = Separation.createSeparationWorkspace([centre, ...surfaces.map(({ core }) => core)]);
  const out = Separation.createSeparation();
  const read = (second: number, side: "left" | "right", due: readonly number[]) => {
    const { bodies } = player.value.read({ second, side });
    const a = bodies[actor];
    const b = bodies[target];
    assert.ok(a?.type === "present" && b?.type === "present");
    const gaps = new Float64Array(surfaces.length);
    for (const index of due) {
      const { core, link, part } = surfaces[index]!;
      assert.ok(Separation.separateCores(core, a.frames, 7 * link, centre, b.frames, 0, Infinity, work, out));
      assert.ok(out.distance >= 0 && out.distance < Infinity, JSON.stringify({ part, second, side, distance: out.distance }));
      gaps[index] = out.distance;
    }
    return gaps;
  };
  const check = (a: number, b: number, left: Float64Array, right: Float64Array, due: readonly number[]): void => {
    const open = due.filter((index) => {
      let speed = 0;
      for (const { curve, radius } of surfaces[index]!.turns) {
        const rate = boundRate(curve, a, b);
        assert.ok(Number.isFinite(rate) && Number.isFinite(radius));
        if (rate > 0) speed = up(speed + up(radius * up(rate * up(Math.PI / 180))));
      }
      // A negative gap would require more travel than both endpoint
      // distances together. A stationary pair keeps its measured gap.
      const room = -up(-(left[index]! + right[index]!));
      return speed !== 0 && room < up(speed * up(b - a));
    });
    if (!open.length) return;
    const mid = a + (b - a) / 2;
    assert.ok(mid > a && mid < b, JSON.stringify({ a, b, parts: open.map((i) => surfaces[i]!.part) }));
    const middle = read(mid, "right", open);
    check(a, mid, left, middle, open);
    check(mid, b, middle, right, open);
  };
  const all = [...surfaces.keys()];
  const times = [...cuts].filter((t) => t >= motion.interval.start && t <= motion.interval.end).sort((a, b) => a - b);
  for (let i = 1; i < times.length; ++i) {
    const a = times[i - 1]!;
    const b = times[i]!;
    check(a, b, read(a, "right", all), read(b, "left", all), all);
  }
}

/** Enclose the quadratic rate on a subinterval of one cubic, including its interior extremum. */
function boundRate(curve: IAutoMovieStagedCurve, a: number, b: number): number {
  const { times, coefficients } = curve;
  const { piece, outside } = Cubic.locateCurvePiece(times, a, "right");
  if (outside) return 0;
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

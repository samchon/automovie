import type { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { SDK_MISS } from "./SDK_MISS.ts";
import { SDK_STAGE_TOLERANCE } from "./SDK_STAGE_TOLERANCE.ts";
import { digest } from "./digest.ts";
import { playbackTimes } from "./playbackTimes.ts";
import { verifySeekOrder } from "./verifySeekOrder.ts";

/** Compare sided poses, including rates, and measure the planted material in the fixed floor frame. */
export function readWalk(
  motion: IAutoMovieStagedMotion,
  read: (at: { second: number; side: "left" | "right"; rates: true }) => IAutoMovieStagedSample,
  rigid: typeof AutoMovieGeometryRigidTransform,
  seed: number,
  edited: boolean,
) {
  const { interval: { end }, relations, instants } = motion;
  const knots = new Set<number>([0, end]);
  for (const { times } of motion.curves)
    for (const t of times) if (t >= 0 && t <= end) knots.add(t);
  for (const { second } of instants) if (second !== null) knots.add(second);
  for (const { interval } of relations) {
    knots.add(interval.start);
    knots.add(interval.end);
  }
  const sorted = [...knots].sort((a, b) => a - b);
  const frames = playbackTimes(end, 60);
  const sampled = new Set(frames);
  const times = [...new Set([...frames, ...sorted, ...sorted.slice(1).map((t, i) => (t + sorted[i]!) / 2)])]
    .sort((a, b) => a - b);
  const misses: string[] = [];
  if (frames.length !== 172 || Math.abs(end - 2.85) > SDK_STAGE_TOLERANCE.time)
    misses.push("playback clock");
  const actors = motion.bodies.flatMap(({ id, rig }, index) => {
    if (!id.startsWith("person-")) return [];
    const goal = edited && id === "person-" + (motion.bodies.length - 2) ? 1.3 : 1.25;
    const knees = rig.coordinates.flatMap(({ of, axis }, i) =>
      /LowerLeg$/u.test(of) && axis === "flexion" ? [i] : []);
    const beats = instants.filter(({ statement: { path } }) => path.length === 2 && path[0] === id + "Walks");
    for (const [name, expected] of [["off1", 0.35], ["land4", 2.429], ["stands", 2.729]] as const) {
      const t = beats.find(({ statement }) => statement.path[1] === name)?.second;
      if (t === null || t === undefined || Math.abs(t - expected) > SDK_STAGE_TOLERANCE.time) misses.push(id + " " + name);
    }
    const contacts = relations.flatMap((relation, index) =>
      relation.statement.path[0] === id + "Walks" ? [{ ...relation, index }] : []);
    if (contacts.length !== 9) misses.push(id + " contact count");
    const tracks = contacts.map(({ statement, index, interval: { start, end } }) => {
      const name = statement.path.at(-1)!;
      const part = [
        "leftSole", "rightSole", "rightToePads", "leftSole", "leftToePads",
        "rightSole", "rightToePads", "leftSole", "rightSole",
      ][Number(name.slice("touch".length))]!;
      const site = rig.rig.sites?.find((s) => s.id === part);
      assert(site?.on.type === "link" && site.surface.type === "patch");
      const { on } = site;
      const link = rig.links.findIndex((l) => l.id === on.id);
      assert(link >= 0);
      const points = site.surface.outline.map(({ x, z }) => ({ x, y: 0, z }));
      const history = points.map(() => [] as IAutoMovieVector3[]);
      const result = { name, part, start, end, reads: 0, gap: 0, penetration: 0, slip: 0, originGap: 0, wrongSide: 0, tilt: 0 };
      function observe(sample: IAutoMovieStagedSample, values: Float64Array) {
        const { second, side } = sample;
        const active = side === "left" ? start < second && second <= end : start <= second && second < end;
        if (second > 0 && second < motion.interval.end && active !== sample.relations.includes(index)) ++result.wrongSide;
        if (!active) return;
        const i = 7 * link;
        const frame = rigid.prepareCompose({
          position: { x: values[i]!, y: values[i + 1]!, z: values[i + 2]! },
          rotation: { x: values[i + 3]!, y: values[i + 4]!, z: values[i + 5]!, w: values[i + 6]! },
        })(on.frame);
        ++result.reads;
        const { x, z } = frame.rotation;
        result.tilt = Math.max(result.tilt, 2 * Math.acos(Math.min(1, Math.hypot(x, z))) * 180 / Math.PI);
        result.originGap = Math.max(result.originGap, Math.abs(frame.position.y));
        const place = rigid.preparePoint(frame);
        for (const [j, point] of points.entries()) {
          const p = place(point);
          result.gap = Math.max(result.gap, p.y);
          result.penetration = Math.max(result.penetration, -p.y);
          for (const prior of history[j]!)
            result.slip = Math.max(result.slip, Math.hypot(p.x - prior.x, p.z - prior.z));
          history[j]!.push(p);
        }
      }
      return { observe, result };
    });
    return [{ id, index, knees, goal, tracks, maxKneeRate: 0, rootJump: 0, finish: 0, poses: [] as string[] }];
  });
  const answers: string[] = [];
  for (const second of times) {
    const left = read({ second, side: "left", rates: true });
    const right = read({ second, side: "right", rates: true });
    for (const actor of actors) {
      const a = left.bodies[actor.index], b = right.bodies[actor.index];
      assert(a?.type === "present" && b?.type === "present");
      actor.rootJump = Math.max(actor.rootJump, Math.hypot(...[0, 1, 2].map((k) => a.frames[k]! - b.frames[k]!)));
      if (second === end)
        actor.finish = Math.hypot(a.frames[0]! - Number(actor.id.slice(7)) * 1.5, a.frames[2]! - actor.goal);
      for (const [sample, side] of [[a, left], [b, right]] as const) {
        assert(sample.rates);
        for (const i of actor.knees) actor.maxKneeRate = Math.max(actor.maxKneeRate, Math.abs(sample.rates[i]!));
        for (const track of actor.tracks) track.observe(side, sample.frames);
        if (sampled.has(second)) actor.poses.push(digest(sample));
      }
    }
    answers.push(digest([left, right]));
  }
  const metrics = actors.map(({ id, knees, maxKneeRate, rootJump, finish, tracks, poses }) => {
    if (!knees.length || !Number.isFinite(maxKneeRate) || !(rootJump <= SDK_STAGE_TOLERANCE.distance) ||
      !(finish <= SDK_MISS)) misses.push(id + " knees, root or finish");
    for (const { result: r } of tracks) {
      if (!(r.tilt <= SDK_STAGE_TOLERANCE.angle + (r.part.endsWith("Sole") ? 0 : 10))) misses.push(id + " " + r.name + " tilt");
      if (!r.reads || r.wrongSide || !(r.originGap <= SDK_STAGE_TOLERANCE.distance)) misses.push(id + " " + r.name + " origin");
      // A toe can pivot. Keep its corner excursions separate from a flat plant.
      if (r.part.endsWith("Sole") && !(Math.max(r.gap, r.penetration, r.slip) <= SDK_STAGE_TOLERANCE.distance))
        misses.push(id + " " + r.name + " patch");
    }
    return { id, maxKneeRate, rootJump, finish, poses: digest(poses), contacts: tracks.map(({ result }) => result) };
  });
  const seeks = verifySeekOrder((second) => digest((["left", "right"] as const)
    .map((side) => read({ second, side, rates: true }))), end, [...knots], seed);
  return { metrics, misses, frames: frames.length, times: times.length, hash: digest([times, answers, seeks]) };
}

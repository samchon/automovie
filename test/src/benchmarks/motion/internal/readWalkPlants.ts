import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { SDK_MISS } from "./SDK_MISS.ts";
import { digest } from "./digest.ts";
import { measureWalkPatch } from "./measureWalkPatch.ts";
import { playbackTimes } from "./playbackTimes.ts";

/** Inspect both sides of a closing walk. Goals belong to body ids, independent of submission order. */
export function readWalkPlants(
  motion: IAutoMovieStagedMotion,
  read: (at: { second: number; side: "left" | "right"; rates: true }) => IAutoMovieStagedSample,
  goals: readonly { id: string; x: number; z: number }[],
  collect?: (id: string, local: Float64Array) => void,
) {
  const { end } = motion.interval;
  const knots = new Set<number>([0, end]);
  for (const { times } of motion.curves)
    for (const t of times) if (t >= 0 && t <= end) knots.add(t);
  for (const { second } of motion.instants)
    if (second !== null && second >= 0 && second <= end) knots.add(second);
  for (const { interval } of motion.relations) {
    knots.add(interval.start);
    knots.add(interval.end);
  }
  const sorted = [...knots].sort((a, b) => a - b);
  const grid = new Set(playbackTimes(end, 60));
  const times = [...new Set([...grid, ...sorted, ...sorted.slice(1).map((t, i) => (t + sorted[i]!) / 2)])]
    .sort((a, b) => a - b);
  const actors = goals.map(({ id, x, z }) => {
    const index = motion.bodies.findIndex((body) => body.id === id);
    const body = motion.bodies[index];
    assert(body);
    const knees = body.rig.coordinates.flatMap(({ of, axis }, i) =>
      /LowerLeg$/u.test(of) && axis === "flexion" ? [i] : []);
    const group = id + "Walks";
    const stands = motion.instants.find(({ statement: { path } }) =>
      path[0] === group && path.at(-1) === "stands")?.second;
    assert(stands !== undefined && stands !== null);
    const plants = motion.relations.flatMap(({ statement: { path }, a, b, interval }, relation) => {
      if (path[0] !== group) return [];
      assert(a.type === "fixed" && b.type === "fixed" && b.body === index);
      const foot = siteOf(motion, b);
      const floor = siteOf(motion, a);
      assert(foot.surface.type === "patch");
      const { outline } = foot.surface;
      const samples: Array<Parameters<typeof measureWalkPatch>[1][number]> = [];
      let wrongSide = 0;
      function observe(sample: IAutoMovieStagedSample) {
        const { second, side } = sample;
        const { start, end: to } = interval;
        const active = side === "left" ? start < second && second <= to : start <= second && second < to;
        const present = sample.relations.includes(relation);
        if (second > 0 && second < end && active !== present) ++wrongSide;
        if (active && present)
          samples.push({ second, side, foot: foot.read(sample), support: floor.read(sample) });
      }
      return [{ observe, result: () => ({
        name: path.at(-1), part: foot.id, interval, wrongSide,
        measurement: samples.length ? measureWalkPatch(outline, samples) : null,
      }) }];
    });
    const poses: string[] = [];
    const finish: { second: number; side: string; dx: number; dz: number; error: number; missed: boolean }[] = [];
    let knee: { second: number; side: string; coordinate: number; rate: number } | null = null;
    function observe(sample: IAutoMovieStagedSample) {
      const { second, side } = sample;
      const actor = sample.bodies[index];
      assert(actor?.type === "present" && actor.rates);
      for (const coordinate of knees) {
        const rate = actor.rates[coordinate]!;
        assert(Number.isFinite(rate));
        if (!knee || Math.abs(rate) > Math.abs(knee.rate)) knee = { second, side, coordinate, rate };
      }
      const { frames } = actor;
      if (second === stands || second === end) {
        const dx = frames[0]! - x;
        const dz = frames[2]! - z;
        const error = Math.hypot(dx, dz);
        finish.push({ second, side, dx, dz, error, missed: error > SDK_MISS });
      }
      if (grid.has(second)) {
        const local = frames.slice();
        for (let i = 0; i < local.length; i += 7) local[i] = local[i]! - x;
        collect?.(id, local);
        poses.push(digest([second, side, local, actor.values, actor.rates, actor.velocities]));
      }
      for (const plant of plants) plant.observe(sample);
    }
    function result() {
      const from = finish.find((f) => f.second === stands && f.side === "right")!;
      const to = finish.find((f) => f.second === end && f.side === "left")!;
      return {
        id, poses: digest(poses), knee, finish, drift: { x: to.dx - from.dx, z: to.dz - from.dz },
        plants: plants.map((plant) => plant.result()),
      };
    }
    return { observe, result };
  });
  for (const second of times)
    for (const side of ["left", "right"] as const) {
      const sample = read({ second, side, rates: true });
      for (const actor of actors) actor.observe(sample);
    }
  return { times: times.length, actors: actors.map((actor) => actor.result()) };
}

/** Recover the material site before the relation's facing or footprint offsets. */
function siteOf(motion: IAutoMovieStagedMotion, ref: IAutoMovieResolvedFrameFixed) {
  const site = motion.bodies[ref.body]?.rig.rig.sites?.[ref.site];
  assert(site?.on.type === "link");
  const { frame } = site.on;
  return { id: site.id, surface: site.surface, read(sample: IAutoMovieStagedSample) {
    const body = sample.bodies[ref.body];
    assert(body?.type === "present" && body.velocities);
    const { frames, velocities } = body;
    const p = 7 * ref.link;
    const v = 6 * ref.link;
    const position = { x: frames[p]!, y: frames[p + 1]!, z: frames[p + 2]! };
    const rotation = { x: frames[p + 3]!, y: frames[p + 4]!, z: frames[p + 5]!, w: frames[p + 6]! };
    const linear = { x: velocities[v]!, y: velocities[v + 1]!, z: velocities[v + 2]! };
    const angular = AutoMovieGeometryVector3.scale({
      x: velocities[v + 3]!, y: velocities[v + 4]!, z: velocities[v + 5]!,
    }, Math.PI / 180);
    return {
      frame: AutoMovieGeometryRigidTransform.prepareCompose({ position, rotation })(frame),
      velocity: (point: IAutoMovieVector3) =>
        AutoMovieGeometryVector3.add(linear, AutoMovieGeometryVector3.cross(angular, AutoMovieGeometryVector3.subtract(point, position))),
    };
  } };
}

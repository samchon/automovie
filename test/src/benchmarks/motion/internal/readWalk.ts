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

/** Duration of the 4-step flat walk in {@link createCast}: 4 * 0.55 s + 0.3 s settle. */
const PHASE_WALK_DURATION = 2.5;
const PHASE_WALK_STEP = PHASE_WALK_DURATION / 4.4;
const PHASE_WALK_INSTANTS = [
  ["begin", 0],
  ["off1", 0.2 * PHASE_WALK_STEP],
  ["mid1", 0.6 * PHASE_WALK_STEP],
  ["land1", 1.0 * PHASE_WALK_STEP],
  ["off2", 1.2 * PHASE_WALK_STEP],
  ["mid2", 1.6 * PHASE_WALK_STEP],
  ["land2", 2.0 * PHASE_WALK_STEP],
  ["off3", 2.2 * PHASE_WALK_STEP],
  ["mid3", 2.6 * PHASE_WALK_STEP],
  ["land3", 3.0 * PHASE_WALK_STEP],
  ["off4", 3.2 * PHASE_WALK_STEP],
  ["mid4", 3.6 * PHASE_WALK_STEP],
  ["land4", 4.0 * PHASE_WALK_STEP],
  ["settled", PHASE_WALK_DURATION],
  ["end", PHASE_WALK_DURATION],
] as const;

const PHASE_WALK_STANCES = [
  { name: "stance0", part: "leftSole", start: "begin", end: "off1", beats: ["begin", "off1"] },
  { name: "stance1", part: "rightSole", start: "begin", end: "off2", beats: ["begin", "off1", "mid1", "land1", "off2"] },
  { name: "stance2", part: "leftSole", start: "land1", end: "off3", beats: ["land1", "off2", "mid2", "land2", "off3"] },
  { name: "stance3", part: "rightSole", start: "land2", end: "off4", beats: ["land2", "off3", "mid3", "land3", "off4"] },
  { name: "stance4", part: "leftSole", start: "land3", end: null, beats: ["land3", "off4", "mid4", "land4", "settled", "end"] },
  { name: "stance5", part: "rightSole", start: "land4", end: null, beats: ["land4", "settled", "end"] },
] as const;

const PHASE_WALK_SWINGS = [
  { name: "mid1", part: "leftSole" },
  { name: "mid2", part: "rightSole" },
  { name: "mid3", part: "leftSole" },
  { name: "mid4", part: "rightSole" },
] as const;

/** Maximum sole height excursion between authored phasePose knots and maximum sole tilt during stance. */
const PHASE_STANCE_MAX_ORIGIN_GAP = 0.01;
const PHASE_STANCE_MAX_TILT = 10;
/** Minimum swing sole height at passing midpoints (authored lift is 0.08 m or 0.10 m on mark edit). */
const PHASE_SWING_MIN_LIFT = 0.05;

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
  const union = new Set(frames);
  for (const t of sorted) union.add(t);
  for (let i = 1; i < sorted.length; ++i) union.add((sorted[i]! + sorted[i - 1]!) / 2);
  const times = [...union].sort((a, b) => a - b);
  const misses: string[] = [];
  if (frames.length !== 172 || Math.abs(end - 2.85) > SDK_STAGE_TOLERANCE.time)
    misses.push("playback clock");
  const actors = motion.bodies.flatMap(({ id, rig }, index) => {
    if (!id.startsWith("person-")) return [];
    const goal = edited && id === "person-" + (motion.bodies.length - 2) ? 1.3 : 1.25;
    const knees = rig.coordinates.flatMap(({ of, axis }, i) =>
      /LowerLeg$/u.test(of) && axis === "flexion" ? [i] : []);
    const beats = instants.filter(({ statement: { path } }) => path.length === 2 && path[0] === id + "Walks");
    const contacts = relations.flatMap((relation, relIndex) =>
      relation.statement.path[0] === id + "Walks" ? [{ ...relation, index: relIndex }] : []);
    const isPhaseWalk = contacts.length === 0;
    const soleSite = (part: string) => {
      const site = rig.rig.sites?.find((s) => s.id === part);
      assert(site?.on.type === "link" && site.surface.type === "patch");
      const link = rig.links.findIndex((l) => l.id === site.on.id);
      assert(link >= 0);
      return { on: site.on, link, points: site.surface.outline.map(({ x, z }) => ({ x, y: 0, z })) };
    };
    const readSiteFrame = (site: ReturnType<typeof soleSite>, values: Float64Array) => {
      const i = 7 * site.link;
      return rigid.prepareCompose({
        position: { x: values[i]!, y: values[i + 1]!, z: values[i + 2]! },
        rotation: { x: values[i + 3]!, y: values[i + 4]!, z: values[i + 5]!, w: values[i + 6]! },
      })(site.on.frame);
    };
    const makeTrack = (
      name: string,
      part: string,
      start: number,
      stop: number,
      relationIndex: number | null,
      beatSeconds: readonly number[],
    ) => {
      const site = soleSite(part);
      const history = site.points.map(() => [] as IAutoMovieVector3[]);
      const result = { name, part, start, end: stop, reads: 0, gap: 0, penetration: 0, slip: 0, originGap: 0, wrongSide: 0, tilt: 0 };
      let beatOriginGap = 0;
      let beatReads = 0;
      function observe(sample: IAutoMovieStagedSample, values: Float64Array) {
        const { second, side } = sample;
        const active = side === "left" ? start < second && second <= stop : start <= second && second < stop;
        if (relationIndex !== null && second > 0 && second < motion.interval.end &&
          active !== sample.relations.includes(relationIndex)) ++result.wrongSide;
        if (!active) return;
        const frame = readSiteFrame(site, values);
        ++result.reads;
        const { x, z } = frame.rotation;
        result.tilt = Math.max(result.tilt, 2 * Math.acos(Math.min(1, Math.hypot(x, z))) * 180 / Math.PI);
        const absY = Math.abs(frame.position.y);
        result.originGap = Math.max(result.originGap, absY);
        if (beatSeconds.some((t) => Math.abs(t - second) <= 1e-12)) {
          ++beatReads;
          beatOriginGap = Math.max(beatOriginGap, absY);
        }
        const place = rigid.preparePoint(frame);
        for (const [j, point] of site.points.entries()) {
          const p = place(point);
          result.gap = Math.max(result.gap, p.y);
          result.penetration = Math.max(result.penetration, -p.y);
          history[j]!.push(p);
        }
      }
      return { observe, result, history, beatOriginGap: () => ({ beatOriginGap, beatReads }) };
    };

    const tracks: ReturnType<typeof makeTrack>[] = [];
    const swings: { name: string; at: number; site: ReturnType<typeof soleSite>; lift: number | null }[] = [];
    let startSoleSite: ReturnType<typeof soleSite> | null = null;
    if (isPhaseWalk) {
      const beatTimes = new Map<string, number>();
      for (const [name, expected] of PHASE_WALK_INSTANTS) {
        const t = beats.find(({ statement }) => statement.path[1] === name)?.second;
        if (t === null || t === undefined || Math.abs(t - expected) > SDK_STAGE_TOLERANCE.time)
          misses.push(id + " " + name);
        else beatTimes.set(name, t);
      }
      if (rig.rig.sites?.some((s) => s.id === "leftSole")) startSoleSite = soleSite("leftSole");
      for (const stance of PHASE_WALK_STANCES) {
        const startTime = beatTimes.get(stance.start);
        const endTime = stance.end === null ? end : beatTimes.get(stance.end);
        if (startTime === undefined || endTime === undefined || !(endTime > startTime)) continue;
        const beatSeconds = stance.beats.flatMap((name) => {
          const t = beatTimes.get(name);
          return t === undefined ? [] : [t];
        });
        tracks.push(makeTrack(stance.name, stance.part, startTime, endTime, null, beatSeconds));
      }
      for (const swing of PHASE_WALK_SWINGS) {
        const at = beatTimes.get(swing.name);
        if (at === undefined) continue;
        swings.push({ name: swing.name, at, site: soleSite(swing.part), lift: null });
      }
    } else {
      for (const [name, expected] of [["off1", 0.35], ["land4", 2.429], ["stands", 2.729]] as const) {
        const t = beats.find(({ statement }) => statement.path[1] === name)?.second;
        if (t === null || t === undefined || Math.abs(t - expected) > SDK_STAGE_TOLERANCE.time) misses.push(id + " " + name);
      }
      if (contacts.length !== 9) misses.push(id + " contact count");
      for (const { statement, index: relIndex, interval: { start, end: stop } } of contacts) {
        const name = statement.path.at(-1)!;
        const part = [
          "leftSole", "rightSole", "rightToePads", "leftSole", "leftToePads",
          "rightSole", "rightToePads", "leftSole", "rightSole",
        ][Number(name.slice("touch".length))]!;
        tracks.push(makeTrack(name, part, start, stop, relIndex, []));
      }
    }
    return [{
      id, index, knees, goal, isPhaseWalk, tracks, swings, startSoleSite, readSiteFrame,
      startRoot: null as [number, number, number] | null,
      startSoleError: null as number | null,
      maxKneeRate: 0, rootJump: 0, finish: 0, poses: [] as string[],
      kneePeak: null as { second: number; side: IAutoMovieStagedSample["side"]; joint: string; rate: number } | null,
      rootPeak: null as { second: number; left: number[]; right: number[] } | null,
    }];
  });
  const answers: string[] = [];
  for (const second of times) {
    const left = read({ second, side: "left", rates: true });
    const right = read({ second, side: "right", rates: true });
    for (const actor of actors) {
      const a = left.bodies[actor.index], b = right.bodies[actor.index];
      assert(a?.type === "present" && b?.type === "present");
      // Keep the first witness of each maximum, including a nonfinite reading.
      const jump = Math.max(actor.rootJump, Math.hypot(...[0, 1, 2].map((k) => a.frames[k]! - b.frames[k]!)));
      if (!actor.rootPeak || !Object.is(jump, actor.rootJump))
        actor.rootPeak = {
          second, left: [a.frames[0]!, a.frames[1]!, a.frames[2]!],
          right: [b.frames[0]!, b.frames[1]!, b.frames[2]!],
        };
      actor.rootJump = jump;
      if (second === 0) {
        actor.startRoot = [b.frames[0]!, b.frames[1]!, b.frames[2]!];
        if (actor.isPhaseWalk && actor.startSoleSite !== null) {
          const sole = actor.readSiteFrame(actor.startSoleSite, b.frames).position;
          const expectedX = Number(actor.id.slice(7)) * 1.5 + 0.1;
          actor.startSoleError = Math.hypot(sole.x - expectedX, sole.y, sole.z - 0.04);
        }
      }
      if (second === end) {
        actor.finish = actor.isPhaseWalk && actor.startRoot !== null
          ? Math.hypot(a.frames[0]! - actor.startRoot[0], (a.frames[2]! - actor.startRoot[2]) - actor.goal)
          : Math.hypot(a.frames[0]! - Number(actor.id.slice(7)) * 1.5, a.frames[2]! - actor.goal);
      }
      for (const swing of actor.swings) {
        if (Math.abs(second - swing.at) <= 1e-12) {
          const y = actor.readSiteFrame(swing.site, b.frames).position.y;
          swing.lift = swing.lift === null ? y : Math.min(swing.lift, y);
        }
      }
      for (const [sample, side] of [[a, left], [b, right]] as const) {
        assert(sample.rates);
        for (const i of actor.knees) {
          const rate = sample.rates[i]!;
          const maximum = Math.max(actor.maxKneeRate, Math.abs(rate));
          if (!actor.kneePeak || !Object.is(maximum, actor.maxKneeRate))
            actor.kneePeak = { second, side: side.side, joint: motion.bodies[actor.index]!.rig.coordinates[i]!.of, rate };
          actor.maxKneeRate = maximum;
        }
        for (const track of actor.tracks) track.observe(side, sample.frames);
        if (sampled.has(second)) actor.poses.push(digest(sample));
      }
    }
    answers.push(digest([left, right]));
  }
  const metrics = actors.map(({ id, knees, isPhaseWalk, startSoleError, maxKneeRate, kneePeak, rootJump, rootPeak, finish, tracks, swings, poses }) => {
    if (!knees.length || !Number.isFinite(maxKneeRate) || !(rootJump <= SDK_STAGE_TOLERANCE.distance) ||
      !(finish <= SDK_MISS)) misses.push(id + " knees, root or finish");
    if (isPhaseWalk && (startSoleError === null || !(startSoleError <= SDK_STAGE_TOLERANCE.distance)))
      misses.push(id + " start");
    for (const track of tracks) {
      const { result: r, history } = track;
      for (const path of history) r.slip = maximumSlip(path, r.slip);
      history.length = 0;
      if (isPhaseWalk) {
        const { beatOriginGap, beatReads } = track.beatOriginGap();
        if (!(r.tilt <= PHASE_STANCE_MAX_TILT)) misses.push(id + " " + r.name + " tilt");
        if (!r.reads || !beatReads || !(beatOriginGap <= SDK_MISS) || !(r.originGap <= PHASE_STANCE_MAX_ORIGIN_GAP))
          misses.push(id + " " + r.name + " origin");
      } else {
        if (!(r.tilt <= SDK_STAGE_TOLERANCE.angle + (r.part.endsWith("Sole") ? 0 : 10))) misses.push(id + " " + r.name + " tilt");
        if (!r.reads || r.wrongSide || !(r.originGap <= SDK_STAGE_TOLERANCE.distance)) misses.push(id + " " + r.name + " origin");
        // A toe can pivot. Keep its corner excursions separate from a flat plant.
        if (r.part.endsWith("Sole") && !(Math.max(r.gap, r.penetration, r.slip) <= SDK_STAGE_TOLERANCE.distance))
          misses.push(id + " " + r.name + " patch");
      }
    }
    for (const swing of swings) {
      if (swing.lift === null || !(swing.lift >= PHASE_SWING_MIN_LIFT))
        misses.push(id + " " + swing.name + " lift");
    }
    return { id, maxKneeRate, kneePeak, rootJump, rootPeak, finish, poses: digest(poses), contacts: tracks.map(({ result }) => result) };
  });
  const seeks = verifySeekOrder((second) => digest((["left", "right"] as const)
    .map((side) => read({ second, side, rates: true }))), end, sorted, seed);
  return { metrics, misses, frames: frames.length, times: times.length, hash: digest([times, answers, seeks]) };
}

interface ISpan {
  begin: number;
  end: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  children?: [ISpan, ISpan];
}

/**
 * Keep the two-coordinate rounding of the Node walk audit, including when
 * squaring the coordinates directly would overflow or lose a subnormal.
 *
 * @reference [V8](https://github.com/nodejs/node/blob/v24.18.0/deps/v8/src/builtins/math.tq#L388-L403)
 *   scales by the larger magnitude before taking the length.
 */
function distance(x: number, z: number): number {
  const a = Math.abs(x), b = Math.abs(z);
  // An overflowing difference determines the norm before normalization.
  if (a === Infinity || b === Infinity) return Infinity;
  const scale = Math.max(a, b);
  if (scale === 0) return 0;
  const ratio = Math.min(a, b) / scale;
  return scale * Math.sqrt(1 + ratio * ratio);
}

/**
 * Enclose consecutive observations of one material corner. Visit the opposite
 * ends first so a drifting foot establishes a lower bound early. A self pair
 * partitions into two triangles and one rectangle of distinct sample pairs.
 *
 * @reference [SciPy](https://github.com/scipy/scipy/blob/main/scipy/spatial/ckdtree/src/query_pairs.cxx)
 *   descends pairs of boxes and avoids duplicate pairs in a self query.
 */
function maximumSlip(path: readonly IAutoMovieVector3[], best: number): number {
  if (path.length < 2) return best;
  function span(begin: number, end: number): ISpan {
    if (end - begin > 8) {
      const middle = Math.floor((begin + end) / 2);
      const a = span(begin, middle), b = span(middle, end);
      return {
        begin, end, children: [a, b],
        minX: Math.min(a.minX, b.minX), maxX: Math.max(a.maxX, b.maxX),
        minZ: Math.min(a.minZ, b.minZ), maxZ: Math.max(a.maxZ, b.maxZ),
      };
    }
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = begin; i < end; ++i) {
      const { x, z } = path[i]!;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    return { begin, end, minX, maxX, minZ, maxZ };
  }
  function visit(a: ISpan, b: ISpan): void {
    const x = Math.max(a.maxX - b.minX, b.maxX - a.minX);
    const z = Math.max(a.maxZ - b.minZ, b.maxZ - a.minZ);
    if (x === 0 && z === 0) return;
    // Rounded subtraction is monotone. For a normal scale, division, squaring,
    // addition, square root and rescaling cost under four epsilons per norm.
    // Pad both norms and leave ties, subnormal scales and unordered bounds open.
    if (Math.max(x, z) >= Number.MIN_VALUE / Number.EPSILON &&
      distance(x, z) * (1 + 8 * Number.EPSILON) < best) return;
    if (a === b && a.children) {
      const [left, right] = a.children;
      visit(left, right);
      visit(left, left);
      visit(right, right);
    } else if (a.children && a.end - a.begin >= b.end - b.begin) {
      visit(a.children[0], b);
      visit(a.children[1], b);
    } else if (b.children) {
      visit(a, b.children[1]);
      visit(a, b.children[0]);
    } else {
      for (let i = b.begin; i < b.end; ++i) {
        const p = path[i]!;
        for (let j = a.begin; j < Math.min(i, a.end); ++j) {
          const q = path[j]!;
          best = Math.max(best, distance(p.x - q.x, p.z - q.z));
        }
      }
    }
  }
  const root = span(0, path.length);
  visit(root, root);
  return best;
}

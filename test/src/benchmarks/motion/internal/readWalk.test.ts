import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieStagedMotion, IAutoMovieStagedSample, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readWalk } from "./readWalk.ts";

const outline = [{ x: 0, z: 0 }, { x: -0.0005, z: 0 }, { x: 0, z: 0.0005 }];
const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** Exercise the full audit and count accesses to the actual transformed material points. */
function audit(size: number, position: (index: number) => [number, number], rates?: (index: number) => number[]) {
  const knots = Array.from({ length: size + 1 }, (_, i) => i / 60);
  const end = knots[size]!;
  const motion = {
    interval: { start: 0, end },
    instants: [],
    curves: [{ times: knots }, { times: [...knots].reverse() }],
    relations: [{ interval: { start: 0, end }, statement: { path: ["person-0Walks", "touch7"] } }],
    bodies: [{
      id: "person-0",
      rig: {
        coordinates: rates ? ["leftLowerLeg", "rightLowerLeg"].map((of) => ({ of, axis: "flexion" })) : [],
        links: [{ id: "foot" }],
        rig: { sites: [{ id: "leftSole", on: { type: "link", id: "foot", frame }, surface: { type: "patch", outline } }] },
      },
    }],
  } as unknown as IAutoMovieStagedMotion;
  let accesses = 0;
  const corners = outline.map(() => [] as IAutoMovieVector3[]);
  const rigid = {
    ...AutoMovieGeometryRigidTransform,
    preparePoint(transform: Parameters<typeof AutoMovieGeometryRigidTransform.preparePoint>[0]) {
      const place = AutoMovieGeometryRigidTransform.preparePoint(transform);
      let corner = 0;
      return (point: IAutoMovieVector3) => {
        const p = place(point);
        corners[corner++]!.push(p);
        return { get x() { ++accesses; return p.x; }, y: p.y, get z() { ++accesses; return p.z; } };
      };
    },
  };
  const reads: number[] = [];
  const result = readWalk(motion, ({ second, side }) => {
    const index = Math.round(120 * second) * 2 + Number(side === "right");
    reads.push(index);
    const [x, z] = position(index);
    const frames = Float64Array.of(x, 0, z, 1, 0, 0, 0);
    return { second, side, bodies: [{ type: "present", frames, rates: rates?.(index) ?? [] }], relations: [0] } as unknown as IAutoMovieStagedSample;
  }, rigid, 307, false);

  const track = result.metrics[0]!.contacts[0]!;
  assert.deepEqual([result.times, result.frames, track.reads, track.wrongSide], [2 * size + 1, size + 1, 4 * size, 0]);
  assert.deepEqual(reads.slice(0, 2 * result.times), Array.from({ length: 2 * result.times }, (_, i) => i));
  assert.equal(reads.length, 2 * result.times + 8 * knots.length);
  let expected = 0;
  let pairs = 0;
  for (const path of corners) {
    assert.equal(path.length, track.reads);
    for (const [i, p] of path.entries())
      for (let j = 0; j < i; ++j) {
        const q = path[j]!;
        ++pairs;
        const dx = p.x - q.x, dz = p.z - q.z;
        // An overflowing difference dominates the original two-axis norm.
        if (Math.abs(dx) === Infinity || Math.abs(dz) === Infinity) {
          expected = Math.max(expected, Infinity);
          continue;
        }
        const scale = Math.max(Math.abs(dx), Math.abs(dz)) || 1;
        const x = dx / scale, z = dz / scale;
        expected = Math.max(expected, scale * Math.sqrt(x * x + z * z));
      }
  }
  assert.equal(track.slip, expected);
  assert.deepEqual(result.misses, [
    "playback clock", "person-0 off1", "person-0 land4", "person-0 stands",
    "person-0 contact count", "person-0 knees, root or finish",
    ...(expected <= 0.001 ? [] : ["person-0 touch7 patch"]),
  ]);
  return { accesses, brute: 4 * pairs, track, actor: result.metrics[0]! };
}

test("walk audit locates the first signed knee peak separately from the sided root jump", () => {
  const { actor } = audit(16, (i) => [i === 12 || i === 20 ? 0.25 : 0, 0],
    (i) => [i === 10 ? 42 : 0, i === 5 ? -42 : 0]);
  assert.equal(actor.maxKneeRate, 42);
  assert.deepEqual(actor.kneePeak, { second: 1 / 60, side: "right", joint: "rightLowerLeg", rate: -42 });
  assert.equal(actor.rootJump, 0.25);
  assert.deepEqual(actor.rootPeak, { second: 3 / 60, left: [0.25, 0, 0], right: [0, 0, 0] });
});

test.each([32, 64])("walk audit bounds corner visits over %i intervals", (size) => {
  const { accesses, brute, track } = audit(size, (i) => [i / 4096, -i / 8192]);
  const limit = 8 * track.reads * outline.length;
  assert(brute > limit);
  assert(accesses <= limit, `${accesses} coordinate reads exceed ${limit}`);
});

test("walk audit keeps sided ties, extrema and the exact slip limit", () => {
  const ulp = Number.EPSILON / 1024;
  for (const distance of [0, 0.001 - ulp, 0.001, 0.001 + ulp]) {
    const { track } = audit(16, (i) => [i === 12 || i === 39 ? distance : 0, 0]);
    assert.equal(track.slip, distance);
  }
  audit(16, (i) => [i % 2 ? -0 : 0, i % 5 === 0 ? Number.MIN_VALUE : 0]);
  audit(16, (i) => [i % 3 === 0 ? 1e300 : -1e300, i % 7 === 0 ? 1e300 : 0]);
  audit(16, (i) => [i === 28 ? NaN : 0, 0]);
  audit(16, (i) => [i === 12 ? Infinity : 0, 0]);
  audit(16, (i) => [i === 25 || i === 49 ? Infinity : 0, 0]);
  audit(16, (i) => [i % 4 < 2 ? 1 : -1, i % 2 ? 1 : -1]);
  audit(16, (i) => [(i * 37) % 79 / 19, (i * i) % 53 / 17]);
  audit(16, (i) => [i === 2 ? 1 : i === 59 ? 1 + Number.EPSILON : 0, i % 3 * 1e-10]);
});

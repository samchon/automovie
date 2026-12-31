import {
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometryTransform,
  type IAutoMovieGeometryModelSweep,
} from "@automovie/geometry";
import type {
  IAutoMovieModelSweepSample,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsModelSweep } from "./AutoMoviePhysicsModelSweep";

test("a slider shares its start and contact placements across simultaneous sphere hits", () => {
  const rest: IAutoMovieTransform = AutoMovieGeometryTransform.identity();
  const sphere = (id: string, x: number): IAutoMoviePhysicalShape => ({
    id, kind: "sphere", radius: 0.5, material: "wood",
    transform: { position: { x, y: 0, z: 0 }, rotation: rest.rotation },
  });
  const moving: IAutoMoviePhysicalShape = sphere("moving", 0);
  const core: AutoMovieGeometrySeparationOperations.ISeparationCore = AutoMovieGeometrySeparationOperations.prepareSeparationCore(moving);
  const start = { slide: [0] };
  const end = { slide: [8] };
  const reads: number[] = [];
  let pieces: number = 0;
  let poses: number = 0;
  const geometry: IAutoMovieGeometryModelSweep = {
    parts: [{ id: "moving" }],
    joints: [{
      id: "slide", kind: "slider", parent: null, rest, parts: ["moving"],
      axes: [{ unit: "m", channel: "slide", range: [0, 8], direction: { x: 1, y: 0, z: 0 } }],
    }],
    links: { moving: "slide" }, forms: [], drives: [], solids: { moving: [moving] },
    start, end, obstacles: [],
    pieces: () => {
      ++pieces;
      return [{ phase: 0, state: start }, { phase: 1, state: end }];
    },
    pose: (state) => {
      ++poses;
      const x: number = state.slide![0]!;
      return {
        joint: () => ({ ...rest, translation: { x, y: 0, z: 0 } }),
        shapes: () => [sphere("moving", x)],
        cores: () => {
          reads.push(x);
          return [{ core, place: Float64Array.of(x, 0, 0, 0, 0, 0, 1) }];
        },
      };
    },
    tell: (_kind, _segments, reason) => assert.fail(reason),
  };
  assert.deepEqual(AutoMoviePhysicsModelSweep.read(geometry), { type: "sweep", phase: null, part: null });
  assert.equal(pieces, 0);
  assert.equal(poses, 0);
  assert.equal(reads.length, 0);

  // Centres are two metres apart at both the start and midpoint.
  // The first touch is after one metre of the eight-metre stroke.
  const hit: IAutoMovieModelSweepSample = { type: "sweep", phase: 0.125, part: "moving" };
  for (const count of [2, 4]) {
    const obstacles = Array.from({ length: count }, (_, i) => {
      const solid: IAutoMoviePhysicalShape = sphere(String(i), 2);
      return { solid, box: AutoMovieGeometrySeparationOperations.sweepEnclosure(solid) };
    });
    reads.length = 0;
    pieces = 0;
    poses = 0;
    assert.deepEqual(AutoMoviePhysicsModelSweep.read({ ...geometry, obstacles }), hit);
    assert.equal(pieces, 1);
    assert.equal(poses, 2);
    assert.deepEqual(reads, [0, 1]);
    reads.length = 0;
    poses = 0;
    for (const obstacle of obstacles)
      assert.deepEqual(AutoMoviePhysicsModelSweep.read({ ...geometry, obstacles: [obstacle] }), hit);
    assert.equal(reads.length, 2 * count);
    assert.equal(poses, 2 * count);

    // This slider returns to zero. Its speed is at most eight and first
    // contact solves 8t(1-t) = 1. Equal obstacles also share trial poses.
    const returning: IAutoMovieGeometryModelSweep = {
      ...geometry,
      end: start,
      obstacles,
      pieces: () => [
        { phase: 0, state: start, motion: {
          rates: new Map([["slide", 8]]),
          at: (t) => ({ slide: [8 * t * (1 - t)] }),
        } },
        { phase: 1, state: start },
      ],
    };
    poses = 0;
    reads.length = 0;
    const single = AutoMoviePhysicsModelSweep.read({ ...returning, obstacles: obstacles.slice(0, 1) });
    assert.equal(single.part, "moving");
    assert.ok(single.phase !== null);
    assert.ok(single.phase >= (1 - Math.sqrt(1 - (1 - 1e-6) / 2)) / 2);
    assert.ok(single.phase <= (1 - Math.sqrt(0.5)) / 2);
    const individual = reads.slice();
    assert.equal(poses, individual.length);
    poses = 0;
    reads.length = 0;
    assert.deepEqual(AutoMoviePhysicsModelSweep.read(returning), single);
    assert.equal(poses, individual.length);
    assert.deepEqual(reads, individual);
  }

  // An unbounded transition cannot certify the interval from its endpoints.
  // Keep the original ordinal even when a preceding obstacle was rejected.
  const target = sphere("unresolved", 2);
  const faults: unknown[] = [];
  const result = AutoMoviePhysicsModelSweep.read({
    ...geometry,
    obstacles: [undefined, { solid: target, box: AutoMovieGeometrySeparationOperations.sweepEnclosure(target) }],
    pieces: () => [
      { phase: 0, state: start, motion: {
        rates: new Map([["slide", Infinity]]),
        at: () => assert.fail("No positive step was proved."),
      } },
      { phase: 1, state: end },
    ],
    tell: (kind, segments, _reason, part) => faults.push([kind, segments, part]),
  });
  assert.deepEqual(result, { type: "sweep", phase: 0, part: "moving" });
  assert.deepEqual(faults, [["uncertain", ["obstacles", 1], "moving"]]);

  // All eight metres of travel occur between consecutive phases. The
  // first metre cannot advance phase, even though the ends are clear.
  const stalledFaults: unknown[] = [];
  poses = 0;
  const stalled =AutoMoviePhysicsModelSweep.read({
    ...geometry,
    obstacles: [undefined, { solid: target, box: AutoMovieGeometrySeparationOperations.sweepEnclosure(target) }],
    pieces: () => [
      { phase: 0, state: start }, { phase: 0.5, state: start },
      { phase: 0.5 + 2 ** -53, state: end }, { phase: 1, state: end },
    ],
    tell: (kind, segments, _reason, part) => stalledFaults.push([kind, segments, part]),
  });
  assert.deepEqual(stalled, { type: "sweep", phase: 0.5, part: "moving" });
  assert.deepEqual(stalledFaults, [["uncertain", ["obstacles", 1], "moving"]]);
  assert.equal(poses, 2);

  // A bare enclosing box misses both spheres. Only the first is within
  // the advanced contact distance, and the slide moves away from both.
  for (const gap of [0.5e-6, 2e-6]) {
    const solid = sphere("grazing", 0);
    solid.transform.position.y = 1 + gap;
    const answer = AutoMoviePhysicsModelSweep.read({
      ...geometry, obstacles: [{ solid, box: AutoMovieGeometrySeparationOperations.sweepEnclosure(solid) }],
    });
    assert.equal(answer.phase, gap < 1e-6 ? 0 : null);
  }

  // A provider that could not rebase has already lost the one-metre
  // initial stroke. The supplied displacement alone cannot certify a gap.
  const world = 2 ** 54;
  const remote = sphere("moving", world);
  const remoteCore = AutoMovieGeometrySeparationOperations.prepareSeparationCore(remote);
  const stop = sphere("remote", world + 4);
  const origin = { ...rest, translation: { x: world, y: 0, z: 0 } };
  const displaced = { slide: [1] };
  const lostFaults: unknown[] = [];
  const lost =AutoMoviePhysicsModelSweep.read({
    ...geometry,
    joints: [{ ...geometry.joints[0]!, rest: origin }],
    solids: { moving: [remote] },
    start: displaced,
    obstacles: [undefined, { solid: stop, box: AutoMovieGeometrySeparationOperations.sweepEnclosure(stop) }],
    pieces: () => [{ phase: 0, state: displaced }, { phase: 1, state: end }],
    pose: (state) => {
      const x = world + state.slide![0]!;
      return {
        joint: () => ({ ...rest, translation: { x, y: 0, z: 0 } }),
        shapes: () => [sphere("moving", x)],
        cores: () => [{ core: remoteCore, place: Float64Array.of(x - world, 0, 0, 0, 0, 0, 1) }],
      };
    },
    tell: (kind, segments, _reason, part) => lostFaults.push([kind, segments, part]),
  });
  assert.deepEqual(lost, { type: "sweep", phase: 0, part: "moving" });
  assert.deepEqual(lostFaults, [["uncertain", ["obstacles", 1], "moving"]]);
});

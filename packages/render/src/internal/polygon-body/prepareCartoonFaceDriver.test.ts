import assert from "node:assert/strict";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieRenderHumanCartoon } from "../../scene/AutoMovieRenderHumanCartoon";

const HEAD: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

test("projects visible head-local targets with signed limits and centers a rear gaze", (): void => {
  const offsets: readonly [number, number, number][] = [
    [1, 2, 0], [1, 0, 2], [1, 0, -2],
    [-1, 0, 1e-6], [-1, 0, -1e-6], [1, -2, 0], [0, 0, 0],
  ];
  const read: AutoMovieRenderHumanCartoon.FaceDriver = AutoMovieRenderHumanCartoon.prepareDriver({
    seed: "actor",
    gazeAt: (second: number) => {
      const [x, y, z] = offsets[second]!;
      return { x: HEAD.position.x + x, y: HEAD.position.y + y, z: HEAD.position.z + z };
    },
  });
  assert.equal(read(0, HEAD).head.eyes?.left?.vertical, 20);
  assert.equal(read(1, HEAD).head.eyes?.left?.horizontal, 30);
  assert.equal(read(2, HEAD).head.eyes?.right?.horizontal, -30);
  assert.equal(read(3, HEAD).head.eyes, undefined);
  assert.equal(read(4, HEAD).head.eyes, undefined);
  assert.equal(read(5, HEAD).head.eyes?.left?.vertical, -20);
  assert.deepEqual(read(6, HEAD).head.eyes?.left, { horizontal: 0, vertical: 0 });
  assert.equal(read(2, {
    ...HEAD, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  }).head.eyes?.left?.horizontal, 26.5);
});

test("holds timed expressions and gives focused, resting and conversing actors distinct blink counts", (): void => {
  const counts: number[] = [];
  for (const blink of ["focused", "rest", "conversing"] as const) {
    const read: AutoMovieRenderHumanCartoon.FaceDriver = AutoMovieRenderHumanCartoon.prepareDriver({
      seed: "performer", blink,
      cues: [{ at: 1, ease: 2, units: [{ unit: "lipCornerPuller", side: "both", intensity: 1 }] }],
    });
    const value = (time: number, unit: AutoMovieRenderHumanCartoon.ActionUnit): number =>
      read(time, HEAD).expression.units.find((row) => row.unit === unit)?.intensity ?? 0;
    assert.equal(value(1, "lipCornerPuller"), 0);
    assert.equal(value(2, "lipCornerPuller"), 0.5);
    assert.equal(value(4, "lipCornerPuller"), 1);
    let last: number = 0;
    let count: number = 0;
    for (let frame: number = 0; frame < 6_000; ++frame) {
      const current: number = value(frame / 100, "eyesClosed");
      assert.ok(current >= 0 && current <= 1);
      if (current > 0 && last === 0) ++count;
      last = current;
    }
    counts.push(count);
    assert.equal(value(2, "lipCornerPuller"), 0.5);
  }
  assert.ok(counts[0]! >= 4 && counts[0]! <= 5);
  assert.deepEqual(counts.slice(1), [17, 26]);
});

test("closes a seeded blink in 80 ms and reopens it over 160 ms", (): void => {
  const read: AutoMovieRenderHumanCartoon.FaceDriver = AutoMovieRenderHumanCartoon.prepareDriver({
    seed: "performer", blink: "rest",
  });
  const closed = (millisecond: number): number =>
    read(millisecond / 1_000, HEAD).expression.units.find(
      (row) => row.unit === "eyesClosed" && row.side === "left",
    )?.intensity ?? 0;
  const samples: number[] = Array.from({ length: 4_001 }, (_, time) => closed(time));
  const start: number = samples.findIndex((value) => value > 0);
  const halfClosed: number = samples.findIndex((value) => value >= 0.5);
  const peak: number = samples.findIndex((value) => value >= 0.999);
  const halfOpen: number = samples.findIndex((value, time) => time > peak && value <= 0.5);
  const end: number = samples.findIndex((value, time) => time > peak && value === 0);
  assert.ok(start >= 0 && start < halfClosed && halfClosed < peak && peak < halfOpen && halfOpen < end);
  assert.ok(Math.abs(halfClosed - start - 40) <= 2);
  assert.ok(Math.abs(end - halfOpen - 80) <= 2);
  assert.ok(Math.abs(end - start - 240) <= 2);
  assert.equal(closed(peak), samples[peak]);
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation Separates interval and jaw preparation failures from invalid sample clock failures.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public preparation and sampling operations on in-memory cues and a fixed head transform.
 * @evidence contracts/development/testing.md#independent-expectations A non-finite clock cannot define a blink phase, and an infinite cue end or jaw displacement cannot define a finite blend.
 */
test("refuses non-finite cue channels and sample clocks before blending", (): void => {
  for (const cues of [
    [{ at: Infinity }],
    [{ at: 0, ease: Infinity }],
    [{ at: Number.MAX_VALUE, hold: Number.MAX_VALUE }],
  ])
    assert.throws(() => AutoMovieRenderHumanCartoon.prepareDriver({ seed: "actor", cues }), /finite.*film interval/);
  assert.throws(() => AutoMovieRenderHumanCartoon.prepareDriver({
    seed: "actor", cues: [{ at: 2, ease: 1, jaw: { opening: Infinity } }],
  }), /jaw displacements must be finite/);
  const read: AutoMovieRenderHumanCartoon.FaceDriver =
    AutoMovieRenderHumanCartoon.prepareDriver({ seed: "actor", blink: "rest" });
  assert.throws(() => read(Infinity, HEAD), /finite film second/);
  assert.throws(() => read(NaN, HEAD), /finite film second/);
});

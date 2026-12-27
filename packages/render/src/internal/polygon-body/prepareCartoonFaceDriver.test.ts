import assert from "node:assert/strict";
import type { IAutoMovieMotionError, IAutoMovieRigidTransform } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";

const HEAD: IAutoMovieRigidTransform = {
  position: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

test("projects visible head-local targets with signed limits and centers a rear gaze", (): void => {
  const offsets: readonly [number, number, number][] = [
    [0, 2, 1], [2, 0, 1], [-2, 0, 1],
    [1e-6, 0, -1], [-1e-6, 0, -1], [0, -2, 1], [0, 0, 0],
  ];
  const prepared: ReturnType<typeof AutoMovieRenderHumanCartoon.prepareDriver> = AutoMovieRenderHumanCartoon.prepareDriver({
    seed: "actor",
    gazeAt: (second: number) => {
      const [x, y, z] = offsets[second]!;
      return { x: HEAD.position.x + x, y: HEAD.position.y + y, z: HEAD.position.z + z };
    },
  });
  assert(prepared.success);
  const read: AutoMovieRenderHumanCartoon.FaceDriver = prepared.value;
  assert.equal(read(0, HEAD).head.eyes?.left?.vertical, 20);
  assert.equal(read(1, HEAD).head.eyes?.left?.horizontal, 30);
  assert.equal(read(2, HEAD).head.eyes?.right?.horizontal, -30);
  assert.equal(read(3, HEAD).head.eyes, undefined);
  assert.equal(read(4, HEAD).head.eyes, undefined);
  assert.equal(read(5, HEAD).head.eyes?.left?.vertical, -20);
  assert.deepEqual(read(6, HEAD).head.eyes?.left, { horizontal: 0, vertical: 0 });
  assert.equal(read(2, {
    ...HEAD, rotation: { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  }).head.eyes?.left?.horizontal, 26.5);
});

test("holds timed expressions and gives focused, resting and conversing actors distinct blink counts", (): void => {
  const counts: number[] = [];
  for (const blink of ["focused", "rest", "conversing"] as const) {
    const prepared: ReturnType<typeof AutoMovieRenderHumanCartoon.prepareDriver> = AutoMovieRenderHumanCartoon.prepareDriver({
      seed: "performer", blink,
      cues: [{ at: 1, ease: 2, units: [{ unit: "lipCornerPuller", side: "both", intensity: 1 }] }],
    });
    assert(prepared.success);
    const read: AutoMovieRenderHumanCartoon.FaceDriver = prepared.value;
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

test("blinks once in each mean interval, closing in 80 ms and reopening over 160 ms", (): void => {
  // A smoothstep 3s² - 2s³ has 5/32, 1/2 and 27/32 at the quarters of its way.
  const course: readonly (readonly [after: number, closure: number])[] = [
    [0, 0], [0.02, 5 / 32], [0.04, 1 / 2], [0.06, 27 / 32], [0.08, 1],
    [0.12, 27 / 32], [0.16, 1 / 2], [0.2, 5 / 32], [0.24, 0],
  ];
  for (const [blink, perMinute] of [["focused", 4.5], ["rest", 17], ["conversing", 26]] as const) {
    const onsets: number[][] = ["performer", "partner"].map((seed: string): number[] => {
      const prepared: ReturnType<typeof AutoMovieRenderHumanCartoon.prepareDriver> =
        AutoMovieRenderHumanCartoon.prepareDriver({ seed, blink });
      assert(prepared.success);
      const read: AutoMovieRenderHumanCartoon.FaceDriver = prepared.value;
      const closed = (time: number): number => {
        const lids: number[] = read(time, HEAD).expression.units
          .filter((row) => row.unit === "eyesClosed").map((row) => row.intensity);
        assert.ok(lids.length === 0 || (lids.length === 2 && lids[0] === lids[1]));
        return lids[0] ?? 0;
      };
      assert.equal(closed(-0.1), 0);
      const period: number = 60 / perMinute;
      return Array.from({ length: 8 }, (_: unknown, interval: number): number => {
        const begin: number = interval * period;
        // A step of 40 ms cannot pass over a closure of 240 ms.
        let shut: number = begin;
        while (closed(shut) === 0) {
          shut += 0.04;
          assert.ok(shut < begin + period, `${blink} has no blink in interval ${interval}`);
        }
        let open: number = Math.max(begin, shut - 0.04);
        for (let halving: number = 0; halving < 40; ++halving) {
          const middle: number = (open + shut) / 2;
          if (closed(middle) === 0) open = middle;
          else shut = middle;
        }
        for (const [after, closure] of course)
          assert.ok(Math.abs(closed(shut + after) - closure) <= 1e-9, `${blink} ${interval} at ${after}`);
        assert.ok(shut + 0.24 <= begin + period + 1e-9);
        for (let time: number = shut + 0.241; time < begin + period; time += 0.04)
          assert.equal(closed(time), 0);
        return shut - begin;
      });
    });
    // The seed alone places the blink within its interval.
    assert.equal(new Set(onsets.flat().map((onset: number): string => onset.toFixed(6))).size, 16);
  }
});

test("blends sided expression and signed jaw displacement across two cues", (): void => {
  const prepared: ReturnType<typeof AutoMovieRenderHumanCartoon.prepareDriver> = AutoMovieRenderHumanCartoon.prepareDriver({
    seed: "actor",
    cues: [
      { at: 1, ease: 2, hold: 1, lips: { lipCornerPuller: { left: 1, right: 0 } }, jaw: { lateralExcursion: -8 } },
      { at: 4, ease: 2, lips: { lipCornerPuller: { left: 0, right: 1 } }, jaw: { lateralExcursion: 8 } },
    ],
  });
  assert(prepared.success);
  const read: AutoMovieRenderHumanCartoon.FaceDriver = prepared.value;
  const rows: readonly (readonly [number, number, number, number])[] = [
    [6, 0, 1, 8], [1, 0, 0, 0], [1.5, 5 / 32, 0, -1.25],
    [3.5, 1, 0, -8], [4, 1, 0, -8], [4.5, 27 / 32, 5 / 32, -5.5], [5, 0.5, 0.5, 0],
  ];
  for (const [second, left, right, lateralExcursion] of rows) {
    const sample: AutoMovieRenderHumanCartoon.IFaceSample = read(second, HEAD);
    assert.deepEqual(sample.expression.units, [
      ...(left === 0 ? [] : [{ unit: "lipCornerPuller", side: "left", intensity: left }]),
      ...(right === 0 ? [] : [{ unit: "lipCornerPuller", side: "right", intensity: right }]),
    ]);
    assert.deepEqual(sample.head.jaw, { opening: 0, protrusion: 0, lateralExcursion });
  }
});

test("trims a hold without moving the next cue or discarding its successors", (): void => {
  const cues: readonly AutoMovieRenderHumanCartoon.IFaceCue[] = [
    { at: 0, ease: 0.5, hold: 0.51 },
    { at: 1, jaw: { opening: 4 } },
    { at: 2, jaw: { opening: 8 } },
  ];
  const prepared: ReturnType<typeof AutoMovieRenderHumanCartoon.prepareDriver> =
    AutoMovieRenderHumanCartoon.prepareDriver({ seed: "actor", cues });
  assert.ok(prepared.success);
  assert.deepEqual(prepared.warnings?.map(({ severity, path }: IAutoMovieMotionError): string[] => [severity, path]), [
    ["warning", "$input.cues[0].hold"],
  ]);
  assert.equal(cues[0]!.hold, 0.51);
  assert.equal(prepared.value(2, HEAD).head.jaw?.opening, 8);
  assert.equal(prepared.value(1, HEAD).head.jaw?.opening, 4);
  assert.equal(AutoMovieRenderHumanCartoon.prepareDriver({
    seed: "actor", cues, overlap: "refuse",
  }).success, false);
  assert.equal(AutoMovieRenderHumanCartoon.prepareDriver({
    seed: "actor", cues: [{ at: 0, ease: 2 }, { at: 1 }],
  }).success, false);
});

test("leaves out the cue that cannot be read, plays the others and reports each unrealized channel at its source", (): void => {
  const prepared: ReturnType<typeof AutoMovieRenderHumanCartoon.prepareDriver> = AutoMovieRenderHumanCartoon.prepareDriver({
    seed: "actor",
    overlap: "refuse",
    cues: [
      { at: 1, ease: 1, hold: 1, units: [{ unit: "lipCornerPuller", side: "left", intensity: 1 }] },
      { at: 2, units: [
        { unit: "browLowerer", side: "both", intensity: 0.5 },
        { unit: "browLowerer", side: "left", intensity: 1 },
        { unit: "jawDrop", side: "both", intensity: 1.5 },
      ] },
      { at: 4, units: [{ unit: "eyesClosed", side: "both", intensity: 1 }] },
    ],
  });
  assert.equal(prepared.success, false);
  assert.deepEqual(prepared.errors.map(({ kind, path, location }) => ({ kind, path, filmTime: location?.filmTime })), [
    { kind: "cut", path: "$input.cues[1].at", filmTime: 2 },
    { kind: "channel", path: "$input.cues[1].units[1].intensity", filmTime: 2 },
    { kind: "parameter", path: "$input.cues[1].units[2].intensity", filmTime: 2 },
  ]);
  assert.ok(prepared.value !== null);
  assert.deepEqual(prepared.value(3, HEAD).expression.units, [
    { unit: "lipCornerPuller", side: "left", intensity: 1 },
  ]);
  assert.deepEqual(prepared.value(5, HEAD).expression.units, [
    { unit: "eyesClosed", side: "left", intensity: 1 },
    { unit: "eyesClosed", side: "right", intensity: 1 },
  ]);

  const refused: ReturnType<typeof AutoMovieRenderHumanCartoon.prepareDriver> = AutoMovieRenderHumanCartoon.prepareDriver({
    seed: "actor", cues: [{ at: -1 }],
  });
  assert.equal(refused.success, false);
  assert.equal(refused.value, null);
  assert.equal(refused.errors[0]?.path, "$input.cues[0].at");
});

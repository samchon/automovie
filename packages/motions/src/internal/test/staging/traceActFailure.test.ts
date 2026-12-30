import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingReportLimit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "./assertNear";
import { drawActs } from "./drawActs";
import { placeWalker } from "./placeWalker";
import { platformRide } from "./platformRide";
import { playActs } from "./playActs";
import { traceActFailure } from "./traceActFailure";

test("a failure tells the two sides of the first bad knot even on the second pass", () => {
  const { played } = drawActs({
    bodies: [placeWalker({ id: "walker", legs: 2, height: 0.52, speed: 0 })], seconds: 4, statements: [],
  });
  const { motion, report } = played;
  const body = motion.bodies[0]!;
  const coordinates = body.coordinates.slice();
  const knee = body.rig.coordinates.findIndex(({ of }) => of === "knee0");
  assert.ok(knee >= 0);
  coordinates[knee] = motion.curves.length;
  const miss = (worst: number): IAutoMovieStagingReportLimit => ({
    limit: { type: "limit", body: body.id, part: "knee0", field: "acceleration", limit: { unit: "deg/s2", value: 4 } },
    answer: {
      worst, part: null, interval: { start: worst, end: worst + 0.01 },
      outcome: { type: "nearest", remains: { unit: "deg/s2", value: 2 }, against: [] },
    },
  });
  const text = traceActFailure({
    ...played, report: { ...report, limits: [miss(3.5), miss(3)] },
    motion: {
      ...motion, bodies: [{ ...body, coordinates }],
      curves: [...motion.curves, {
        kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
        coefficients: Float64Array.of(0, 0, 1, 0, 1, -1, 3, 0), repeats: { count: 2, rise: Float64Array.of(3) },
      }],
    },
  });
  const seen = JSON.parse(text);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].answer.worst, "3");
  assert.equal(seen[0].axes[0].lower, undefined, "the two rates jump");
  const continuous = JSON.parse(traceActFailure({
    ...played, report: { ...report, limits: [miss(1)] },
    motion: {
      ...motion, bodies: [{ ...body, coordinates }],
      curves: [...motion.curves, {
        kind: "scalar", width: 1, times: Float64Array.of(0, 1, 3),
        coefficients: Float64Array.of(0, 0, 1, 0, 1, 2, 1, 0),
      }],
    },
  }));
  assert.equal(continuous[0].axes[0].lower, "2", "one quadratic reaches the bound");
  assert.deepEqual(seen[0].axes[0].pieces, [
    { side: "left", start: "2", end: "3", outside: false, values: [{
      from: "3", to: "4", value: "4", rate: "2", acceleration: "2",
      h: "1", startRate: "0", endRate: "2", required: { fixed: "2", freeEnd: "2", freeStart: "2" },
    }] },
    { side: "right", start: "3", end: "4", outside: false, values: [{
      from: "4", to: "6", value: "4", rate: "-1", acceleration: "6",
      h: "1", startRate: "-1", endRate: "5", required: { fixed: "6", freeEnd: "6", freeStart: "6" },
    }] },
  ]);
  assert.deepEqual(seen[0].supports.map((item: { side: string }) => item.side), ["left", "right"]);
  const support: IAutoMovieStagingReportLimit = {
    limit: { type: "limit", body: body.id, part: "trunk", field: "support", limit: { unit: "m", value: 0 } },
    answer: { worst: 1, part: null, interval: { start: 1, end: 2 },
      outcome: { type: "nearest", remains: { unit: "m", value: -0.01 }, against: [] } },
  };
  const [record] = JSON.parse(traceActFailure({ ...played, report: { ...report, limits: [support] } }));
  assert.equal(record.limit.field, "support");
  assert.equal(record.supports.length, 2);
  for (const [index, side] of (["left", "right"] as const).entries()) {
    const sample = played.reader.read({ second: 1, side, rates: true }).bodies[0];
    assert.ok(sample?.type === "present" && sample.velocities);
    assert.deepEqual(record.supports[index], {
      side, root: Array.from(sample.frames.subarray(0, 7), String),
      velocity: Array.from(sample.velocities.subarray(0, 6), String), points: [],
    });
  }
});

test("the support report keeps both moving platform contacts and their rotations", () => {
  const played = playActs(platformRide("cut"));
  const [record] = JSON.parse(traceActFailure({
    ...played,
    report: { ...played.report, limits: [{
      limit: { type: "limit", body: "carrier", part: "trunk", field: "support", limit: { unit: "m", value: 0 } },
      answer: { worst: 0.25, part: null, interval: { start: 0, end: 0.5 },
        outcome: { type: "nearest", remains: { unit: "m", value: -0.01 }, against: [] } },
    }] },
  }));
  assert.ok(record.supports.length > 0);
  for (const { points } of record.supports) {
    assert.equal(points.length, 2);
    for (const point of points) {
      assert.equal(point.surface.type, "point");
      assert.equal(point.on.type, "link");
      const { x, y, z, w } = point.rotation;
      assertNear(AutoMovieGeometryMath.hypot(+x, +y, +z, +w), 1, "world contact rotation");
    }
  }
});

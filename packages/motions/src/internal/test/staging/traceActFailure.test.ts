import type { IAutoMovieStagingReportLimit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawActs } from "./drawActs";
import { placeWalker } from "./placeWalker";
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
  assert.deepEqual(seen[0].axes[0].pieces, [
    { side: "left", start: "2", end: "3", outside: false, values: [{ from: "3", to: "4", value: "4", rate: "2", acceleration: "2" }] },
    { side: "right", start: "3", end: "4", outside: false, values: [{ from: "4", to: "6", value: "4", rate: "-1", acceleration: "6" }] },
  ]);
});

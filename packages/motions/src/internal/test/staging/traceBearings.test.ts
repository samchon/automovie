import assert from "node:assert/strict";
import { test } from "vitest";

import { drawActs } from "./drawActs";
import { placeWalker } from "./placeWalker";
import { traceBearings } from "./traceBearings";
import { useStageCompiler } from "./useStageCompiler";

useStageCompiler();

test("a self-clearance miss reads both sides of the reported interval and its worst instant", () => {
  const { played } = drawActs({
    seconds: 1, gravity: 0, bodies: [placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0 })], statements: [],
  });
  const interval = { start: 0.5, end: 0.75 };
  const least = { unit: "m", value: -0.002 } as const;
  const trace = traceBearings({
    ...played, report: {
      ...played.report, pairs: [{
        a: "walker", b: "walker", meeting: null, least,
        answer: {
          worst: 0.625, part: "trunk and thigh2", interval,
          outcome: { type: "nearest", remains: { unit: "m", value: 0.002 }, against: [] },
        },
      }],
    },
  }, "walker", ["foot0"]);
  const { first, samples } = JSON.parse(trace);
  assert.deepEqual(first, {
    name: "clearance", a: "walker", b: "walker", least, part: "trunk and thigh2", interval, worst: 0.625,
  });
  assert.equal(samples.length, 3);
  for (const [i, second] of [0.5, 0.625, 0.75].entries()) {
    assert.equal(samples[i].length, 2);
    for (const [j, side] of ["left", "right"].entries()) {
      const point = samples[i][j];
      assert.equal(point.second, second);
      assert.equal(point.side, side);
      assert.equal(point.sites[0][0], "foot0");
    }
  }
});

// Exercise the failure diagnostic independently of the horse solver. An unmoving
// four-foot walker has all its mass at the trunk, with no vertical impulse.
test.each([8, 16])("Isolate the four hoof support failure before the strike target is evaluated, %i intervals", (count) => {
  const { played } = drawActs({
    seconds: 1, gravity: 0, bodies: [placeWalker({ id: "walker", legs: 4, height: 0.52, speed: 0 })], statements: [],
  });
  const body = played.motion.bodies[0]!;
  let reads = 0;
  const links = body.rig.rig.links.map((link) => ({ ...link, get mass() { ++reads; return link.mass; } }));
  const motion = { ...played.motion, bodies: [{ ...body, rig: { ...body.rig, rig: { ...body.rig.rig, links } } }] };
  traceBearings({ ...played, motion }, "walker", []);
  assert.equal(reads, 0);
  for (let i = 0; i < count; ++i) {
    const interval = { start: i / count, end: (i + 1) / count };
    const samples: [number, string][] = [];
    const trace = traceBearings({
      ...played, motion, report: {
        ...played.report, limits: [{
          limit: { type: "limit", body: "walker", part: "root", field: "support", limit: { unit: "m", value: 0 } },
          answer: {
            worst: interval.start, part: null, interval,
            outcome: { type: "nearest", remains: { unit: "m", value: -0.01 }, against: [] },
          },
        }],
      },
    }, "walker", ["foot0", "foot1", "foot2", "foot3"], [], (second, side) => { samples.push([second, side]); });
    for (const at of [interval.start, (interval.start + interval.end) / 2, interval.end])
      assert.deepEqual(samples.filter(([t]) => t === at), [[at, "left"], [at, "right"]]);
    const { pressure } = JSON.parse(trace);
    assert.equal(pressure?.mass, 20);
    assert.deepEqual(pressure.samples, [[0.52, 0], [0.52, 0], [0.52, 0]]);
    assert.equal(pressure.momentum.delta, 0);
    assert.equal(pressure.secant.residual, 0);
  }
  assert.equal(reads, count * links.length);
});

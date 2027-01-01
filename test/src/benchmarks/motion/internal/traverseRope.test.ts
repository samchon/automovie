import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sdkFrames } from "./sdkFrames.ts";
import { sdkStage } from "./sdkStage.ts";
import { traverseRope } from "./traverseRope.ts";

test("a drawn span stays reachable after placement without gaining a collision solid or mass", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const model = traverseRope(0.015);
    const at = { x: 2, y: 3, z: 4, facing: 90 };
    const stage = sdkStage(compiler, {
      id: "span", things: [{ model, at, fixed: true }], end: sdkFrames.moment("start", 1), statements: [],
    });
    const body = stage.bodies.find(({ id }) => id === "rope");
    assert.ok(body?.fixed && body.start?.place);
    assert.deepEqual(body.rig, { type: "reference", target: "part-model", id: "rope" });
    const solids = compiler.model.product(model, { type: "solids" });
    const masses = compiler.model.product(model, { type: "masses" });
    const sites = compiler.model.product(model, { type: "affordances" });
    assert.ok(solids.success && masses.success && sites.success);
    assert.deepEqual(Object.values(solids.value).flat(), []);
    assert.equal(Object.values(masses.value).reduce((sum, mass) => sum + mass, 0), 0);
    const line = sites.value.find(({ id }) => id === "line");
    assert.ok(line);
    const place = AutoMovieGeometryRigidTransform.preparePoint(body.start.place);
    assert.deepEqual(place(line.frame.translation), { x: 2, y: 3, z: 4 });
    const surface = line.surface;
    assert.ok(surface?.type === "line");
    assert.equal(surface.closed, false);
    assert.equal(surface.radius, 0.015);
    assert.equal(surface.points.length, 2);
    assert.deepEqual(line.frame.scale, { x: 1, y: 1, z: 1 });
    const inBody = AutoMovieGeometryRigidTransform.preparePoint({
      position: line.frame.translation,
      rotation: line.frame.rotation,
    });
    const inSite = surface.frame && AutoMovieGeometryRigidTransform.preparePoint(surface.frame);
    for (const [index, endpoint] of surface.points.entries()) {
      const x = index === 0 ? -1.9 : 1.9;
      const point = place(inBody(inSite ? inSite(endpoint) : endpoint));
      assert.ok(Math.abs(point.x - 2) <= 1e-12);
      assert.equal(point.y, 3);
      assert.ok(Math.abs(point.z - (4 - x)) <= 1e-12);
    }
  } finally {
    compiler.close();
  }
});

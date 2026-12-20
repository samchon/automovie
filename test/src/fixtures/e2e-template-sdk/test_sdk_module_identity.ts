import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import * as contract from "@automovie/interface";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";

/**
 * A production's ESM test and CommonJS consumers see one instance of the SDK.
 * The installed engine computes the distance between the ends of a 3-4-5 triangle.
 */
export function test_sdk_module_identity(): void {
  const load: NodeJS.Require = createRequire(path.resolve("package.json"));
  const engine: typeof import("@automovie/geometry") = load("@automovie/geometry");
  const launcher: typeof import("automovie") = load("automovie");
  const host: typeof import("@automovie/host") = load("@automovie/host");
  assert.equal("AutoMovieHostCaptureSession" in launcher, false);
  assert.equal("AutoMovieHostProduction" in launcher, false);
  assert.equal("run" in host, false);
  assert.equal(typeof load("@automovie/host/executable").run, "function");
  assert.equal(typeof host.AutoMovieHostCaptureSession.open, "function");
  assert.equal(
    host.AutoMovieHostProduction.loadModule(
      path.resolve("."),
      "@automovie/geometry",
    ),
    engine,
  );
  assert.deepEqual(host.AutoMovieHostCandidate.rate([]), []);
  assert.equal(engine.AutoMovieGeometryVector3, AutoMovieGeometryVector3);
  assert.equal(load("@automovie/interface"), contract);
  assert.equal(
    AutoMovieGeometryVector3.distance({ x: 0, y: 1, z: 0 }, { x: 3, y: 1, z: 4 }),
    5,
  );
}

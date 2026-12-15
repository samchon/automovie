import { AutoMovieCoreVector3 } from "@automovie/core";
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
  const engine: typeof import("@automovie/core") = load("@automovie/core");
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
      "@automovie/core",
    ),
    engine,
  );
  assert.deepEqual(host.AutoMovieHostCandidate.rate([]), []);
  assert.equal(engine.AutoMovieCoreVector3, AutoMovieCoreVector3);
  assert.equal(load("@automovie/interface"), contract);
  assert.equal(
    AutoMovieCoreVector3.distance({ x: 0, y: 1, z: 0 }, { x: 3, y: 1, z: 4 }),
    5,
  );
}

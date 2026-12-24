import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";
import * as contract from "@automovie/interface";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";

/**
 * A production's ESM test and CommonJS consumers see one instance of the SDK.
 * Read the bounds of a 3-4-5 triangle through the installed compiler.
 */
export function test_sdk_module_identity(): void {
  const load: NodeJS.Require = createRequire(path.resolve("package.json"));
  const engine: typeof import("@automovie/compiler") = load(
    "@automovie/compiler",
  );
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
      "@automovie/compiler",
    ),
    engine,
  );
  assert.deepEqual(host.AutoMovieHostCandidate.rate([]), []);
  assert.equal(engine.AutoMovieCompiler, AutoMovieCompiler);
  assert.equal(load("@automovie/interface"), contract);
  const compiler: AutoMovieCompiler = new engine.AutoMovieCompiler();
  try {
    const bounds: IAutoMovieResult<
      IAutoMovieModelProducts.IExtent,
      IAutoMovieCompilerFinding,
      IAutoMovieModelProducts.IExtent | null
    > = compiler.model.product(
      {
        type: "supplied-model",
        id: "triangle",
        location: { file: "test_sdk_module_identity.ts", line: 34, column: 5 },
        source: {
          type: "asset",
          model: {
            name: null,
            origin: "generated",
            skeleton: null,
            body: null,
            materials: [],
            asset: null,
            parts: [
              {
                id: "face",
                name: null,
                material: null,
                attachedBone: null,
                transform: null,
                geometry: {
                  type: "mesh",
                  mesh: {
                    positions: [0, 1, 0, 0, 1, 4, 3, 1, 4],
                    indices: [0, 1, 2],
                    normals: null,
                    uvs: null,
                    skin: null,
                    targets: [],
                  },
                },
              },
            ],
          },
        },
      },
      { type: "restExtent" },
    );
    assert.ok(bounds.success);
    const { min, max } = bounds.value;
    assert.deepEqual(min, { x: 0, y: 1, z: 0 });
    assert.deepEqual(max, { x: 3, y: 1, z: 4 });
    assert.equal(Math.hypot(max.x - min.x, max.z - min.z), 5);
  } finally {
    compiler.close();
  }
}

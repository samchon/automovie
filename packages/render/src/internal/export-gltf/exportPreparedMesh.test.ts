import assert from "node:assert/strict";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieModel,
} from "@automovie/interface";
import * as THREE from "three";
import { test } from "vitest";

import { buildGeometry } from "../scene-assembly/buildGeometry";
import { createModel } from "../test/engine/createModel";

/**
 * A decoded archive and a split piece hold their streams in typed arrays. An
 * export reads them and leaves them for Render, which uploads them as they are.
 */
test("exports a mesh of typed arrays and leaves them for Render", async (): Promise<void> => {
  // A unit square of two counterclockwise triangles, exact in binary32.
  const views: {
    readonly positions: Float32Array; readonly normals: Float32Array; readonly uvs: Float32Array; readonly indices: Uint16Array;
  } = {
    positions: Float32Array.of(0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0),
    normals: Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1),
    uvs: Float32Array.of(0, 0, 1, 0, 1, 1, 0, 1),
    indices: Uint16Array.of(0, 1, 2, 0, 2, 3),
  };
  const mesh: IAutoMovieMesh = { ...views, skin: null };
  const model: IAutoMovieModel = createModel(null);
  model.parts[0]!.geometry = { type: "mesh", mesh };
  const admission: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: {
      type: "model", model: model.id, revision: "r", evaluation: { type: "rest" },
      target: { format: "glb", recipient: "Three r187", extensions: [], influences: 4 },
      required: ["geometry"], budgets: [], allow: [],
      limits: { captureBytes: 4096, outputBytes: 65536, samples: 1 },
    },
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r", captureBytes: 0, basis: "right-handed-y-up", metersPerUnit: 1,
        models: [model], scenes: [], production: null, resources: [], clips: [], outcomes: [],
        release(): void {},
      }),
    },
  });
  assert.ok(admission.success);
  const plan: Awaited<ReturnType<typeof admission.value.prepare>> = await admission.value.prepare();
  assert.ok(plan.success, JSON.stringify(plan));
  const written: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(written.success);

  for (const key of ["positions", "normals", "uvs", "indices"] as const)
    assert.strictEqual(mesh[key], views[key], `${key} array`);

  // The delivery carries the views' values.
  const gltf: GLTF = await new GLTFLoader().parseAsync(written.value.files[0]!.bytes.buffer, "");
  const loaded: THREE.Object3D | undefined = gltf.scene.getObjectByProperty("isMesh", true);
  assert.ok(loaded instanceof THREE.Mesh);
  const geometry: THREE.BufferGeometry = loaded.geometry;
  assert.deepEqual(Array.from(geometry.getAttribute("position").array), Array.from(views.positions));
  assert.deepEqual(Array.from(geometry.getAttribute("normal").array), Array.from(views.normals));
  assert.deepEqual(Array.from(geometry.getAttribute("uv").array), Array.from(views.uvs));
  assert.deepEqual(Array.from(geometry.index!.array), Array.from(views.indices));
  geometry.dispose();

  // Render still uploads the same views by reference afterwards.
  const built: ReturnType<typeof buildGeometry> = buildGeometry({ type: "mesh", mesh });
  assert.ok(built.success);
  assert.strictEqual(built.value.getAttribute("position").array, views.positions);
  assert.strictEqual(built.value.getAttribute("normal").array, views.normals);
  assert.strictEqual(built.value.getAttribute("uv").array, views.uvs);
  assert.strictEqual(built.value.index!.array, views.indices);
  built.value.dispose();
});

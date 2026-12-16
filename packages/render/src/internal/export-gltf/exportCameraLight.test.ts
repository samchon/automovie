import assert from "node:assert/strict";
import { type GLTF, GLTFLoader } from "#three-addon/loaders/GLTFLoader";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieLight,
  IAutoMovieLightBase,
  IAutoMovieScene,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

const request: IAutoMovieExportScene = {
  type: "scene", scene: "stage", aspectRatio: 2, evaluation: { type: "rest" }, revision: "r1",
  target: {
    format: "glb", recipient: "Three 0.187", extensions: ["KHR_lights_punctual"],
    influences: 4, spotPenumbra: 0.25,
  },
  required: ["camera", "light"], budgets: [],
  allow: [{ source: null, feature: "light", loss: "approximated" }],
  limits: { captureBytes: 1024, outputBytes: 65536, samples: 1 },
};

function stage(): IAutoMovieScene {
  const transform: IAutoMovieTransform = {
    translation: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const light: IAutoMovieLightBase = {
    id: "key", intensity: 30, color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null },
    transform: {
      ...transform, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    },
  };
  return {
    id: "stage", name: null, nodes: [],
    cameras: [{
      id: "wide", transform, fovY: 90, near: 1, far: 10,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.01 },
    }],
    lights: [
      { ...light, type: "spot", coneAngle: 30, range: 0 },
      { ...light, type: "point", id: "fill", range: 4 },
      { ...light, type: "directional", id: "sun" },
    ],
  };
}

async function prepare(
  scene: IAutoMovieScene,
  options: IAutoMovieExportScene,
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: options,
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r1", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
        models: [], scenes: [scene], resources: [], clips: [], production: null, outcomes: [],
        release(): void {},
      }),
    },
  });
  assert.ok(result.success);
  return result.value.prepare();
}

describe("staged camera and light delivery", (): void => {
  test("reimports the off-origin frustum, clipping, aim and calibrated photometric parameters", async (): Promise<void> => {
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare(stage(), request);
    assert.ok(plan.success);
    const written: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(written.success);
    const gltf: GLTF = await new GLTFLoader().parseAsync(written.value.files[0]!.bytes.buffer, "");
    gltf.scene.updateMatrixWorld(true);
    const camera: THREE.Camera = gltf.cameras[0]!;
    // A 90-degree vertical frustum at depth two is 4 m high and 8 m wide.
    // The tolerance covers trigonometric and projection rounding in binary64.
    for (const [x, y, z, u, v] of [[-3, 2, -2, -1, 1], [5, -2, -2, 1, -1], [1, 0, -2, 0, 0]]) {
      const point: THREE.Vector3 = new THREE.Vector3(x, y, z).project(camera);
      assert.ok(Math.abs(point.x - u) < 1e-12 && Math.abs(point.y - v) < 1e-12);
    }
    assert.ok(Math.abs(new THREE.Vector3(1, 0, -1).project(camera).z + 1) < 1e-12);
    assert.ok(Math.abs(new THREE.Vector3(1, 0, -10).project(camera).z - 1) < 1e-12);
    const spot: THREE.Object3D | undefined = gltf.scene.getObjectByProperty("isSpotLight", true);
    const point: THREE.Object3D | undefined = gltf.scene.getObjectByProperty("isPointLight", true);
    const sun: THREE.Object3D | undefined = gltf.scene.getObjectByProperty("isDirectionalLight", true);
    assert.ok(spot instanceof THREE.SpotLight && point instanceof THREE.PointLight && sun instanceof THREE.DirectionalLight);
    const axis: THREE.Vector3 = spot.target.getWorldPosition(new THREE.Vector3())
      .sub(spot.getWorldPosition(new THREE.Vector3())).normalize();
    assert.ok(axis.distanceTo(new THREE.Vector3(-1, 0, 0)) < 1e-12);
    assert.ok(Math.abs(spot.angle - Math.PI / 6) < 1e-12);
    assert.ok(Math.abs(spot.penumbra - 0.25) < 1e-12);
    assert.equal(spot.distance, 0);
    assert.equal(point.distance, 4);
    for (const light of [spot, point, sun]) {
      assert.equal(light.intensity, 30);
      assert.equal(light.color.r, 1);
      assert.equal(light.color.g, 0.5);
      assert.equal(light.color.b, 0.25);
    }
  });

  test("refuses an unapproved cone, a collapsed transition, an unknown aspect or an omitted panel", async (): Promise<void> => {
    assert.ok(!(await prepare(stage(), { ...request, allow: [] })).success);
    assert.ok(!(await prepare(stage(), { ...request, aspectRatio: undefined })).success);
    const narrow: IAutoMovieScene = stage();
    const spot: IAutoMovieLight = narrow.lights[0]!;
    assert.ok(spot.type === "spot");
    spot.coneAngle = 0.01;
    assert.ok(!(await prepare(narrow, request)).success);
    const area: IAutoMovieScene = stage();
    area.lights.push({ ...area.lights[0]!, type: "area", id: "panel", width: 2, height: 3 });
    assert.ok(!(await prepare(area, request)).success);
    const permitted: Awaited<ReturnType<typeof prepare>> = await prepare(area, {
      ...request, allow: [...request.allow, { source: null, feature: "area-light", loss: "unsupported" }],
    });
    assert.ok(permitted.success);
    permitted.value.dispose();
  });
});

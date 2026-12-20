import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieColor,
  IAutoMovieExportFile,
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * One second of linear camera and light pointer streams on a stage with
 * a camera, a directional sun, a spot lamp and a point bulb, in that light
 * order. Each stream ends away from its static property.
 */
export async function createExportOptics(
  format: "glb" | "gltf",
): Promise<readonly IAutoMovieExportFile[]> {
  const transform: IAutoMovieTransform = {
    translation: { x: 0, y: 1, z: 2 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const white: IAutoMovieColor = { r: 1, g: 1, b: 1, a: null, hex: null };
  const scene: IAutoMovieSceneDisplay = {
    id: "studio",
    name: null,
    nodes: [],
    cameras: [
      {
        id: "hero",
        transform,
        fovY: 90,
        near: 1,
        far: 20,
        depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.01 },
      },
    ],
    lights: [
      { id: "sun", type: "directional", transform, intensity: 10, color: white },
      {
        id: "lamp",
        type: "spot",
        transform,
        intensity: 4,
        coneAngle: 30,
        range: 3,
        color: { r: 1, g: 0, b: 0.5, a: null, hex: null },
      },
      {
        id: "bulb",
        type: "point",
        transform,
        intensity: 30,
        range: 4,
        color: white,
      },
    ],
  };
  const source: (
    id: string,
    path: IAutoMovieExportSource.IChannel["path"],
  ) => IAutoMovieExportSource.IChannel =
    (
      id: string,
      path: IAutoMovieExportSource.IChannel["path"],
    ): IAutoMovieExportSource.IChannel => ({
      source: ["scene", "studio", id === "hero" ? "camera" : "light", id],
      path,
      interpolation: "LINEAR",
      times: [0, 1],
    });
  const request: IAutoMovieExportScene = {
    type: "scene",
    scene: "studio",
    aspectRatio: 2,
    revision: "pin",
    evaluation: { type: "clips", clips: [{ id: "take", start: 0, end: 1 }] },
    target: {
      format,
      recipient: "Blender 5.2.6 and Godot 4.8",
      extensions: ["KHR_lights_punctual", "KHR_animation_pointer"],
      influences: 4,
      spotPenumbra: 0.25,
    },
    limits: { outputBytes: 16384, captureBytes: 4096, samples: 4 },
    required: ["camera", "light", "animation"],
    budgets: [
      {
        feature: "animation",
        metric: "angle-rad",
        maximum: 1e-7,
        coverage: "sampled",
      },
      {
        feature: "animation",
        metric: "intensity-cd",
        maximum: 0,
        coverage: "sampled",
      },
      {
        feature: "animation",
        metric: "illuminance-lux",
        maximum: 0,
        coverage: "sampled",
      },
      {
        feature: "animation",
        metric: "linear-rgb",
        maximum: 0,
        coverage: "sampled",
      },
    ],
    allow: [
      { source: null, feature: "light", loss: "approximated" },
      { source: null, feature: "animation", loss: "approximated" },
      { source: null, feature: "animation", loss: "baked" },
    ],
  };
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request,
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: "pin", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      models: [], scenes: [scene], resources: [], production: null, outcomes: [], release(): void {},
      clips: [{
        id: "take", duration: 1,
        channels: [
          source("hero", "yfov"), source("lamp", "intensity"), source("lamp", "color"), source("lamp", "coneAngle"),
          source("lamp", "range"), source("sun", "intensity"), source("bulb", "intensity"), source("bulb", "range"),
        ],
        // Radians, candela, linear RGB, metres and lux, row by row as listed.
        sample: (t: number): number[][] => [
          [Math.PI / 2 - t * Math.PI / 6], [4 + 4 * t], [1, t, 0.5], [0.4 + 0.4 * t],
          [2 + 6 * t], [10 - 8 * t], [30 + 30 * t], [1 + 2 * t],
        ],
      }],
    }) },
  });
  assert.ok(admitted.success, JSON.stringify(admitted));
  const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  assert.ok(plan.success, JSON.stringify(plan));
  const delivery: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(delivery.success && !delivery.value.cleanupError);
  return delivery.value.files;
}

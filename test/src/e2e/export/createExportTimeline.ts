import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportFile,
  IAutoMovieExportSource,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";

/** Two NTSC holds on one stage, trimmed two frames into its first occurrence. */
export async function createExportTimeline(format: "glb" | "gltf"): Promise<readonly IAutoMovieExportFile[]> {
  const transform: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 2 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const clips: IAutoMovieExportSource.IClip[] = [3, 7].map((x: number): IAutoMovieExportSource.IClip => ({
    id: "hold" + x, duration: 1,
    channels: [{
      source: ["scene", "stage", "placement", "marker"],
      path: "translation", interpolation: "STEP", times: [0],
    }],
    sample(): number[][] {
      return [[x, 0, 0]];
    },
  }));
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: {
      type: "production", production: "cut", revision: "cut-v1",
      evaluation: { type: "range", start: 3, end: 7 },
      target: { format, recipient: "Blender 5.2.6 and Godot 4.8", extensions: [], influences: 4 },
      required: ["timing", "geometry", "camera", "animation"], budgets: [], allow: [],
      limits: { outputBytes: 65536, captureBytes: 4096, samples: 8 },
    },
    source: {
      acquire(): IAutoMovieExportSource.IGeneration {
        return {
          revision: "cut-v1", captureBytes: 0, basis: "right-handed-y-up", metersPerUnit: 1,
          clips, resources: [], outcomes: [], release(): void {},
          models: [{
            id: "cube", name: null, origin: "generated", body: null, skeleton: null, asset: null, materials: [],
            parts: [{
              id: "body", name: null, attachedBone: null, material: null, transform: null,
              geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
            }],
          }],
          production: {
            id: "cut", frames: 7, frameRate: { numerator: 24000, denominator: 1001 },
            segments: clips.map((clip: IAutoMovieExportSource.IClip, i: number): IAutoMovieExportSource.ISegment => ({
              start: i ? 5 : 3, end: i ? 7 : 5, scene: "stage",
              binding: {
                origin: i ? 5 : 1, camera: "eye", aspectRatio: 2, topology: "constant", shot: "hold", clip: clip.id,
              },
            })),
          },
          scenes: [{
            id: "stage", name: null, lights: [],
            nodes: [{ id: "marker", model: "cube", transform, motion: null, pose: null }],
            cameras: [{
              id: "eye", transform, fovY: 60, near: 0.1, far: 100,
              depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
            }],
          }],
        };
      },
    },
  });
  assert.ok(admitted.success, JSON.stringify(admitted));
  const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
  assert.ok(plan.success, JSON.stringify(plan));
  const delivery: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(delivery.success && !delivery.value.cleanupError);
  return delivery.value.files;
}

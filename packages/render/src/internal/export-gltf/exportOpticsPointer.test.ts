import assert from "node:assert/strict";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieLightBase,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderExport } from "../../delivery";

/**
 * Three.js r187 `GLTFLoader` registers no KHR_animation_pointer plugin. It
 * warns about the unknown required extension and skips every channel without a
 * node, so the camera and lights keep their static values while the clip plays.
 * The Exchange export guide discloses this recipient row from this reimport.
 */
describe("optical pointer delivery to the stock Three.js loader", (): void => {
  test("loads the static camera and lights and skips the pointer channels with a warning", async (): Promise<void> => {
    const transform: IAutoMovieTransform = {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const light: IAutoMovieLightBase = {
      id: "key", intensity: 30, color: { r: 1, g: 0.5, b: 0.25, a: null, hex: null }, transform,
    };
    const scene: IAutoMovieSceneDisplay = {
      id: "stage", name: null, nodes: [],
      cameras: [{
        id: "wide", transform, fovY: 90, near: 1, far: 10,
        depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.01 },
      }],
      lights: [{ ...light, type: "spot", coneAngle: 30, range: 0 }],
    };
    const bound: ReturnType<typeof AutoMovieRenderExport.prepareOptics> = AutoMovieRenderExport.prepareOptics({
      id: "take", duration: 1, clock: { sourceStartSeconds: 0, rate: 1 }, scene,
      shot: { camera: "wide", cameraMotion: null, lightMotions: [{
        id: "cue", duration: 1, loop: "none", name: null, tracks: [{
          channel: { kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" },
          interpolation: "linear", times: [0, 1], values: [30, 60],
        }, {
          channel: { kind: "pointer", pointer: "/lights/key/coneAngle", valueType: "scalar" },
          interpolation: "linear", times: [0, 1], values: [30, 40],
        }],
      }] },
    });
    assert.ok(bound.success, JSON.stringify(bound));
    const request: IAutoMovieExportScene = {
      type: "scene", scene: "stage", aspectRatio: 2, revision: "r1",
      evaluation: { type: "clips", clips: [{ id: "take", start: 0, end: 1 }] },
      target: {
        format: "glb", recipient: "Three 0.187", extensions: ["KHR_lights_punctual", "KHR_animation_pointer"],
        influences: 4, spotPenumbra: 0.25,
      },
      required: ["camera", "light"], budgets: [],
      // The degree to radian cone conversion rounds the float32 keys.
      allow: [
        { source: null, feature: "light", loss: "approximated" },
        { source: null, feature: "animation", loss: "approximated" },
      ],
      limits: { captureBytes: 1024, outputBytes: 65536, samples: 4 },
    };
    const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
      request,
      source: {
        acquire: (): IAutoMovieExportSource.IGeneration => ({
          revision: "r1", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
          models: [], scenes: [scene], resources: [], clips: [bound.value], production: null, outcomes: [],
          release(): void {},
        }),
      },
    });
    assert.ok(admitted.success, JSON.stringify(admitted));
    const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
    assert.ok(plan.success, JSON.stringify(plan));
    const written: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(written.success);
    const warnings: unknown[][] = [];
    const warn: typeof console.warn = console.warn;
    console.warn = (...args: unknown[]): void => void warnings.push(args);
    const gltf: GLTF = await new GLTFLoader().parseAsync(written.value.files[0]!.bytes.buffer, "")
      .finally((): void => void (console.warn = warn));
    assert.deepEqual(warnings, [['THREE.GLTFLoader: Unknown extension "KHR_animation_pointer".']]);
    // No surviving track addresses a camera or light property.
    assert.deepEqual(gltf.animations.flatMap((clip: THREE.AnimationClip): THREE.KeyframeTrack[] => clip.tracks), []);
    const mixer: THREE.AnimationMixer = new THREE.AnimationMixer(gltf.scene);
    for (const clip of gltf.animations) mixer.clipAction(clip).play();
    mixer.setTime(0.5);
    const spot: THREE.Object3D | undefined = gltf.scene.getObjectByProperty("isSpotLight", true);
    assert.ok(spot instanceof THREE.SpotLight);
    // Halfway through, the Object Model values would be 45 and 35 degrees.
    assert.equal(spot.intensity, 30);
    assert.ok(Math.abs(spot.angle - Math.PI / 6) < 1e-12);
    assert.ok(Math.abs(spot.penumbra - 0.25) < 1e-12);
  });
});

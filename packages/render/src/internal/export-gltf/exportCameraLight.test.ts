import assert from "node:assert/strict";
import { type GLTF, GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieExport } from "@automovie/exchange";
import type {
  IAutoMovieClip,
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportOutcome,
  IAutoMovieExportProduction,
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieLight,
  IAutoMovieLightBase,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";
import { describe, onTestFinished, test } from "vitest";

import { AutoMovieRenderExport } from "../../delivery";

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

function stage(): IAutoMovieSceneDisplay {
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
  scene: IAutoMovieSceneDisplay,
  options: IAutoMovieExportScene,
  clips: IAutoMovieExportSource.IClip[] = [],
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: options,
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r1", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
        models: [], scenes: [scene], resources: [], clips, production: null, outcomes: [],
        release(): void {},
      }),
    },
  });
  assert.ok(result.success);
  const plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await result.value.prepare();
  // The admission has told its own findings, which the preparation does not repeat.
  return { ...plan, warnings: [...(result.warnings ?? []), ...(plan.warnings ?? [])] };
}

/** Kind, place and operand of each finding, in the order they were told. */
function rows(findings: readonly IAutoMovieExportError[] | undefined): readonly unknown[][] {
  return (findings ?? []).map(({ kind, path, value }: IAutoMovieExportError): unknown[] => [kind, path, value]);
}

describe("staged camera and light delivery", (): void => {
  test("reimports the off-origin frustum, clipping, aim and calibrated photometric parameters", async (): Promise<void> => {
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare(stage(), request);
    assert.ok(plan.success);
    assert.deepEqual(rows(plan.warnings), []);
    const written: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(written.success);
    const gltf: GLTF = await new GLTFLoader().parseAsync(written.value.files[0]!.bytes.buffer, "");
    gltf.scene.updateMatrixWorld(true);
    const camera: THREE.Camera = gltf.cameras[0]!;
    // A 90-degree vertical frustum at depth two is 4 m high and 8 m wide.
    // The tolerance covers trigonometric and projection rounding in binary64.
    for (const [x, y, z, u, v] of [[-3, 2, -2, -1, 1], [5, -2, -2, 1, -1],
      [-3, -2, -2, -1, -1], [5, 2, -2, 1, 1], [1, 0, -2, 0, 0]]) {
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
    assert.equal(point.decay, 2);
    // A point at two metres has a normalized cutoff of one half.
    // The Three recipient squares the quartic attenuation window.
    const squaredRatio: number = (2 / point.distance) ** 2;
    const window: number = 1 - squaredRatio ** 2;
    assert.equal(point.intensity * window * window / 4, 6750 / 1024);
    const edge: number = Math.cos(spot.angle);
    const full: number = Math.cos(spot.angle * (1 - spot.penumbra));
    assert.ok(Math.abs(edge - Math.sqrt(3) / 2) < 1e-12);
    assert.ok(Math.abs(full - Math.sqrt(2 + Math.SQRT2) / 2) < 1e-12);
    for (const light of [spot, point, sun]) {
      assert.equal(light.intensity, 30);
      assert.equal(light.color.r, 1);
      assert.equal(light.color.g, 0.5);
      assert.equal(light.color.b, 0.25);
    }
  });

  test("seeks retimed native camera and punctual motion through independently loaded nodes", async (): Promise<void> => {
    const scene: IAutoMovieSceneDisplay = stage();
    const bound: ReturnType<typeof AutoMovieRenderExport.prepareOptics> = AutoMovieRenderExport.prepareOptics({
      id: "take", duration: 1, clock: { sourceStartSeconds: 1, rate: 2 }, scene,
      shot: {
        camera: "wide",
        cameraMotion: { id: "truck", duration: 3, name: null, loop: "none", tracks: [{
          channel: { kind: "node", node: "wide", path: "translation" },
          interpolation: "linear", times: [0, 3], values: [0, 0, 0, 6, 0, 0],
        }] },
        lightMotions: [{ id: "follow", duration: 3, name: null, loop: "none", tracks: [{
          channel: { kind: "pointer", pointer: "/lights/key/position", valueType: "vec3" },
          interpolation: "linear", times: [1, 3], values: [2, 4, 6, 4, 6, 8],
        }, {
          channel: { kind: "pointer", pointer: "/lights/key/rotation", valueType: "quaternion" },
          interpolation: "linear", times: [1, 3], values: [0, 0, 0, 1, 0, Math.SQRT1_2, 0, Math.SQRT1_2],
        }] }],
      },
    });
    assert.ok(bound.success, JSON.stringify(bound));
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare(scene, {
      ...request, evaluation: { type: "clips", clips: [{ id: "take", start: 0, end: 1 }] },
      allow: [...request.allow, { feature: "animation", loss: "approximated", source: null }],
      limits: { ...request.limits, samples: 4 },
    }, [bound.value]);
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(rows(plan.warnings), []);
    const result: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(result.success);
    const gltf: GLTF = await new GLTFLoader().parseAsync(result.value.files[0]!.bytes.buffer, "");
    const mixer: THREE.AnimationMixer = new THREE.AnimationMixer(gltf.scene);
    mixer.clipAction(gltf.animations[0]!).play();
    mixer.setTime(0.5);
    gltf.scene.updateMatrixWorld(true);
    const spot: THREE.Object3D | undefined = gltf.scene.getObjectByProperty("isSpotLight", true);
    assert.ok(spot instanceof THREE.SpotLight);
    assert.deepEqual(spot.getWorldPosition(new THREE.Vector3()).toArray(), [3, 5, 7]);
    const axis: THREE.Vector3 = spot.target.getWorldPosition(new THREE.Vector3())
      .sub(spot.getWorldPosition(new THREE.Vector3())).normalize();
    // One Float32 quaternion interpolation with a unit-length ray.
    assert.ok(axis.distanceTo(new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2)) < 1e-7);
    assert.ok(new THREE.Vector3(4, 0, -2).project(gltf.cameras[0]!).x === 0);
    assert.equal(spot.intensity, 30);
  });

  test("uses the exact one-sided light cut after a trim, with escaped IDs and degree conversion", (): void => {
    const scene: IAutoMovieSceneDisplay = stage();
    scene.lights[0]!.id = "key/~";
    const clip: IAutoMovieClip = {
      id: "cues", duration: 4, loop: "none", name: null,
      tracks: [{
        channel: { kind: "pointer", pointer: "/lights/key~1~0/intensity", valueType: "scalar" },
        interpolation: "step", times: [0, 2, 4], values: [4, 18, 34],
      }, {
        channel: { kind: "pointer", pointer: "/lights/key~1~0/coneAngle", valueType: "scalar" },
        interpolation: "linear", times: [0, 4], values: [20, 40],
      }],
    };
    const props: AutoMovieRenderExport.IOptics = {
      id: "cue", scene, duration: 1, clock: { sourceStartSeconds: 1, rate: 2 },
      shot: { camera: "wide", cameraMotion: null, lightMotions: [clip] },
    };
    const plan: ReturnType<typeof AutoMovieRenderExport.prepareOptics> = AutoMovieRenderExport.prepareOptics(props);
    assert.ok(plan.success);
    assert.deepEqual(plan.value.channels, [
      { source: ["scene", "stage", "light", "key/~"], path: "intensity", interpolation: "STEP", times: [0.5] },
      { source: ["scene", "stage", "light", "key/~"], path: "coneAngle", interpolation: "LINEAR", times: [] },
    ]);
    for (const side of ["at", "before", "after", "before"] as const) {
      const rows: readonly ArrayLike<number>[] | IAutoMovieExportError = plan.value.sample!(0.5, side);
      assert.ok(!("domain" in rows));
      assert.equal(rows[0]![0], side === "before" ? 4 : 18);
      assert.equal(rows[1]![0], Math.PI / 6);
    }
    const invalid: ReturnType<typeof AutoMovieRenderExport.prepareOptics> = AutoMovieRenderExport.prepareOptics({
      ...props, shot: { ...props.shot, lightMotions: [clip, clip, { ...clip, loop: "repeat" }] },
    });
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map((error: IAutoMovieExportError): string => error.path),
      ["lightMotions[1].tracks[0]", "lightMotions[1].tracks[1]",
        "lightMotions[2].tracks[0]", "lightMotions[2].tracks[1]"]);
  });

  test("moves the field of view of the camera by its address, in radians", (): void => {
    const plan: ReturnType<typeof AutoMovieRenderExport.prepareOptics> = AutoMovieRenderExport.prepareOptics({
      id: "zoom", scene: stage(), duration: 2,
      shot: { camera: "wide", cameraMotion: {
        id: "narrow", duration: 2, loop: "none", name: null,
        tracks: [{ channel: { kind: "pointer", pointer: "/cameras/wide/fovY", valueType: "scalar" },
          interpolation: "linear", times: [0, 2], values: [60, 30] }],
      } },
    });
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(plan.value.channels, [
      { source: ["scene", "stage", "camera", "wide"], path: "yfov", interpolation: "LINEAR", times: [0, 2] },
    ]);
    const rows: readonly ArrayLike<number>[] | IAutoMovieExportError = plan.value.sample!(1, "at");
    assert.ok(!("domain" in rows));
    assert.ok(Math.abs(rows[0]![0]! - Math.PI / 4) < 1e-15);
  });

  test("writes out a blinking and a swinging light to the end of the shot", (): void => {
    function bind(
      loop: IAutoMovieClip["loop"],
      interpolation: IAutoMovieClip["tracks"][number]["interpolation"],
      duration: number,
      times: number[],
      values: number[],
    ): IAutoMovieExportSource.IClip {
      const bound: ReturnType<typeof AutoMovieRenderExport.prepareOptics> = AutoMovieRenderExport.prepareOptics({
        id: "take", scene: stage(), duration: 10,
        shot: { camera: "wide", cameraMotion: null, lightMotions: [{
          id: "cue", duration, loop, name: null,
          tracks: [{ channel: { kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" },
            interpolation, times, values }],
        }] },
      });
      assert.ok(bound.success, JSON.stringify(bound));
      return bound.value;
    }
    function read(clip: IAutoMovieExportSource.IClip, seconds: number, side: "at" | "before" | "after"): number {
      const rows: readonly ArrayLike<number>[] | IAutoMovieExportError = clip.sample!(seconds, side);
      assert.ok(!("domain" in rows));
      return rows[0]![0]!;
    }

    // On for a quarter of a second and off for a quarter: 20 periods in ten seconds.
    const blink: IAutoMovieExportSource.IClip = bind("repeat", "step", 0.5, [0, 0.25], [8, 0]);
    const keys: readonly number[] = blink.channels![0]!.times;
    assert.deepEqual(keys, Array.from({ length: 41 }, (_: unknown, i: number): number => i / 4));
    for (const [i, time] of keys.entries()) {
      assert.equal(read(blink, time, "at"), i % 2 === 0 ? 8 : 0);
      if (i > 0) assert.equal(read(blink, time, "before"), i % 2 === 0 ? 0 : 8);
    }

    // Up in two seconds and down in two: a key at each turn, none doubled.
    const swing: IAutoMovieExportSource.IClip = bind("mirror", "linear", 2, [0, 2], [0, 6]);
    assert.deepEqual(swing.channels![0]!.times, [0, 2, 4, 6, 8, 10]);
    assert.deepEqual([0, 1, 2, 3, 4, 10].map((time: number): number => read(swing, time, "at")), [0, 3, 6, 3, 0, 6]);

    // A key passed backwards gives way to the earlier one.
    const stairs: IAutoMovieExportSource.IClip = bind("mirror", "step", 2, [0, 1], [1, 5]);
    assert.deepEqual(stairs.channels![0]!.times, [0, 1, 3, 5, 7, 9]);
    assert.deepEqual([[3, "before"], [3, "at"], [5, "before"], [5, "at"]].map(
      ([time, side]: (string | number)[]): number => read(stairs, Number(time), side === "at" ? "at" : "before"),
    ), [5, 1, 1, 5]);

    // A saw falls back within one binary32 step before each seam.
    const saw: IAutoMovieExportSource.IClip = bind("repeat", "linear", 4, [0, 4], [0, 8]);
    const times: readonly number[] = saw.channels![0]!.times;
    assert.deepEqual(times.map((time: number): number => Math.round(time)), [0, 4, 4, 8, 8]);
    assert.equal(times[2], 4);
    assert.equal(times[1], 4 - 2 ** -22);
    assert.equal(read(saw, times[1]!, "at"), 8);
    assert.equal(read(saw, 4, "before"), 0);
    assert.equal(read(saw, 4, "at"), 0);
    assert.equal(read(saw, 6, "at"), 4);
  });

  test("retains an exactly playable STEP after inverse cancellation without moving a nearby cut", (): void => {
    const scene: IAutoMovieSceneDisplay = stage();
    for (const at of [0.55, 0.55000001]) {
      const bound: ReturnType<typeof AutoMovieRenderExport.prepareOptics> = AutoMovieRenderExport.prepareOptics({
        id: "take", scene, clock: { sourceStartSeconds: 0.1, rate: 0.9 }, duration: 1,
        shot: { camera: "wide", cameraMotion: null, lightMotions: [{
          id: "cue", duration: 1, loop: "none", name: null,
          tracks: [{
            channel: { kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" },
            interpolation: "step", times: [0, at], values: [10, 20],
          }],
        }] },
      });
      assert.ok(bound.success);
      assert.deepEqual(bound.value.channels![0]!.times, [at === 0.55 ? 0.5 : (at - 0.1) / 0.9]);
      assert.deepEqual(bound.value.sample!(0.5, "before"), [[10]]);
      assert.deepEqual(bound.value.sample!(0.5, "at"), [[at === 0.55 ? 20 : 10]]);
    }
  });

  test("binds both sides of a cropped camera cut with inherited light and visible focus loss", async (): Promise<void> => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished((): void => compiler.close());
    const crop: NonNullable<AutoMovieRenderExport.IStage["crop"]> = {
      left: 0.125, top: 0, right: 0.875, bottom: 1,
    };
    const props: AutoMovieRenderExport.IProduction<IAutoMovieLight[]> = {
      id: "film", revision: "r1", frameRate: { numerator: 24, denominator: 1 },
      timeline: { runtime: 2, entries: [
        { entry: 0, shot: "first", start: 0, played: 1, offset: 0 },
        { entry: 1, shot: "second", start: 1, played: 1, offset: 0 },
      ] },
      acquire(): AutoMovieRenderExport.IPin<IAutoMovieLight[]> {
        return {
          revision: "r1", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
          models: [], resources: [], opening: stage().lights, release(): void {},
          advance(entry: AutoMovieRenderExport.IEntry, opening: IAutoMovieLight[]): IAutoMovieLight[] {
            assert.equal(entry.shot, "first");
            const resolved: ReturnType<typeof compiler.film.lighting> =
              compiler.film.lighting({ lights: opening, seconds: 1, clips: [{
                id: "carry", duration: 1, loop: "none", name: null, tracks: [{
                  channel: { kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" },
                  interpolation: "step", times: [0, 1], values: [30, 48],
                }],
              }] });
            assert.ok(resolved.success);
            return resolved.value;
          },
          stage(entry: AutoMovieRenderExport.IEntry, opening: IAutoMovieLight[]): AutoMovieRenderExport.IStage {
            const scene: IAutoMovieSceneDisplay = stage();
            scene.id = entry.shot;
            scene.lights = opening;
            scene.cameras.push({ ...scene.cameras[0]!, id: "close", fovY: 45 });
            return {
              scene, clip: null, topology: "constant", aspectRatio: 2,
              camera: entry.entry === 0 ? "wide" : "close",
              crop: entry.entry === 0 ? { left: 0, top: 0, right: 1, bottom: 1 } : crop,
              outcomes: entry.entry === 0 ? [{
                source: ["cameraIntent", "focus"], feature: "focus", status: "unsupported", destination: null,
                evidence: [{ type: "unknown", metric: null, reason: "The file holds no focus." }],
              }] : [],
            };
          },
        };
      },
    };
    const source: ReturnType<typeof AutoMovieRenderExport.prepareProduction<IAutoMovieLight[]>> =
      AutoMovieRenderExport.prepareProduction(props);
    assert.ok(source.success);
    const options: IAutoMovieExportProduction = {
      type: "production", production: "film", evaluation: { type: "range", start: 23, end: 25 },
      target: { ...request.target, format: "gltf" }, revision: request.revision, required: request.required,
      budgets: [], limits: request.limits, allow: [...request.allow,
        { source: ["shot", "24", "scene", "second", "crop"], feature: "crop", loss: "unsupported" },
        { source: ["shot", "0", "cameraIntent", "focus"], feature: "focus", loss: "unsupported" }],
    };
    const denied: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
      request: { ...options, allow: options.allow.map((grant: IAutoMovieExportProduction["allow"][number]): IAutoMovieExportProduction["allow"][number] =>
        grant.feature === "crop" ? { ...grant, source: ["shot", "23", "scene", "second", "crop"] } : grant) },
      source: source.value,
    });
    assert.ok(denied.success);
    assert.deepEqual(rows(denied.warnings), []);
    const ungranted: Awaited<ReturnType<typeof denied.value.prepare>> = await denied.value.prepare();
    assert.ok(ungranted.success);
    assert.deepEqual(rows(ungranted.warnings), [
      ["loss", JSON.stringify(["shot", "24", "scene", "second", "crop"]), "crop"],
    ]);
    ungranted.value.dispose();
    const input: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({ request: options, source: source.value });
    assert.ok(input.success, JSON.stringify(input));
    const plan: Awaited<ReturnType<typeof input.value.prepare>> = await input.value.prepare();
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual([...rows(input.warnings), ...rows(plan.warnings)], []);
    const delivery: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(delivery.success);
    const losses: IAutoMovieExportOutcome[] = delivery.value.report.outcomes.filter(
      (row: IAutoMovieExportOutcome): boolean => row.status === "unsupported",
    );
    assert.deepEqual(losses.map((row: IAutoMovieExportOutcome): readonly string[] => row.source), [
      ["shot", "0", "cameraIntent", "focus"], ["shot", "24", "scene", "second", "crop"],
    ]);
    const files: readonly IAutoMovieExportFile[] = delivery.value.files;
    function read(name: string): string {
      const file: IAutoMovieExportFile | undefined = files.find(
        (item: IAutoMovieExportFile): boolean => item.name === name,
      );
      assert.ok(file);
      return new TextDecoder().decode(file.bytes);
    }
    const timeline: { shots: { asset: string; camera: string; crop?: unknown; offset: number }[] } =
      JSON.parse(read("timeline.json"));
    assert.equal(timeline.shots.length, 2);
    for (const [i, shot] of timeline.shots.entries()) {
      assert.equal(shot.offset, i);
      assert.deepEqual(shot.crop, i === 0 ? undefined : crop);
      const doc: {
        nodes: { camera: number }[];
        cameras: { perspective: { yfov: number }; extras?: { crop: unknown } }[];
        extensions: { KHR_lights_punctual: { lights: { intensity: number }[] } };
      } = JSON.parse(read(shot.asset));
      const selected: number = doc.nodes[Number(shot.camera.slice("/nodes/".length))]!.camera;
      assert.equal(doc.cameras[selected]!.perspective.yfov, i === 0 ? Math.PI / 2 : Math.PI / 4);
      for (const [index, camera] of doc.cameras.entries())
        assert.deepEqual(camera.extras, index === selected && i === 1 ? { crop } : undefined);
      assert.equal(doc.extensions.KHR_lights_punctual.lights[0]!.intensity, i === 0 ? 30 : 48);
    }
  });

  test("delivers the stage and names an unapproved cone, a collapsed transition, an unknown aspect or a panel", async (): Promise<void> => {
    async function told(scene: IAutoMovieSceneDisplay, options: IAutoMovieExportScene): Promise<readonly unknown[][]> {
      const plan: Awaited<ReturnType<typeof prepare>> = await prepare(scene, options);
      assert.ok(plan.success, JSON.stringify(plan));
      plan.value.dispose();
      return rows(plan.warnings);
    }
    function light(id: string): string {
      return JSON.stringify(["scene", "stage", "light", id]);
    }
    // The sun transfers exactly and needs no grant.
    assert.deepEqual(await told(stage(), { ...request, allow: [] }), [
      ["loss", light("fill"), "light"], ["loss", light("key"), "light"],
    ]);
    const unframed: Awaited<ReturnType<typeof prepare>> = await prepare(stage(), { ...request, aspectRatio: undefined });
    assert.ok(unframed.success);
    assert.deepEqual(rows(unframed.warnings), [["binding", "aspectRatio", null]]);
    const framed: ReturnType<typeof unframed.value.write> = unframed.value.write();
    assert.ok(framed.success);
    const gltf: GLTF = await new GLTFLoader().parseAsync(framed.value.files[0]!.bytes.buffer, "");
    const camera: THREE.Camera = gltf.cameras[0]!;
    assert.ok(camera instanceof THREE.PerspectiveCamera);
    assert.equal(camera.aspect, 16 / 9);
    const narrow: IAutoMovieSceneDisplay = stage();
    const spot: IAutoMovieLight = narrow.lights[0]!;
    assert.ok(spot.type === "spot");
    spot.coneAngle = 0.01;
    assert.deepEqual(await told(narrow, request), [["binding", "spot", "key"]]);
    const area: IAutoMovieSceneDisplay = stage();
    area.lights.push({ ...area.lights[0]!, type: "area", id: "panel", width: 2, height: 3 });
    assert.deepEqual(await told(area, request), [["loss", light("panel"), "area-light"]]);
    assert.deepEqual(await told(area, {
      ...request, allow: [...request.allow, { source: null, feature: "area-light", loss: "approximated" }],
    }), []);
    const panel: Awaited<ReturnType<typeof prepare>> = await prepare(area, {
      ...request, target: { ...request.target, extensions: ["KHR_lights_punctual", "KHR_materials_emissive_strength"] },
    });
    assert.ok(panel.success);
    const written: ReturnType<typeof panel.value.write> = panel.value.write();
    assert.ok(written.success);
    const lit: GLTF = await new GLTFLoader().parseAsync(written.value.files[0]!.bytes.buffer, "");
    lit.scene.updateMatrixWorld(true);
    const mesh: THREE.Object3D | undefined = lit.scene.getObjectByProperty("isMesh", true);
    assert.ok(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshStandardMaterial);
    assert.equal(mesh.material.emissiveIntensity, 30);
    assert.deepEqual(mesh.material.emissive.toArray(), [1, 0.5, 0.25]);
    // The light turns its panel of 2 by 3 m a quarter around the vertical, and it emits towards -X.
    const position: THREE.BufferAttribute = mesh.geometry.getAttribute("position");
    const corners: THREE.Vector3[] = [0, 1, 2].map((i: number): THREE.Vector3 =>
      new THREE.Vector3().fromBufferAttribute(position, i));
    assert.deepEqual(corners.map((corner: THREE.Vector3): number[] => corner.toArray()), [
      [-1, -1.5, 0], [-1, 1.5, 0], [1, 1.5, 0],
    ]);
    const face: THREE.Vector3 = new THREE.Triangle(
      ...corners.map((corner: THREE.Vector3): THREE.Vector3 => corner.applyMatrix4(mesh.matrixWorld)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3],
    ).getNormal(new THREE.Vector3());
    assert.ok(face.distanceTo(new THREE.Vector3(-1, 0, 0)) < 1e-12);
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryMath, AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotState,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import * as THREE from "three";
import { Group, PerspectiveCamera } from "three";
import { WebGLAttributes } from "three/src/renderers/webgl/WebGLAttributes.js";

import { AutoMovieRenderPopulation, AutoMovieRenderInspection, AutoMovieRenderPreparedModel, AutoMovieRenderScenePass } from "../../index";

import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { createFormationShadowInputs } from "../test/render/createFormationShadowInputs";
import { createScenePassRendererDouble } from "../test/render/createScenePassRendererDouble";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { createModel } from "../test/engine/createModel";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { createFilmProductionCollisionCache } from "../production-admission/createFilmProductionCollisionCache";
import { inspectFilmProduction } from "../production-admission/inspectFilmProduction";
import { bindCollisionInstances } from "../collision-inspection/bindCollisionInstances";
import { readBoundCollisionInstances } from "../collision-inspection/readBoundCollisionInstances";
import type { IAutoMovieRenderBuildPopulationProps } from "../../scene/formation/IAutoMovieRenderBuildPopulationProps";
import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";

import { buildPopulation } from "./buildPopulation";
import { readBoundFormationClip } from "./readBoundFormationClip";
import { updateFormationSortCenter } from "./updateFormationSortCenter";

describe("cues of a population", (): void => {
  test("shared population edit culls around the translation that reaches the instance buffer", (): void => {
    const model = createModel(null);
    model.parts[0]!.geometry = {
      type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 },
    };
    const x = (1 << 24) + 1;
    const population = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      projectionRadii: new Map([[model.id, 0.1]]),
      population: {
        id: "far-origin", model: model.id, count: 1, facingDeg: 0, seed: 7,
        anchor: { x: 0, y: 0, z: 0 },
        layout: { kind: "explicit", transforms: [{
          id: "one", translation: { x, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
        }] },
      },
    });
    const built = AutoMovieRenderPopulation.preparePopulation({
      population, models: new Map([[population.lod[0]!.runtimeModel, model]]),
    });
    const camera = new THREE.OrthographicCamera(-0.08, 0.08, 1, -1, 0.1, 100);
    try {
      assert.ok(built.success);
      const mesh = built.value.object.children[0]!;
      assert.ok(mesh instanceof THREE.InstancedMesh);
      const stored: number = mesh.instanceMatrix.array[12]!;
      assert.equal(stored, x - 1);
      for (const offset of [0, 4, 0]) {
        camera.position.set(stored + offset, 0, 10);
        built.value.update(camera, 720, 0);
        assert.equal(mesh.visible, offset === 0);
        assert.equal(built.value.stats.culled, offset === 0 ? 0 : 1);
      }
    } finally {
      built.value.dispose();
    }
  });

  test("shared population edit follows a hero's visual under a changing nonuniform parent", (): void => {
    const input = createFormationShadowInputs(1, false);
    input.population = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      projectionRadii: new Map([["box", 0.1]]),
      population: {
        id: "scaled-hero", model: "box", count: 1, facingDeg: 0, seed: 7,
        anchor: { x: 0, y: 0, z: 0 },
        layout: { kind: "grid", columns: 1, rows: 1, spacing: { x: 1, z: 1 } },
        heroes: [{ slot: 0, actor: "one" }],
      },
    });
    const parent = new THREE.Group();
    const hero = new THREE.Group();
    const visual = new THREE.Group();
    parent.add(hero);
    hero.add(visual);
    visual.rotation.y = Math.PI / 4;
    input.heroObjects = new Map([["one", hero]]);
    input.heroVisualObjects = new Map([["one", visual]]);
    const runtime = AutoMovieRenderPopulation.buildPopulation(input);
    const camera = new THREE.OrthographicCamera(-0.02, 0.02, 1, -1, 0.1, 100);
    try {
      camera.position.set(0.35, 0, 10);
      for (const scale of [4, 1, 4]) {
        parent.scale.x = scale;
        runtime.update(camera, 720, 0);
        assert.equal(hero.visible, scale === 4);
        assert.equal(runtime.stats.visibleHeroes, scale === 4 ? 1 : 0);
      }
      camera.position.x = 0.45;
      runtime.update(camera, 720, 0);
      assert.equal(hero.visible, false);
      assert.equal(runtime.stats.visibleHeroes, 0);
    } finally {
      runtime.dispose();
    }
  });

  test("shared population edit keeps the edge and detail of a rotated member under a nonuniform parent", (): void => {
    const model = createModel(null);
    model.parts[0]!.geometry = {
      type: "primitive", shape: { type: "box", width: 0.4, height: 0.01, depth: 0.4 },
    };
    const population = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      projectionRadii: new Map([[model.id, 0.284]]),
      population: {
        id: "scaled", model: model.id, count: 1, facingDeg: 0, seed: 7,
        anchor: { x: 0, y: 0, z: 0 },
        layout: { kind: "grid", columns: 1, rows: 1, spacing: { x: 1, z: 1 } },
      },
    });
    const tier = population.lod[0]!;
    population.prototypes[0]!.lod = [
      { ...tier, tier: "near", minimumPixels: 100, deadband: 0 },
      { ...tier, tier: "far", minimumPixels: 0, deadband: 0 },
    ];
    const built = AutoMovieRenderPopulation.preparePopulation({
      population, models: new Map([[tier.runtimeModel, model]]),
    });
    const parent = new THREE.Group();
    const frame = new THREE.Group();
    parent.add(frame);
    frame.add(built.value.object);
    frame.rotation.y = Math.PI / 4;
    parent.scale.x = 4;
    const camera = new THREE.OrthographicCamera(-0.08, 0.08, 1, -1, 0.1, 100);
    try {
      assert.ok(built.success);
      // The front right corner is at 0.8 sqrt(2), inside this narrow window.
      for (const x of [1.1, 2, 0, 1.1]) {
        camera.position.set(x, 0, 10);
        built.value.update(camera, 100, 0);
        assert.equal(built.value.stats.culled, x === 2 ? 1 : 0);
        assert.equal(built.value.stats.visible.near, x === 2 ? 0 : 1);
      }
      parent.scale.x = 1;
      camera.position.x = 0;
      built.value.update(camera, 100, 0);
      assert.equal(built.value.stats.visible.far, 1);
    } finally {
      built.value.dispose();
    }
  });

  test("shared population edit sorts a translucent baked motion across a stationary plane without matrix uploads", (): void => {
    const { motion, staged } = foldStagedTube();
    const model = createSkinnedTubeModel();
    model.materials[0]!.opacity = 0.5;
    const population = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      projectionRadii: new Map([[model.id, 2.1]]),
      population: {
        id: "gliding", model: model.id, count: 1, facingDeg: 0, seed: 7,
        anchor: { x: 0, y: 0, z: 0 },
        layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 1, z: 1 } },
      },
    });
    const id = population.lod[0]!.runtimeModel;
    const built = AutoMovieRenderPopulation.preparePopulation({
      population, models: new Map([[id, model]]),
      cycles: new Map([[id, [{
        ...motion, name: "travel", shown: staged, once: true, samples: 2,
        read(second: number, side: "left" | "right") {
          const sample = motion.read(0, side);
          assert.equal(sample.type, "present");
          const frames = sample.frames.slice();
          for (let i = 2; i < frames.length; i += 7) frames[i] = 2 * second;
          return { ...sample, frames };
        },
      }]]]),
    });
    try {
      assert.ok(built.success);
      const mesh = built.value.object.children[0]!;
      assert.ok(mesh instanceof THREE.InstancedMesh);
      const version = mesh.instanceMatrix.version;
      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
      camera.position.z = 10;
      const swept = mesh.geometry.boundingSphere!.clone();
      const plane = new THREE.Vector3(0, 1, 2);
      const cycle = readBoundFormationClip(mesh)!;
      const scene = new THREE.Scene();
      scene.add(built.value.object);
      const original = mesh.material;
      const inspect = (material: THREE.Material, base: typeof THREE.ShaderLib.physical | THREE.ShaderMaterial): void => {
        const shader = compileMaterialShaderSource(material, base);
        assert.equal(shader.uniforms.automovieCycleTexture, cycle.uniforms.automovieCycleTexture);
        assert.equal(shader.uniforms.automovieCycleAdvance, cycle.uniforms.automovieCycleAdvance);
        assert.equal(shader.uniforms.automovieCycleTurn, cycle.uniforms.automovieCycleTurn);
        assert.match(shader.vertexShader, /automovieCycle \* vec4\(transformed/);
        if (base.vertexShader.includes("<beginnormal_vertex>"))
          assert.match(shader.vertexShader, /mat3\(automovieCycle\) \* objectNormal/);
      };
      const passes: string[] = [];
      const renderer = createScenePassRendererDouble((): void => {
        const material: THREE.Material = Array.isArray(mesh.material) ? mesh.material[0]! : mesh.material;
        const pass = material instanceof THREE.ShaderMaterial ? "outline"
          : material instanceof THREE.MeshNormalMaterial ? "normal" : "beauty";
        passes.push(pass);
        inspect(material, material instanceof THREE.ShaderMaterial ? material :
          pass === "normal" ? THREE.ShaderLib.normal : THREE.ShaderLib.physical);
      });
      for (const second of [0, 2, 0.5, 1.5, 2, 0]) {
        built.value.update(camera, 720, second);
        assert.ok(mesh.visible);
        const center = mesh.boundingSphere!.center.clone().applyMatrix4(mesh.matrixWorld);
        assert.equal(center.project(camera).z < plane.clone().project(camera).z, second > 1);
        assert.equal(mesh.instanceMatrix.version, version);
        assert.deepEqual(mesh.geometry.boundingSphere, swept);
      }
      const positions = mesh.geometry.getAttribute("position");
      const getX = positions.getX;
      let visits = 0;
      positions.getX = (index: number): number => {
        ++visits;
        return getX.call(positions, index);
      };
      try {
        camera.position.z = 12;
        built.value.update(camera, 720, 0);
        assert.equal(visits, 0);
        built.value.update(camera, 720, 2);
        assert.equal(visits, positions.count);
        built.value.update(camera, 720, 3);
        assert.equal(visits, positions.count);
        const take = cycle.active;
        const { automovieCycleAdvance: advance, automovieCycleTurn: turn } = cycle.uniforms;
        const savedAdvance = advance.value;
        const savedTurn = turn.value;
        try {
          const batch = {};
          cycle.active = { ...take, once: false };
          advance.value = 0;
          turn.value = 0;
          updateFormationSortCenter(mesh, batch);
          visits = 0;
          advance.value = -0;
          updateFormationSortCenter(mesh, batch);
          assert.equal(visits, positions.count);
          turn.value = -0;
          updateFormationSortCenter(mesh, batch);
          updateFormationSortCenter(mesh, batch);
          assert.equal(visits, positions.count * 2);
        } finally {
          cycle.active = take;
          advance.value = savedAdvance;
          turn.value = savedTurn;
          mesh.boundingSphere = null;
          built.value.update(camera, 720, 3);
        }
      } finally {
        positions.getX = getX;
      }
      try {
        for (const pass of ["beauty", "normal", "outline"]) {
          AutoMovieRenderScenePass.render(renderer, scene, camera, null, pass);
          assert.equal(mesh.material, original);
        }
        assert.deepEqual(passes, ["beauty", "normal", "outline"]);
        inspect(mesh.customDepthMaterial!, THREE.ShaderLib.depth);
        inspect(mesh.customDistanceMaterial!, THREE.ShaderLib.distance);
      } finally {
        AutoMovieRenderScenePass.release(renderer);
      }
    } finally {
      built.value.dispose();
    }
  });

  test("shared population edit includes the travel of a one-shot clip in a mirrored member's bounds", (): void => {
    const { motion, staged } = foldStagedTube();
    const population = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      projectionRadii: new Map([["tube", 2.1]]),
      population: {
        id: "travelling", model: "tube", count: 1, facingDeg: 0, seed: 7,
        anchor: { x: 0, y: 0, z: 0 },
        layout: { kind: "explicit", transforms: [{
          id: "one", translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: -2, y: 1, z: 1 },
        }] },
      },
    });
    const tier = population.lod[0]!;
    const id: string = tier.runtimeModel;
    population.prototypes[0]!.lod = [
      { ...tier, tier: "near", minimumPixels: 2400, deadband: 0 },
      { ...tier, tier: "far", minimumPixels: 0, deadband: 0 },
    ];
    let reads: number = 0;
    const built = AutoMovieRenderPopulation.preparePopulation({
      population,
      models: new Map([[id, createSkinnedTubeModel()]]),
      cycles: new Map([[id, [{
        ...motion, name: "travel", shown: staged, once: true, samples: 2,
        read(second: number, side: "left" | "right") {
          ++reads;
          const sample = motion.read(0, side);
          assert.equal(sample.type, "present");
          const frames: Float64Array = sample.frames.slice();
          for (let i: number = 0; i < frames.length; i += 7) frames[i] = 5 * second;
          return { ...sample, frames };
        },
      }]]]),
    });
    const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 3, -1, 0.1, 100);
    try {
      assert.ok(built.success);
      const mesh = built.value.object.children[0]!;
      assert.ok(mesh instanceof THREE.InstancedMesh);
      const prepared: number = reads;
      for (const second of [2, 0, 1, 2, 1, 0]) {
        // The mirrored twofold scale carries the root ten metres to the left per second.
        camera.position.set(-10 * second, 0, 10);
        built.value.update(camera, 720, second);
        assert.equal(built.value.stats.culled, 0);
        // At 180 px/m the twofold rest diameter would cover 1512 px.
        // The translated clip crosses the detail threshold.
        assert.equal(built.value.stats.visible.near, 1);
        assert.equal(mesh.visible, true);
        assert.ok(mesh.geometry.boundingBox!.containsPoint(new THREE.Vector3(5 * second, 1, 0)));
        assert.equal(reads, prepared);
      }
      camera.zoom = 0.1;
      built.value.update(camera, 720, 0);
      assert.equal(built.value.stats.visible.far, 1);
      assert.equal(reads, prepared);
      camera.zoom = 1;
      camera.position.x = 100;
      built.value.update(camera, 720, 2);
      assert.equal(built.value.stats.culled, 1);
    } finally {
      built.value.dispose();
    }
  });

  test("shared population edit sorts transparent exceptions individually and restores a failed pass", (): void => {
    const model = createModel(null);
    model.materials[0]!.opacity = 0.5;
    const population = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      projectionRadii: new Map([[model.id, 0.5]]),
      population: {
        id: "cards", model: model.id, count: 2, facingDeg: 0, seed: 7,
        anchor: { x: 0, y: 0, z: 0 },
        layout: { kind: "explicit", transforms: [0, 1].map((slot: number) => ({
          id: "card-" + slot, translation: { x: 0, y: 0, z: slot },
          rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: -1, y: 1, z: 1 },
        })) },
      },
    });
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.z = 10;
    const scene: THREE.Scene = new THREE.Scene();
    const alone = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 0.2),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5 }));
    alone.scale.x = -1;
    const prepared = AutoMovieRenderPreparedModel.prepare(model);
    const copy = prepared.instantiate();
    const independent = copy.model.object;
    independent.scale.x = -1;
    const ray = new THREE.Raycaster(new THREE.Vector3(0.05, 0.1, 10), new THREE.Vector3(0, 0, -1));
    try {
      for (const failure of ["missing device", "allocation failed", "context lost"]) {
        const built = AutoMovieRenderPopulation.preparePopulation({
          population,
          models: new Map([[population.lod[0]!.runtimeModel, model]]),
          slotMotions: [{
            id: "pass", formation: population.id, slots: [1], start: 0, end: 1, easing: "linear",
            from: { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 },
            to: { present: true, offset: { x: 0, y: 0, z: -2 }, facingOffsetDeg: 0 },
          }],
        });
        const runtime = built.value;
        const renderer = createScenePassRendererDouble((): never => { throw new Error(failure); });
        let released: number = 0;
        try {
          assert.ok(built.success);
          scene.add(runtime.object);
          const [fixed, moving] = runtime.object.children;
          assert.ok(fixed instanceof THREE.InstancedMesh && moving instanceof THREE.InstancedMesh);
          assert.deepEqual([fixed.userData.automovieSlots, moving.userData.automovieSlots], [[0], [1]]);
          const materials = moving.material;
          assert.ok(Array.isArray(materials) && materials[0]!.transparent);
          moving.addEventListener("dispose", (): void => { ++released; });
          moving.geometry.addEventListener("dispose", (): void => { ++released; });
          materials[0]!.addEventListener("dispose", (): void => { ++released; });
          const version: number = fixed.instanceMatrix.version;
          for (const [second, z] of [[0, 1], [1, -1], [0, 1]] as const) {
            runtime.update(camera, 720, second);
            alone.position.z = z;
            alone.updateMatrixWorld();
            independent.position.z = z;
            independent.updateMatrix();
            independent.updateMatrixWorld(true);
            const matrix = new THREE.Matrix4();
            moving.getMatrixAt(0, matrix);
            matrix.premultiply(moving.matrixWorld);
            assert.deepEqual(matrix.elements.map((x) => x + 0), alone.matrixWorld.elements.map((x) => x + 0));
            const a: THREE.Intersection = ray.intersectObject(independent)[0]!;
            const b: THREE.Intersection = ray.intersectObject(moving)[0]!;
            assert.equal(b.instanceId, 0);
            assert.equal(b.distance, a.distance);
            assert.deepEqual(b.point, a.point);
            assert.deepEqual(b.face!.normal, a.face!.normal);
            // BoxGeometry starts the same +Z triangle at its top left.
            // Compare the corners independently and intersect in the same
            // cyclic order so the watertight barycentric sum is identical.
            const boxHit = ray.intersectObject(alone)[0]!;
            const corners = (hit: THREE.Intersection, geometry: THREE.BufferGeometry) =>
              [hit.face!.a, hit.face!.b, hit.face!.c].map((index) =>
                new THREE.Vector3().fromBufferAttribute(geometry.getAttribute("position"), index));
            const [top, bottom, right] = corners(boxHit, alone.geometry);
            assert.deepEqual(corners(b, moving.geometry), [bottom, right, top]);
            const local = ray.ray.clone().applyMatrix4(alone.matrixWorld.clone().invert());
            const hit = local.intersectTriangle(bottom!, right!, top!, true, new THREE.Vector3());
            assert.ok(hit);
            assert.equal(b.distance, hit.applyMatrix4(alone.matrixWorld).distanceTo(ray.ray.origin));
            assert.deepEqual(b.face!.normal.toArray().map((n) => n + 0),
              boxHit.face!.normal.toArray().map((n) => n + 0));
            assert.equal(fixed.instanceMatrix.version, version);
            // The renderer sorts each draw at the centre of its own sphere.
            if (fixed.boundingSphere === null) fixed.computeBoundingSphere();
            assert.equal(moving.boundingSphere!.center.z - fixed.boundingSphere!.center.z, z);
          }
          for (const pass of ["beauty", "normal", "outline"]) {
            assert.throws(() => AutoMovieRenderScenePass.render(renderer, scene, camera, null, pass),
              (error: unknown) => error instanceof Error && error.message === failure);
            assert.equal(moving.material, materials);
            assert.equal(renderer.shadowMap.enabled, true);
          }
        } finally {
          AutoMovieRenderScenePass.release(renderer);
          runtime.dispose();
          runtime.dispose();
        }
        assert.equal(released, 3);
        assert.equal(scene.children.length, 0);
      }
    } finally {
      alone.geometry.dispose();
      alone.material.dispose();
      copy.dispose();
      prepared.dispose();
    }
  });

  test("picks each original rigid part, preserving the slot across tier changes and withdrawal", (): void => {
    const { runtime, near, far, draw }: IPopulationFixture = prepareFixture();
    const scene: THREE.Scene = new THREE.Scene();
    const parent: THREE.Group = new THREE.Group();
    parent.name = "named parent";
    scene.add(parent);
    parent.add(runtime.object);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    function paths(seconds: number, distance: number): string[] {
      draw(seconds, distance);
      camera.position.set(3, 0, distance);
      camera.updateMatrixWorld();
      const pick: ReturnType<typeof AutoMovieRenderInspection.pick> =
        AutoMovieRenderInspection.pick({ scene, camera, point: { u: 0.5, v: 0.5 } });
      assert.deepEqual(pick.skipped, []);
      return pick.hits.map(({ path }) => path);
    }
    try {
      const expected: string[] = ["part-1", "second-box", "third-box"].map(
        (part: string): string => "population:sparse-matrices/slot/1/part/" + part,
      );
      assert.deepEqual(paths(2.5, 10), expected);
      // The mask reads the member behind each instance, without the hero in slot 3.
      assert.deepEqual([near.userData.automovieSlots, far.userData.automovieSlots], [[0, 1, 2], [0, 1, 2]]);
      assert.ok(Array.isArray(near.material));
      near.material[2]!.visible = false;
      assert.deepEqual(paths(2.5, 10), expected.slice(0, 2));
      near.material[2]!.visible = true;
      const middle: THREE.GeometryGroup = near.geometry.groups[1]!;
      near.geometry.setDrawRange(middle.start, middle.count);
      assert.deepEqual(paths(2.5, 10), [expected[1]]);
      near.geometry.setDrawRange(0, Infinity);
      assert.deepEqual(paths(2.5, 30), expected);
      const bound: ReturnType<typeof readBoundCollisionInstances> = readBoundCollisionInstances(far);
      assert.ok(bound);
      bindCollisionInstances(far, { ...bound, slots: [0, 2, 1] });
      assert.deepEqual(paths(2.5, 30), expected.map(
        (path: string): string => path.replace("/slot/1/", "/slot/2/"),
      ));
      assert.deepEqual(paths(2.5, 10), expected);
      assert.deepEqual(paths(8, 10), []);
      assert.deepEqual(paths(2.5, 10), expected);
    } finally {
      runtime.dispose();
    }
  });

  test("names a cue whose motion no model repeats and picks the members at rest", (): void => {
    const built: ReturnType<typeof buildPopulation> = buildPopulation(createFormationShadowInputs(1, true));
    assert.ok(!built.success);
    assert.deepEqual(built.errors.map(({ path }) => path), ["$input.motions[0].motion", "$input.motions[1].motion"]);
    const runtime: IAutoMovieRenderPopulationObject = built.value;
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(runtime.object);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.z = 10;
    try {
      runtime.update(camera, 720, 0);
      const pick: ReturnType<typeof AutoMovieRenderInspection.pick> =
        AutoMovieRenderInspection.pick({ scene, camera, point: { u: 0.5, v: 0.5 } });
      assert.equal(pick.hits.length, 3);
      assert.deepEqual(pick.skipped, []);
    } finally {
      runtime.dispose();
    }
  });

  test("retains held placements and upload versions through camera changes and rewind", (): void => {
    const { runtime, near, far, hero, draw } = prepareFixture();
    try {
      draw(2.5);
      assert.equal(near.visible, true);
      assert.equal(far.visible, false);
      assert.equal(hero.visible, true);
      assert.deepEqual([runtime.stats.visible, runtime.stats.visibleHeroes], [{ near: 3, far: 0 }, 1]);
      assert.deepEqual(readSlot(near, 1), [3, 0, 0, 1]);
      assert.deepEqual(readSlot(far, 1), [3, 0, 0, 1]);

      const nearMatrices: ArrayLike<number> = near.instanceMatrix.array.slice();
      const farMatrices: ArrayLike<number> = far.instanceMatrix.array.slice();
      const heldVersions: readonly [number, number] = versions(near, far);
      draw(2.5, 30);
      assert.equal(near.visible, false);
      assert.equal(far.visible, true);
      assert.deepEqual([runtime.stats.visible, runtime.stats.visibleHeroes], [{ near: 0, far: 3 }, 1]);
      draw(3);
      draw(2.75);
      assert.deepEqual([runtime.stats.visible, runtime.stats.visibleHeroes], [{ near: 3, far: 0 }, 1]);
      assert.deepEqual(near.instanceMatrix.array, nearMatrices);
      assert.deepEqual(far.instanceMatrix.array, farMatrices);
      assert.deepEqual(versions(near, far), heldVersions);

      draw(2.75, 10, 20);
      assert.equal(near.visible, false);
      assert.equal(far.visible, false);
      assert.equal(hero.visible, false);
      assert.equal(runtime.stats.culled, 3);
      assert.deepEqual(versions(near, far), heldVersions);
      draw(2.5);
      assert.deepEqual([runtime.stats.visible, runtime.stats.visibleHeroes], [{ near: 3, far: 0 }, 1]);
      assert.deepEqual(versions(near, far), heldVersions);
    } finally {
      runtime.dispose();
    }
  });

  test("writes a held exception once per tier through a 240-frame hold and not at all on its replay", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      // From 2 s the cue holds its 4 m offset and the base line is unchanged
      // until the column cue at 4 s, so every frame of the hold encodes the
      // same matrix: the first frame writes and flags it once per tier, the
      // rest flag nothing. Each written slot raises its tier's upload version,
      // so unconditional writes would cost 240 versions per tier per pass.
      const frames: number[] = Array.from(
        { length: 240 },
        (_, index: number): number => 2 + index / 120,
      );
      const before: readonly [number, number] = versions(near, far);
      for (const seconds of frames) draw(seconds);
      const held: readonly [number, number] = versions(near, far);
      assert.deepEqual([held[0] - before[0], held[1] - before[1]], [1, 1]);
      assert.deepEqual(readSlot(near, 1), [3, 0, 0, 1]);
      for (const seconds of frames) draw(seconds);
      for (const seconds of [...frames].reverse()) draw(seconds);
      assert.deepEqual(versions(near, far), held);
      assert.deepEqual(readSlot(far, 1), [3, 0, 0, 1]);
    } finally {
      runtime.dispose();
    }
  });

  test("shared population edit writes no matrix elements for an unchanged interpolated turn", (): void => {
    const { runtime, near, draw } = prepareFixture({ x: 0, y: 0, z: 1, w: 0 });
    const matrices: THREE.InstancedBufferAttribute = near.instanceMatrix;
    const original: THREE.TypedArray = matrices.array;
    try {
      draw(1.5, 30);
      const version: number = matrices.version;
      const before: THREE.TypedArray = original.slice();
      upload(near);
      const writes: number[] = [];
      matrices.array = new Proxy(original, {
        get: (array, key) => Reflect.get(array, key, array),
        set(array, key, value): boolean {
          writes.push(Number(key));
          return Reflect.set(array, key, value);
        },
      });
      draw(1.5, 30);
      assert.deepEqual(writes, []);
      assert.equal(matrices.version, version);
      assert.deepEqual(matrices.updateRanges, []);
      assert.deepEqual(original, before);
      draw(1.75, 30);
      assert.deepEqual(writes, Array.from({ length: 16 }, (_, i) => 16 + i));
      assert.equal(matrices.version, version + 1);
      assert.deepEqual(matrices.updateRanges, [{ start: 16, count: 16 }]);
      assert.equal(original[28], 2);
    } finally {
      matrices.array = original;
      runtime.dispose();
    }
  });

  test("shared population edit sends one changed slot through Three after a pending first upload", (): void => {
    const { runtime, near, far, draw } = prepareFixture({ x: 0, y: 0, z: 1, w: 0 });
    const matrices: THREE.InstancedBufferAttribute = near.instanceMatrix;
    const received: Float32Array = new Float32Array(matrices.array.length);
    const calls: number[][] = [];
    // Use the installed renderer's upload logic. Only the device is simulated.
    const attributes: WebGLAttributes = new WebGLAttributes({
      createBuffer: () => ({}),
      bindBuffer: () => {},
      deleteBuffer: () => {},
      bufferData(_type: number, data: Float32Array): void {
        received.set(data);
        calls.push([0, data.byteLength]);
      },
      bufferSubData(
        _type: number, byteOffset: number, data: Float32Array, start = 0, count = data.length,
      ): void {
        received.set(data.subarray(start, start + count), byteOffset / data.BYTES_PER_ELEMENT);
        calls.push([byteOffset, count * data.BYTES_PER_ELEMENT]);
      },
    } as unknown as WebGL2RenderingContext);
    try {
      draw(4.5);
      assert.deepEqual(matrices.updateRanges, [{ start: 0, count: 48 }]);
      attributes.update(matrices, 0);
      assert.deepEqual(calls, [[0, 192]]);
      assert.deepEqual(received, matrices.array);
      assert.deepEqual(matrices.updateRanges, []);
      draw(1.5, 30);
      attributes.update(far.instanceMatrix, 0);
      const version: number = matrices.version;
      draw(1.5, 30);
      assert.equal(matrices.version, version);
      attributes.update(far.instanceMatrix, 0);
      draw(1.75, 30);
      attributes.update(far.instanceMatrix, 0);
      assert.deepEqual(calls, [[0, 192], [0, 192], [64, 64]]);
      assert.deepEqual(received, matrices.array);
    } finally {
      attributes.remove(matrices);
      runtime.dispose();
    }
  });

  test("shared population edit writes a turning slot once across repeated times, culling and tier changes", (): void => {
    const { runtime, near, far, draw }: IPopulationFixture =
      prepareFixture({ x: 0, y: 0, z: 1, w: 0 });
    try {
      const matrices: THREE.InstancedBufferAttribute = near.instanceMatrix;
      assert.equal(far.instanceMatrix, matrices);
      const moved = [{ start: 16, count: 16 }];
      draw(0.5);
      // Three uploads the whole array on first use, even with queued edits.
      matrices.onUploadCallback();
      assert.deepEqual(matrices.updateRanges, []);
      const initial: number = matrices.version;
      draw(1.5, 30);
      assert.equal(far.visible, true);
      const first: number = matrices.version;
      assert.equal(first, initial + 1);
      const halfway = matrices.array.slice();
      // The member at x = -1 moves two metres and turns a quarter circle.
      assert.equal(halfway[16 + 12], 1);
      assert.equal(halfway[16 + 1], 1);
      assert.deepEqual(matrices.updateRanges, moved);
      draw(1.5, 30);
      assert.equal(matrices.version, first);
      assert.deepEqual(matrices.updateRanges, moved);
      assert.deepEqual(upload(far), moved);
      draw(1.5, 30);
      draw(1.5, 10);
      assert.equal(near.visible, true);
      assert.equal(matrices.version, first);
      assert.deepEqual(matrices.updateRanges, []);
      assert.deepEqual(matrices.array, halfway);

      draw(1.75, 10, 20);
      assert.equal(runtime.stats.culled, 3);
      assert.equal(matrices.version, first + 1);
      assert.equal(matrices.array[16 + 12], 2);
      assert.notEqual(matrices.array[16 + 1], halfway[16 + 1]);
      assert.deepEqual(matrices.array.slice(0, 16), halfway.slice(0, 16));
      assert.deepEqual(matrices.array.slice(32), halfway.slice(32));
      draw(1.75, 30);
      assert.equal(matrices.version, first + 1);
      assert.deepEqual(upload(far), moved);
      draw(4.5);
      draw(1.5);
      assert.deepEqual(matrices.array, halfway);
      assert.deepEqual(upload(near), [{ start: 0, count: 48 }]);
    } finally {
      runtime.dispose();
    }
  });

  test("shared population edit updates the sorting and ray bounds of every tier only on movement", (): void => {
    const { runtime, near, far, draw }: IPopulationFixture = prepareFixture();
    try {
      draw(0.5);
      for (const mesh of [near, far]) {
        mesh.computeBoundingBox();
        mesh.computeBoundingSphere();
      }
      const sphere: THREE.Sphere | null = near.boundingSphere;
      draw(0.5, 30);
      assert.equal(near.boundingSphere, sphere);
      // The ray misses the old sphere. The new slot at x = 3 must be picked
      // even on the tier that was hidden while it moved.
      const ray: THREE.Raycaster = new THREE.Raycaster(
        new THREE.Vector3(3, 0, 10),
        new THREE.Vector3(0, 0, -1),
      );
      draw(2.5, 30);
      for (const mesh of [far, near]) {
        assert.equal(mesh.boundingBox, null);
        const hits: THREE.Intersection[] = ray.intersectObject(mesh);
        assert.equal(hits[0]?.instanceId, 1);
        assert.ok(mesh.boundingSphere!.containsPoint(new THREE.Vector3(3, 0, 0)));
      }
      // The next arrangement stands along z, so the old sphere is given up.
      const moved: THREE.Sphere | null = near.boundingSphere;
      draw(4.5);
      for (const mesh of [near, far]) {
        assert.notEqual(mesh.boundingSphere, moved);
        assert.equal(mesh.boundingBox, null);
        assertEnclosed(mesh);
      }
    } finally {
      runtime.dispose();
    }
  });

  test("shared population edit of one member reads no other instance to bound, sort and pick the batch", (): void => {
    function editOne(count: number): void {
      const model = createModel(null);
      const population = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        projectionRadii: new Map([[model.id, 2]]),
        population: {
          id: "row", model: model.id, count, facingDeg: 0, seed: 7,
          anchor: { x: 0, y: 0, z: 0 },
          // Every other member is mirrored and twice as wide.
          layout: { kind: "explicit", transforms: Array.from({ length: count }, (_, slot) => ({
            id: `one-${slot}`, translation: { x: slot / 4, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: slot % 2 ? -2 : 1, y: 1, z: 1 },
          })) },
        },
      });
      const built = AutoMovieRenderPopulation.preparePopulation({
        population, models: new Map([[population.lod[0]!.runtimeModel, model]]),
        slotMotions: [{
          id: "aside", formation: population.id, slots: [0, 1], start: 0, end: 1, easing: "linear",
          from: { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 },
          to: { present: true, offset: { x: 0, y: 0, z: 40 }, facingOffsetDeg: 90 },
        }],
      });
      const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
      camera.position.z = 100;
      const ray: THREE.Raycaster = new THREE.Raycaster();
      try {
        assert.ok(built.success);
        const meshes = built.value.object.children.map((child): THREE.InstancedMesh => {
          assert.ok(child instanceof THREE.InstancedMesh);
          return child;
        });
        // One batch as stated and one mirrored, whatever the count.
        assert.equal(meshes.length, 2);
        let reads: number = 0;
        for (const second of [0, 0.25, 1, 0.5]) {
          for (const mesh of meshes)
            mesh.getMatrixAt = function (index: number, matrix: THREE.Matrix4): ReturnType<THREE.InstancedMesh["getMatrixAt"]> {
              ++reads;
              return THREE.InstancedMesh.prototype.getMatrixAt.call(this, index, matrix);
            };
          built.value.update(camera, 720, second);
          // The renderer asks for the sphere of every draw that it sorts.
          for (const mesh of meshes) if (mesh.boundingSphere === null) mesh.computeBoundingSphere();
          assert.equal(reads, 0, `${reads} instances of ${count} were read`);
          for (const [slot, mesh] of meshes.entries()) {
            Reflect.deleteProperty(mesh, "getMatrixAt");
            assertEnclosed(mesh);
            ray.set(new THREE.Vector3(slot / 4, 40 * second, 40 * second + 10), new THREE.Vector3(0, -40 * second, -10).normalize());
            assert.ok(ray.intersectObject(mesh).some(({ instanceId }) => instanceId === 0));
          }
        }
      } finally {
        built.value.dispose();
      }
    }
    for (const count of [8, 16]) editOne(count);
  });

  test("shared population edit snapshots a held tilt even when its source is edited in place", (): void => {
    const tilt = { x: 0, y: 0, z: 1, w: 0 };
    const { runtime, near, draw }: IPopulationFixture = prepareFixture(tilt);
    try {
      draw(2.5);
      const { instanceMatrix } = near;
      const held: number = instanceMatrix.version;
      assert.equal(instanceMatrix.array[16], -1);
      tilt.x = -0;
      draw(2.5);
      assert.equal(instanceMatrix.version, held + 1);
      tilt.z = 0;
      tilt.w = 1;
      draw(2.5);
      assert.equal(instanceMatrix.array[16], 1);
      assert.equal(instanceMatrix.version, held + 2);
    } finally {
      runtime.dispose();
    }
  });

  test("bounds pending matrix ranges while a moving exception is culled", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      draw(0.5);
      upload(near);
      for (let step: number = 1; step <= 480; ++step) {
        draw(step % 2 ? 1.25 : 1.75, 10, 20);
        assert.equal(near.visible || far.visible, false);
        assert.equal(near.instanceMatrix.updateRanges.length, 1);
      }
      const latest = readSlot(near, 1);
      draw(1.75, 30);
      assert.equal(far.visible, true);
      assert.deepEqual(readSlot(far, 1), latest);
      assert.deepEqual(upload(far), [{ start: 16, count: 16 }]);
      draw(1.25);
      assert.notDeepEqual(readSlot(near, 1), latest);
      assert.deepEqual(upload(near), [{ start: 16, count: 16 }]);
      draw(4.5);
      draw(1.75);
      draw(1.25);
      assert.deepEqual(near.instanceMatrix.updateRanges, [{ start: 0, count: 48 }]);
    } finally {
      runtime.dispose();
    }
  });

  test("uploads only a moved exception's slot, and the whole buffer after an arrangement rewrite", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      draw(0.5);
      upload(near);
      // The step-aside cue moves slot 1 (instance index 1) between 1 s and 2 s:
      // one 16-element matrix for both tiers, at elements 16..31.
      draw(1.5);
      assert.equal(near.instanceMatrix, far.instanceMatrix);
      assert.deepEqual(upload(near), [{ start: 16, count: 16 }]);
      // No change uploads nothing.
      draw(1.5);
      assert.equal(near.instanceMatrix.updateRanges.length, 0);
      // The column cue rewrites every member; the exception merges into it.
      draw(4.5);
      assert.deepEqual(upload(near), [{ start: 0, count: 48 }]);
      // A sparse write left pending by one update must not narrow a rewrite
      // that a second update makes before the renderer uploads.
      draw(1.25);
      draw(4.25);
      assert.deepEqual(upload(near), [{ start: 0, count: 48 }]);
      // And a rewrite left pending keeps a later sparse write inside it.
      draw(1.25);
      draw(1.75);
      assert.deepEqual(upload(near), [{ start: 0, count: 48 }]);
      draw(1.5);
      assert.deepEqual(upload(near), [{ start: 16, count: 16 }]);
    } finally {
      runtime.dispose();
    }
  });

  test("updates both tiers for changing offsets, reform and sparse presence while retaining slot identity", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      draw(0.5);
      assert.deepEqual(readSlot(near, 1), [-1, 0, 0, 1]);
      const initial: readonly [number, number] = versions(near, far);
      draw(1.5);
      assert.deepEqual(readSlot(near, 1), [1, 0, 0, 1]);
      assert.deepEqual(readSlot(far, 1), [1, 0, 0, 1]);
      assert.deepEqual(versions(near, far), [initial[0] + 1, initial[1] + 1]);

      draw(2.5);
      const beforeReform: readonly [number, number] = versions(near, far);
      draw(4.5);
      // The line's middle left slot starts at x = -1, z = 0 and the
      // ten-metre column puts it at x = 0, z = 10. Its 4 m offset holds.
      assert.deepEqual(readSlot(near, 1), [3.5, 0, 5, 1]);
      assert.deepEqual(readSlot(far, 1), [3.5, 0, 5, 1]);
      assert.deepEqual(readSlot(near, 2), [0.5, 0, 10, 1]);
      assert.ok(near.instanceMatrix.version > beforeReform[0]);
      assert.ok(far.instanceMatrix.version > beforeReform[1]);
      const firstReform: readonly [number, number] = versions(near, far);
      draw(6.5);
      // The same target and progress now start from a twenty-metre column.
      assert.deepEqual(readSlot(near, 1), [4, 0, 15, 1]);
      assert.deepEqual(readSlot(far, 1), [4, 0, 15, 1]);
      assert.ok(near.instanceMatrix.version > firstReform[0]);
      assert.ok(far.instanceMatrix.version > firstReform[1]);
      draw(4.5);
      assert.deepEqual(readSlot(near, 1), [3.5, 0, 5, 1]);
      assert.deepEqual(readSlot(far, 1), [3.5, 0, 5, 1]);

      draw(7.5);
      const beforeRemoval: readonly [number, number] = versions(near, far);
      draw(8.25);
      assert.deepEqual(readSlot(near, 1), [4, 0, 10, 0]);
      assert.deepEqual(readSlot(far, 1), [4, 0, 10, 0]);
      assert.deepEqual(versions(near, far), [
        beforeRemoval[0] + 1,
        beforeRemoval[1] + 1,
      ]);
      assert.equal(runtime.stats.removed, 1);
      draw(8.5);
      assert.deepEqual(versions(near, far), [
        beforeRemoval[0] + 1,
        beforeRemoval[1] + 1,
      ]);
      draw(7.5);
      assert.deepEqual(readSlot(near, 1), [4, 0, 10, 1]);
      assert.deepEqual(readSlot(far, 1), [4, 0, 10, 1]);
      assert.deepEqual(versions(near, far), [
        beforeRemoval[0] + 2,
        beforeRemoval[1] + 2,
      ]);
      assert.equal(runtime.stats.removed, 0);
      // The rewrite composes each slot once and copies it across tiers; the
      // exceptions then reach every tier alike, so the tiers stay identical.
      assert.deepEqual(near.instanceMatrix.array, far.instanceMatrix.array);
      assert.deepEqual(
        readBoundCollisionInstances(near)?.slots,
        [0, 1, 2],
      );
      assert.deepEqual(
        readBoundCollisionInstances(far)?.slots,
        [0, 1, 2],
      );
    } finally {
      runtime.dispose();
    }
  });

  test("scales 100 and 300 slots across advance, progressing reform, held reform and sparse exceptions with identical tiers", (): void => {
    for (const total of [100, 200, 300]) {
      const input: IAutoMovieRenderBuildPopulationProps = createFormationShadowInputs(
        total,
        false,
      );
      const originalTier: IAutoMovieCompiledFormationLod = input.population.lod[0]!;
      input.population =
        AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
          population: {
            id: `crowd-${total}`,
            model: "box",
            count: total,
            layout: {
              kind: "grid", rows: 1, columns: total, spacing: { x: 1, z: 1 },
            },
            anchor: { x: 0, y: 0, z: 0 },
            facingDeg: 0,
            seed: 13,
            heroes: [{ slot: total - 1, actor: "hero-lead" }],
          },
          projectionRadii: new Map([["box", 0.25]]),
        });
      input.population.prototypes[0]!.lod = [
        { ...originalTier, tier: "near", minimumPixels: 24, deadband: 0.1 },
        { ...originalTier, tier: "far", minimumPixels: 0, deadband: 0 },
      ];
      input.heroObjects = new Map([["hero-lead", new THREE.Group()]]);
      const still: IAutoMovieFormationMotion["from"] = {
        translation: { x: 0, y: 0, z: 0 },
        facingOffsetDeg: 0,
        spacingScale: { lateral: 1, depth: 1 },
      };
      input.motions = [
        {
          id: "advance",
          formation: input.population.id,
          start: 0,
          end: 2,
          from: still,
          to: { ...still, translation: { x: 0, y: 0, z: 10 } },
          easing: "linear",
        },
        {
          id: "reform",
          formation: input.population.id,
          layout: {
            kind: "grid", rows: total / 10, columns: 10, spacing: { x: 1.5, z: 1.5 }, order: "columns",
          },
          start: 2,
          end: 4,
          from: { ...still, translation: { x: 0, y: 0, z: 10 } },
          to: { ...still, translation: { x: 0, y: 0, z: 10 } },
          easing: "linear",
        },
      ];
      input.slotMotions = [
        {
          id: "sparse-step",
          formation: input.population.id,
          slots: [5],
          start: 0.5,
          end: 1.5,
          from: { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 },
          to: { present: true, offset: { x: 3, y: 0, z: 0 }, facingOffsetDeg: 0 },
          easing: "linear",
        },
      ];
      const prepared: ReturnType<typeof buildPopulation> =
        buildPopulation(input);
      assert.ok(prepared.success);
      const runtime: IAutoMovieRenderPopulationObject = prepared.value;
      const meshes: THREE.InstancedMesh[] = runtime.object.children.filter(
        (child: THREE.Object3D): child is THREE.InstancedMesh =>
          child instanceof THREE.InstancedMesh,
      );
      const nearMeshes: THREE.InstancedMesh[] = meshes.filter((m) =>
        m.name.endsWith(":near"),
      );
      const farMeshes: THREE.InstancedMesh[] = meshes.filter((m) =>
        m.name.endsWith(":far"),
      );
      assert.equal(nearMeshes.length, farMeshes.length);
      assert.ok(nearMeshes.length > 0);
      // Both tiers name one model: one flattened, baked representation
      // uploads once, and both levels of a batch share its matrices.
      assert.equal(new Set(meshes.map((mesh) => mesh.geometry.getAttribute("position"))).size, 1);
      assert.equal(new Set(meshes.map((mesh) => mesh.material)).size, 1);
      assert.equal(new Set(meshes.map((mesh) => mesh.userData.automovieFormationClip)).size, 1);
      assert.equal(new Set(meshes.map((mesh) => mesh.geometry)).size, meshes.length);
      assert.equal(new Set(meshes.map((mesh) => mesh.instanceMatrix)).size, nearMeshes.length);
      const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
        50,
        16 / 9,
        0.1,
        500,
      );
      camera.position.set(0, 20, 60);
      camera.lookAt(0, 0, 10);
      try {
        // 1. Pure advance (t = 0.0 -> 0.4): 0 arrangement rewrites, 0 buffer uploads.
        runtime.update(camera, 720, 0);
        for (const m of meshes) upload(m);
        const beforeAdvance: number[] = meshes.map((m) => m.instanceMatrix.version);
        for (const t of [0.1, 0.2, 0.3, 0.4]) runtime.update(camera, 720, t);
        assert.deepEqual(
          meshes.map((m) => m.instanceMatrix.version),
          beforeAdvance,
        );

        const batch = nearMeshes.find((mesh) => readBoundCollisionInstances(mesh)?.slots.includes(5));
        assert.ok(batch);
        const index = readBoundCollisionInstances(batch)!.slots.indexOf(5);
        const matrices = batch.instanceMatrix;
        const original = matrices.array;
        const writes: number[] = [];
        try {
          matrices.array = new Proxy(original, {
            get: (array, key) => Reflect.get(array, key, array),
            set(array, key, value): boolean {
              writes.push(Number(key));
              return Reflect.set(array, key, value);
            },
          });
          runtime.update(camera, 720, 1);
          assert.deepEqual(writes, Array.from({ length: 16 }, (_, i) => 16 * index + i));
          assert.deepEqual(matrices.updateRanges, [{ start: 16 * index, count: 16 }]);
          assert.deepEqual(readSlot(batch, 5), [5 - (total - 1) / 2 + 1.5, 0, 0, 1]);
          assert.equal(runtime.object.position.z, 5);
          writes.length = 0;
          const version = matrices.version;
          runtime.update(camera, 720, 1);
          assert.deepEqual(writes, []);
          assert.equal(matrices.version, version);
        } finally {
          matrices.array = original;
        }

        // Verify every non-hero slot across every batch against independent expected reform placements,
        // and count actual matrix array writes per phase across all batches.
        const rowsCount: number = total / 10;
        const expectedReform = (slot: number, progress: number): readonly [number, number, number] => {
          const startX: number = slot - (total - 1) / 2;
          const col: number = Math.floor(slot / rowsCount);
          const row: number = slot % rowsCount;
          const endX: number = (col - 4.5) * 1.5;
          const endZ: number = row * 1.5;
          // Slot 5 holds its final sparse-step offset (+3, 0, 0) after t = 1.5.
          const slotOffsetX: number = slot === 5 ? 3 : 0;
          return [
            startX + progress * (endX - startX) + slotOffsetX,
            0,
            progress * endZ,
          ];
        };
        const countBatchWrites = (fn: () => void): number => {
          let totalWrites: number = 0;
          const originals = nearMeshes.map((m) => m.instanceMatrix.array);
          try {
            for (let c: number = 0; c < nearMeshes.length; ++c) {
              const orig = originals[c]!;
              nearMeshes[c]!.instanceMatrix.array = new Proxy(orig, {
                get: (array, key) => Reflect.get(array, key, array),
                set(array, key, value): boolean {
                  ++totalWrites;
                  return Reflect.set(array, key, value);
                },
              });
            }
            fn();
          } finally {
            for (let c: number = 0; c < nearMeshes.length; ++c) {
              nearMeshes[c]!.instanceMatrix.array = originals[c]!;
            }
          }
          return totalWrites;
        };

        // 2. Progressing re-form (t = 2.5, 3.0, 3.5): verify every non-hero slot against independent grid formula
        //    and bound matrix writes to exactly 16 floats per non-hero slot per frame.
        const nonHeroCount: number = total - 1;
        for (const t of [2.5, 3.0, 3.5]) {
          const phaseWrites: number = countBatchWrites(() => {
            runtime.update(camera, 720, t);
          });
          assert.equal(phaseWrites, 16 * nonHeroCount);
          const progress: number = (t - 2) / 2;
          assert.equal(runtime.object.position.z, 10);
          for (const m of nearMeshes) {
            const boundSlots: readonly number[] = readBoundCollisionInstances(m)!.slots;
            for (const slot of boundSlots) {
              const [gx, gy, gz, gw] = readSlot(m, slot);
              const [wx, wy, wz] = expectedReform(slot, progress);
              assert.ok(Math.abs(gx - wx) < 1e-4, `total=${total} t=${t} slot=${slot} x=${gx} vs ${wx}`);
              assert.ok(Math.abs(gy - wy) < 1e-4, `total=${total} t=${t} slot=${slot} y=${gy} vs ${wy}`);
              assert.ok(Math.abs(gz - wz) < 1e-4, `total=${total} t=${t} slot=${slot} z=${gz} vs ${wz}`);
              assert.equal(gw, 1);
            }
          }
        }

        // 3. Held re-form (t = 4.0 -> 5.0): 0 further matrix writes and 0 buffer version bumps across repeated/rewound frames.
        runtime.update(camera, 720, 4.0);
        const heldVersions: number[] = meshes.map((m) => m.instanceMatrix.version);
        const heldWrites: number = countBatchWrites(() => {
          for (const t of [4.25, 4.5, 4.75, 5.0, 4.25]) runtime.update(camera, 720, t);
        });
        assert.equal(heldWrites, 0);
        assert.deepEqual(
          meshes.map((m) => m.instanceMatrix.version),
          heldVersions,
        );
        for (const m of nearMeshes) {
          for (const slot of readBoundCollisionInstances(m)!.slots) {
            const [gx, gy, gz] = readSlot(m, slot);
            const [wx, wy, wz] = expectedReform(slot, 1);
            assert.ok(Math.abs(gx - wx) < 1e-4);
            assert.ok(Math.abs(gy - wy) < 1e-4);
            assert.ok(Math.abs(gz - wz) < 1e-4);
          }
        }
      } finally {
        runtime.dispose();
      }
    }
  });
});

interface IPopulationFixture {
  runtime: IAutoMovieRenderPopulationObject;
  near: THREE.InstancedMesh;
  far: THREE.InstancedMesh;
  hero: THREE.Group;
  draw: (seconds: number, distance?: number, lookAtZ?: number) => void;
}

/** Hold the sphere of a batch against the transformed sphere of each of its instances. */
function assertEnclosed(mesh: THREE.InstancedMesh): void {
  const { center, radius }: THREE.Sphere = mesh.boundingSphere!;
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  for (let index: number = 0; index < mesh.count; ++index) {
    mesh.getMatrixAt(index, matrix);
    const one: THREE.Sphere = mesh.geometry.boundingSphere!.clone().applyMatrix4(matrix);
    assert.ok(center.distanceTo(one.center) + one.radius <= radius);
  }
}

function prepareFixture(tilt?: IAutoMovieFormationSlotState["tilt"]): IPopulationFixture {
  const input: IAutoMovieRenderBuildPopulationProps = createFormationShadowInputs(
    4,
    false,
  );
  const originalTier: IAutoMovieCompiledFormationLod = input.population.lod[0]!;
  input.population =
    AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      population: {
        id: "sparse-matrices",
        model: "box",
        count: 4,
        layout: {
          kind: "grid", rows: 1, columns: 4, spacing: { x: 2, z: 1 },
        },
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
        seed: 7,
        heroes: [{ slot: 3, actor: "placed-hero" }],
      },
      projectionRadii: new Map([["box", 0.25]]),
    });
  input.population.prototypes[0]!.lod = [
    { ...originalTier, tier: "near", minimumPixels: 24, deadband: 0.1 },
    { ...originalTier, tier: "far", minimumPixels: 0, deadband: 0 },
  ];
  const hero: THREE.Group = new THREE.Group();
  input.heroObjects = new Map([["placed-hero", hero]]);
  const still: IAutoMovieFormationMotion["from"] = {
    translation: { x: 0, y: 0, z: 0 },
    facingOffsetDeg: 0,
    spacingScale: { lateral: 1, depth: 1 },
  };
  input.motions = [10, 20, 10].map(
    (depth, index): IAutoMovieFormationMotion => ({
      id: `column-${index}`,
      formation: input.population.id,
      layout: {
        kind: "grid", rows: 4, columns: 1, spacing: { x: 1, z: depth },
      },
      start: 4 + index,
      end: 5 + index,
      from: still,
      to: still,
      easing: "linear",
    }),
  );
  const shifted: IAutoMovieFormationSlotState = {
    present: true,
    offset: { x: 4, y: 0, z: 0 },
    facingOffsetDeg: 0,
  };
  input.slotMotions = [
    {
      id: "step-aside",
      formation: input.population.id,
      slots: [1],
      start: 1,
      end: 2,
      from: { ...shifted, offset: { x: 0, y: 0, z: 0 } },
      to: tilt === undefined ? shifted : { ...shifted, tilt },
      easing: "linear",
    },
    {
      id: "leave",
      formation: input.population.id,
      slots: [1],
      start: 7,
      end: 8,
      from: shifted,
      to: { ...shifted, present: false },
      easing: "linear",
    },
  ];
  const prepared: ReturnType<typeof buildPopulation> =
    AutoMovieRenderPopulation.preparePopulation(input);
  assert.ok(prepared.success);
  const runtime: IAutoMovieRenderPopulationObject = prepared.value;
  const [near, far] = runtime.object.children;
  assert.ok(near instanceof THREE.InstancedMesh && far instanceof THREE.InstancedMesh);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    40,
    1,
    0.1,
    100,
  );
  return {
    runtime,
    near,
    far,
    hero,
    draw(seconds: number, distance: number = 10, lookAtZ: number = 0): void {
      camera.position.set(0, 0, distance);
      camera.lookAt(0, 0, lookAtZ);
      runtime.update(camera, 720, seconds);
    },
  };
}

/**
 * The element ranges three r187 `WebGLAttributes.updateBuffer` sends for the
 * pending version: the whole array without ranges, otherwise the sorted ranges
 * with adjacent or overlapping ones merged; then cleared as the renderer does.
 */
function upload(
  mesh: THREE.InstancedMesh,
): { start: number; count: number }[] {
  const attribute: THREE.InstancedBufferAttribute = mesh.instanceMatrix;
  const merged: { start: number; count: number }[] = [];
  for (const range of [...attribute.updateRanges].sort(
    (a, b): number => a.start - b.start,
  )) {
    const last: { start: number; count: number } | undefined = merged.at(-1);
    if (last !== undefined && range.start <= last.start + last.count + 1)
      last.count = Math.max(last.count, range.start + range.count - last.start);
    else merged.push({ ...range });
  }
  attribute.clearUpdateRanges();
  attribute.onUploadCallback();
  return merged.length === 0
    ? [{ start: 0, count: attribute.array.length }]
    : merged;
}

function versions(
  near: THREE.InstancedMesh,
  far: THREE.InstancedMesh,
): readonly [number, number] {
  return [near.instanceMatrix.version, far.instanceMatrix.version];
}

function readSlot(
  mesh: THREE.InstancedMesh,
  slot: number,
): readonly [number, number, number, number] {
  const slots: readonly number[] | undefined =
    readBoundCollisionInstances(mesh)?.slots;
  assert.ok(slots);
  const index: number = slots.indexOf(slot);
  assert.ok(index >= 0);
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  mesh.getMatrixAt(index, matrix);
  return [
    matrix.elements[12]!,
    matrix.elements[13]!,
    matrix.elements[14]!,
    AutoMovieGeometryMath.hypot(matrix.elements[0]!, matrix.elements[1]!, matrix.elements[2]!),
  ];
}

describe("members as bodies of their own", (): void => {
  function prepareCrowd(
    lateral: number,
    change: (input: IAutoMovieRenderBuildPopulationProps) => void = (): void => {},
  ): { runtime: IAutoMovieRenderPopulationObject; mesh: THREE.InstancedMesh } {
    const input: IAutoMovieRenderBuildPopulationProps = createFormationShadowInputs(2, false);
    const { prototypes } = input.population;
    input.population = {
      ...AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        population: {
          id: "cars",
          model: "box",
          count: 2,
          layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: lateral, z: 1 } },
          anchor: { x: 0, y: 0, z: 0 },
          facingDeg: 0,
          lean: 1,
          seed: 7,
          grounded: true,
        },
        world: {
          surfaces: [
            {
              id: "hill",
              polygon: [{ x: -50, z: -50 }, { x: 50, z: -50 }, { x: 50, z: 50 }, { x: -50, z: 50 }],
              height: { kind: "plane", originHeight: 0, slopeX: AutoMovieGeometryMath.tan((20 * Math.PI) / 180), slopeZ: 0 },
              walkable: true,
            },
          ],
        },
        projectionRadii: new Map([["box", 1]]),
      }),
      prototypes,
    };
    change(input);
    const built: ReturnType<typeof buildPopulation> = buildPopulation(input);
    assert.ok(built.success);
    const mesh: THREE.Object3D | undefined = built.value.object.children[0];
    assert.ok(mesh instanceof THREE.InstancedMesh);
    return { runtime: built.value, mesh };
  }

  /** The world direction of a member's up axis. */
  function readUp(runtime: IAutoMovieRenderPopulationObject, mesh: THREE.InstancedMesh, index: number): THREE.Vector3 {
    runtime.object.updateMatrixWorld(true);
    const placed: THREE.Matrix4 = new THREE.Matrix4();
    mesh.getMatrixAt(index, placed);
    return new THREE.Vector3(0, 1, 0).transformDirection(placed.premultiply(mesh.matrixWorld));
  }

  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 20;

  test("leans with the slope, falls by its own cue and rolls with its unit", (): void => {
    const slope: number = (20 * Math.PI) / 180;
    const quarter: { x: number; y: number; z: number; w: number } = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
    const { runtime, mesh } = prepareCrowd(4, (input): void => {
      const still: IAutoMovieFormationMotion["from"] = {
        translation: { x: 0, y: 0, z: 0 },
        facingOffsetDeg: 0,
        spacingScale: { lateral: 1, depth: 1 },
      };
      const upright: IAutoMovieFormationSlotState = { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 };
      input.slotMotions = [{
        id: "fall", formation: "cars", slots: [1], start: 1, end: 2, easing: "linear",
        from: upright, to: { ...upright, tilt: quarter },
      }];
      input.motions = [{
        id: "roll", formation: "cars", start: 3, end: 4, easing: "linear",
        from: still, to: { ...still, tilt: { x: 0, y: 0, z: AutoMovieGeometryMath.sin(-slope / 2), w: AutoMovieGeometryMath.cos(slope / 2) } },
      }];
    });
    try {
      runtime.update(camera, 720, 0);
      assert.ok(readUp(runtime, mesh, 0).distanceTo(new THREE.Vector3(-AutoMovieGeometryMath.sin(slope), AutoMovieGeometryMath.cos(slope), 0)) < 1e-6);
      // Laid on its face, its head points along its front, +Z.
      runtime.update(camera, 720, 2.5);
      assert.ok(readUp(runtime, mesh, 1).distanceTo(new THREE.Vector3(0, 0, 1)) < 1e-6);
      // The unit's roll takes back the slope.
      runtime.update(camera, 720, 5);
      assert.ok(readUp(runtime, mesh, 0).distanceTo(new THREE.Vector3(0, 1, 0)) < 1e-6);
    } finally {
      runtime.dispose();
    }
  });

  test("names two members that stand in one place and none that stand apart", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    function find(lateral: number): (readonly string[])[] {
      const { runtime } = prepareCrowd(lateral);
      const scene: THREE.Scene = new THREE.Scene();
      scene.add(runtime.object);
      function place(seconds: number): void {
        runtime.update(camera, 720, seconds);
        scene.updateMatrixWorld(true);
      }
      place(0);
      try {
        const { findings }: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
          name: "crowd",
          production: { scene, camera, seek: place, dispose: (): void => {} },
          geometry,
          collisions: createFilmProductionCollisionCache(),
          fps: 8,
          inspectionBudget: Number.MAX_SAFE_INTEGER,
          sample: {
            scene,
            camera,
            time: { filmTime: 0, outputFrame: 0 },
            width: 720,
            height: 720,
            mode: "viewer",
            collisions: "motion",
            place,
          },
        });
        return findings.filter(({ check }) => check === "collision").map(({ paths }) => paths);
      } finally {
        runtime.dispose();
      }
    }
    assert.deepEqual(find(0.01), [["population:cars/slot/0", "population:cars/slot/1"]]);
    assert.deepEqual(find(8), []);
  });
});

describe("population without a level of detail", (): void => {
  test("still places and shows its hero, draws no member and names the empty list once", (): void => {
    const input = createFormationShadowInputs(2, false);
    const compiled = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        population: {
          id: "bare",
          model: "box",
          count: 2,
          layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 4, z: 1 } },
          anchor: { x: 0, y: 0, z: 0 },
          facingDeg: 0,
          seed: 7,
          heroes: [{ slot: 1, actor: "right" }],
        },
        projectionRadii: new Map([["box", 0.1]]),
      });
    input.population = { ...compiled, prototypes: [{ ...compiled.prototypes[0]!, lod: [] }] };
    const right: Group = new Group();
    right.position.set(2, 0, 0);
    input.heroObjects = new Map([["right", right]]);
    const built: ReturnType<typeof buildPopulation> = buildPopulation(input);
    assert.ok(!built.success);
    assert.deepEqual(built.errors.map(({ path }) => path), ["$input.population.prototypes[0].lod"]);
    const { object, stats } = built.value;
    const camera: PerspectiveCamera = new PerspectiveCamera(60, 1, 0.1, 20);
    camera.position.z = 10;
    try {
      for (const [target, hero] of [[0, true], [20, false], [0, true]] as const) {
        camera.lookAt(0, 0, target);
        built.value.update(camera, 720, 0);
        assert.deepEqual([right.visible, stats.visibleHeroes, stats.hidden], [hero, hero ? 1 : 0, 1]);
        assert.deepEqual(stats.visible, {});
      }
      assert.equal(object.children.length, 0);
      assert.deepEqual(readDrawFaults(object).map(({ code, about }) => [code, about]),
        [["population-fault", "$input.population.prototypes[0].lod"]]);
    } finally {
      built.value.dispose();
    }
  });
});

describe("hero frustum", (): void => {
  /**
   * Cull placed heroes against each frame's resolved camera and cropped lens.
   *
   * Scenarios:
   *
   * 1. Both promoted actors stand inside an uncropped forward camera.
   * 2. A right-half delivery view keeps only the right actor.
   * 3. A camera turning away hides both actors. Seeking back with the whole view
   *    restores both and discards the prior camera's culling planes.
   *
   */
  test("culls placed heroes against each frame's resolved camera and cropped lens", (): void => {
    const input = createFormationShadowInputs(2, false);
    input.population =
      AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        population: {
          id: "two-heroes",
          model: "box",
          count: 2,
          layout: {
            kind: "grid", rows: 1, columns: 2, spacing: { x: 4, z: 1 }
          },
          anchor: { x: 0, y: 0, z: 0 },
          facingDeg: 0,
          seed: 7,
          heroes: [
            { slot: 0, actor: "left" },
            { slot: 1, actor: "right" },
          ],
        },
        projectionRadii: new Map([["box", 0.1]]),
      });
    const left: Group = new Group();
    left.position.set(-2, 0, 0);
    const right: Group = new Group();
    right.position.set(2, 0, 0);
    input.heroObjects = new Map([
      ["left", left],
      ["right", right],
    ]);
    const runtime = AutoMovieRenderPopulation.buildPopulation(input);
    const camera: PerspectiveCamera = new PerspectiveCamera(60, 1, 0.1, 20);
    camera.position.z = 10;
    const visible = (): [boolean, boolean, number] => [
      left.visible,
      right.visible,
      runtime.stats.visibleHeroes,
    ];
    try {
      camera.lookAt(0, 0, 0);
      runtime.update(camera, 720, 0);
      assert.deepEqual(visible(), [
        true,
        true,
        2,
      ]);
      camera.setViewOffset(720, 720, 360, 0, 360, 720);
      runtime.update(camera, 720, 1);
      assert.deepEqual(visible(), [
        false,
        true,
        1,
      ]);
      camera.lookAt(0, 0, 20);
      runtime.update(camera, 720, 2);
      assert.deepEqual(visible(), [
        false,
        false,
        0,
      ]);
      camera.clearViewOffset();
      camera.lookAt(0, 0, 0);
      runtime.update(camera, 720, 0);
      assert.deepEqual(visible(), [
        true,
        true,
        2,
      ]);
    } finally {
      runtime.dispose();
    }
  });
});

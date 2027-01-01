import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieModel,
  IAutoMovieModelPublication,
  IAutoMovieProductionReader,
  IAutoMovieRigidTransform,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderFilm } from "../../film/AutoMovieRenderFilm";
import { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { drawWithRepeats } from "../repeat-batching/drawWithRepeats";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { createModel } from "../test/engine/createModel";
import { createTestProduction } from "../test/engine/createTestProduction";
import { prepareSceneModel } from "./prepareSceneModel";

describe("AutoMovieRenderSceneLayout.prepareEnvironmentDrawGroups (#8760)", (): void => {
  function plantedInstances(
    count: number,
    publication: IAutoMovieModelPublication,
    options?: {
      readonly mirroredHalf?: boolean;
      readonly tinted?: boolean;
      readonly pathPrefix?: readonly [string, ...string[]];
    },
  ): IAutoMovieCompilerEnvironment.IInstances {
    return {
      path: options?.pathPrefix ?? ["terrain", "grove"],
      frame: {
        position: { x: 10, y: 0, z: -4 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      prototypes: [{ id: "pine", model: publication }],
      transforms: Array.from({ length: count }, (_, i) => ({
        id: `plant-${i}`,
        prototype: "pine",
        translation: { x: i * 2, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: options?.mirroredHalf && i >= count / 2
          ? { x: -1, y: 1, z: 1 }
          : { x: 1, y: 1, z: 1 },
        ...(options?.tinted ? { palette: i % 2 === 0 ? "#00ff00" : "#ff0000" } : {}),
      })),
    };
  }

  test("shares one prepared template across planted instances and repeated kits via public buildScene, preserves authored paths, 3/4 split, mirrors, edits and cleanup", (): void => {
    const pineModel: IAutoMovieModel = { ...createModel(), id: "pine-model" };
    const kitModel: IAutoMovieModel = { ...createModel(), id: "kit-crate" };
    const pinePublication: IAutoMovieModelPublication = {
      type: "model-publication",
      id: "pub:pine",
    } as unknown as IAutoMovieModelPublication;

    for (const count of [6, 8, 16]) {
      let resolveCalls: number = 0;
      const emptyScene: IAutoMovieSceneDisplay = {
        nodes: [],
        cameras: [],
        lights: [],
        fog: null,
        media: [],
        environment: null,
        space: null,
      } as unknown as IAutoMovieSceneDisplay;
      const builtScene = AutoMovieRenderSceneLayout.buildScene({
        scene: emptyScene,
        getModelObject: () => undefined,
        environmentDrawGroups: {
          draws: [
            { placement: "kit/a", model: kitModel },
            { placement: "kit/b", model: kitModel },
          ],
          instances: [plantedInstances(count, pinePublication, { mirroredHalf: true })],
          resolveModel: () => {
            ++resolveCalls;
            return pineModel;
          },
        },
      });
      const groups = builtScene.environmentDrawGroups!;
      try {
        // Strictly 1 resolveModel call for the shared publication and 2 shared templates total.
        assert.equal(resolveCalls, 1);
        assert.equal(groups.templates.length, 2);
        // Each visible occurrence mounted exactly once.
        assert.equal(groups.occurrences.size, count + 2);
        const first = groups.occurrences.get("terrain/grove/plant-0")!;
        const last = groups.occurrences.get(`terrain/grove/plant-${count - 1}`)!;
        assert.strictEqual(first.template, last.template);
        assert.equal(first.template.liveInstanceCount, count);
        assert.strictEqual(
          groups.occurrences.get("kit/a")!.template,
          groups.occurrences.get("kit/b")!.template,
        );
        assert.notStrictEqual(first.template, groups.occurrences.get("kit/a")!.template);

        // Authored path, set parent frame and slot identity preserved.
        assert.equal(SCENE_NODE_IDS.get(first.group), "terrain/grove/plant-0");
        assert.equal(first.slotId, "plant-0");
        assert.equal(first.prototypeId, "pine");
        builtScene.scene.updateMatrixWorld(true);
        const worldPos = new THREE.Vector3();
        first.group.getWorldPosition(worldPos);
        assert.deepEqual([worldPos.x, worldPos.y, worldPos.z], [10, 0, -4]);

        // Moving parent frame propagates cleanly to all occurrences without mutating local state.
        const setGroup = groups.sets.get("terrain/grove")!;
        setGroup.position.x = 25;
        builtScene.scene.updateMatrixWorld(true);
        first.group.getWorldPosition(worldPos);
        assert.deepEqual([worldPos.x, worldPos.y, worldPos.z], [25, 0, -4]);

        // Single-occurrence edit and undo affect only that occurrence, never siblings.
        const second = groups.occurrences.get("terrain/grove/plant-1")!;
        const priorSecondPos = second.group.position.clone();
        first.setLocalTransform({
          position: { x: 99, y: 1, z: 2 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        });
        assert.deepEqual([first.group.position.x, first.group.position.y, first.group.position.z], [99, 1, 2]);
        assert.deepEqual(second.group.position.toArray(), priorSecondPos.toArray());
        // Undo restores exact original transform.
        first.setLocalTransform({
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        });
        assert.deepEqual([first.group.position.x, first.group.position.y, first.group.position.z], [0, 0, 0]);

        // Verify 3/4 split & mirrored batch separation through real drawWithRepeats on builtScene.scene.
        let instancedBatches: number = 0;
        let instancedMembers: number = 0;
        const renderer = {
          render(targetScene: THREE.Scene): void {
            targetScene.traverseVisible((obj: THREE.Object3D): void => {
              if (obj instanceof THREE.InstancedMesh) {
                ++instancedBatches;
                instancedMembers += obj.count;
              }
            });
          },
        };
        drawWithRepeats(renderer, builtScene.scene, () => renderer.render(builtScene.scene));
        // For count = 6 (3 plain + 3 mirrored): < 4 in each handedness => 0 instanced batches (3/4 split!).
        // For count = 8 (4 plain + 4 mirrored) and count = 16 (8 plain + 8 mirrored): 2 instanced batches!
        if (count === 6) {
          assert.equal(instancedBatches, 0);
        } else {
          assert.equal(instancedBatches, 2);
          assert.equal(instancedMembers, count);
        }
      } finally {
        groups.dispose();
        builtScene.lightPatterns?.dispose();
      }
      assert.equal(groups.occurrences.size, 0);
      assert.equal(groups.templates.length, 0);
    }

    // Palette tints keep distinct occurrence colors without mutating shared template material.
    const tinted = AutoMovieRenderSceneLayout.prepareEnvironmentDrawGroups({
      instances: [plantedInstances(4, pinePublication, { tinted: true })],
      resolveModel: () => pineModel,
      resolvePaletteColor: (name) =>
        name === "#00ff00" ? new THREE.Color(0x00ff00) : new THREE.Color(0xff0000),
    });
    try {
      assert.equal(tinted.templates.length, 1);
      const spring = tinted.occurrences.get("terrain/grove/plant-0")!;
      const autumn = tinted.occurrences.get("terrain/grove/plant-1")!;
      assert.equal(spring.palette, "#00ff00");
      assert.equal(autumn.palette, "#ff0000");
      let springMat: THREE.MeshStandardMaterial | undefined;
      let autumnMat: THREE.MeshStandardMaterial | undefined;
      spring.instance.model.object.traverse((c: THREE.Object3D) => {
        if (c instanceof THREE.Mesh && c.material instanceof THREE.MeshStandardMaterial) springMat = c.material;
      });
      autumn.instance.model.object.traverse((c: THREE.Object3D) => {
        if (c instanceof THREE.Mesh && c.material instanceof THREE.MeshStandardMaterial) autumnMat = c.material;
      });
      assert.ok(springMat && autumnMat && springMat !== autumnMat);
      assert.notDeepEqual(springMat.color.toArray(), autumnMat.color.toArray());
    } finally {
      tinted.dispose();
    }
  });

  test("never aliases distinct models or scoped publications that share the same string id", (): void => {
    const base = createModel();
    // Two distinct models with identical string id "same-id" but different material colors.
    const redModel: IAutoMovieModel = {
      ...base,
      id: "same-id",
      materials: [{ ...base.materials[0]!, baseColor: { r: 1, g: 0, b: 0, a: 1, hex: null } }],
    };
    const blueModel: IAutoMovieModel = {
      ...base,
      id: "same-id",
      materials: [{ ...base.materials[0]!, baseColor: { r: 0, g: 0, b: 1, a: 1, hex: null } }],
    };
    const pubA: IAutoMovieModelPublication = {
      type: "model-publication",
      id: "same-pub",
    } as unknown as IAutoMovieModelPublication;
    const pubB: IAutoMovieModelPublication = {
      type: "model-publication",
      id: "same-pub",
    } as unknown as IAutoMovieModelPublication;
    const byPublication = new Map<IAutoMovieModelPublication, IAutoMovieModel>([
      [pubA, redModel],
      [pubB, blueModel],
    ]);

    const groups = AutoMovieRenderSceneLayout.prepareEnvironmentDrawGroups({
      draws: [
        { placement: "scopeA/crate", model: redModel },
        { placement: "scopeB/crate", model: blueModel },
      ],
      instances: [
        plantedInstances(2, pubA, { pathPrefix: ["scopeA", "grove"] }),
        plantedInstances(2, pubB, { pathPrefix: ["scopeB", "grove"] }),
      ],
      resolveModel: (pub) => byPublication.get(pub),
    });
    try {
      // Strictly 2 distinct templates (redModel vs blueModel), never 1 aliased template!
      assert.equal(groups.templates.length, 2);
      const drawA = groups.occurrences.get("scopeA/crate")!;
      const drawB = groups.occurrences.get("scopeB/crate")!;
      const instA = groups.occurrences.get("scopeA/grove/plant-0")!;
      const instB = groups.occurrences.get("scopeB/grove/plant-0")!;
      assert.notStrictEqual(drawA.template, drawB.template);
      assert.notStrictEqual(instA.template, instB.template);
      assert.strictEqual(drawA.template, instA.template);
      assert.strictEqual(drawB.template, instB.template);
    } finally {
      groups.dispose();
    }
  });

  test("composes ordinary draws with placement and ride frames", async (): Promise<void> => {
    const kitModel: IAutoMovieModel = { ...createModel(), id: "ride-kit" };
    const halfSqrt2: number = Math.SQRT1_2;
    const turn90Y: IAutoMovieRigidTransform["rotation"] = {
      x: 0,
      y: halfSqrt2,
      z: 0,
      w: halfSqrt2,
    };
    const restA: IAutoMovieRigidTransform = {
      position: { x: 4, y: 0, z: -2 },
      rotation: turn90Y,
    };
    const restB: IAutoMovieRigidTransform = {
      position: { x: -4, y: 0, z: -2 },
      rotation: turn90Y,
    };
    const restLead: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: -6 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const rideDelta: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    const composePose = (
      rest: IAutoMovieRigidTransform,
      delta: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform => {
      const deltaRotation = new THREE.Quaternion(
        delta.rotation.x, delta.rotation.y, delta.rotation.z, delta.rotation.w,
      );
      const restRotation = new THREE.Quaternion(
        rest.rotation.x, rest.rotation.y, rest.rotation.z, rest.rotation.w,
      );
      const position = new THREE.Vector3(rest.position.x, rest.position.y, rest.position.z)
        .applyQuaternion(deltaRotation)
        .add(new THREE.Vector3(delta.position.x, delta.position.y, delta.position.z));
      const rotation = deltaRotation.multiply(restRotation);
      return {
        position: { x: position.x, y: position.y, z: position.z },
        rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
      };
    };
    const posedA: IAutoMovieRigidTransform = composePose(restA, rideDelta);

    const baseProd = createTestProduction([{ shot: "ride", duration: 4 }]);
    const production: IAutoMovieProductionReader = Object.assign(
      Object.create(baseProd) as IAutoMovieProductionReader,
      {
        layer(_entryId: string, productionSecond: number) {
          const includeLead: boolean = productionSecond >= 1.25 && productionSecond < 1.75;
          const riding: boolean = productionSecond >= 0.75 && productionSecond < 2.25;
          const placements = [
            ...(includeLead
              ? [{
                  id: "kit/lead",
                  entryId: "kit/lead",
                  path: ["kit", "lead"],
                  iterations: [],
                  frame: restLead,
                  model: null,
                  bounds: null,
                  anchored: false,
                  anchoredParts: [],
                }]
              : []),
            {
              id: "kit/a",
              entryId: "kit/a",
              path: ["kit", "a"],
              iterations: [],
              frame: riding ? posedA : restA,
              model: null,
              bounds: null,
              anchored: false,
              anchoredParts: [],
            },
            {
              id: "kit/b",
              entryId: "kit/b",
              path: ["kit", "b"],
              iterations: [],
              frame: restB,
              model: null,
              bounds: null,
              anchored: false,
              anchoredParts: [],
            },
          ];
          const draws: IAutoMovieCompilerEnvironment.IDraw[] = [
            ...(includeLead ? [{ placement: "kit/lead", model: kitModel }] : []),
            { placement: "kit/a", model: kitModel },
            { placement: "kit/b", model: kitModel },
          ];
          const ridingPlacementDeltas: Readonly<Record<string, IAutoMovieRigidTransform>> = riding
            ? { "kit/a": rideDelta }
            : {};
          return {
            success: true as const,
            value: {
              type: "play" as const,
              entryId: "play-0",
              view: {
                shotId: "ride",
                shotSecond: productionSecond,
                environment: {
                  id: "env-8921",
                  key: includeLead ? "with-lead" : "base",
                  placements,
                  spaces: [],
                },
                draws,
                instances: [],
                ...(productionSecond === 0.5 ? {} : { ridingPlacementDeltas }),
                surfaceGraphics: [],
                practicalSurfaces: [],
                flames: [],
                fonts: [],
              },
            },
          };
        },
      },
    );

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    const subject = await AutoMovieRenderFilm.subject("ride-compose-8921", {
      durationSeconds: 4,
      fps: 24,
      create: async () => ({
        scene,
        camera,
        playback: { production },
        seek: (): void => undefined,
        dispose: (): void => undefined,
      }),
    }).create();

    const readWorld = (name: string): { readonly pos: THREE.Vector3; readonly quat: THREE.Quaternion; readonly box: THREE.Box3 } => {
      scene.updateMatrixWorld(true);
      const obj = scene.getObjectByName(name);
      assert.ok(obj !== undefined, `expected ${name} mounted`);
      const pos = new THREE.Vector3();
      const quat = new THREE.Quaternion();
      obj.getWorldPosition(pos);
      obj.getWorldQuaternion(quat);
      const box = new THREE.Box3().setFromObject(obj);
      return { pos, quat, box };
    };
    const expectedQuat = new THREE.Quaternion(turn90Y.x, turn90Y.y, turn90Y.z, turn90Y.w);

    try {
      // 1. At t = 0.25 (rest): kit/a stands at restA (4,0,-2) turned +90 Y; kit/b at restB (-4,0,-2) turned +90 Y.
      await subject.seek(0.25);
      const aRest = readWorld("kit/a");
      const bRest = readWorld("kit/b");
      assert.ok(aRest.pos.distanceTo(new THREE.Vector3(4, 0, -2)) < 1e-6, `rest kit/a pos=${aRest.pos.toArray()}`);
      assert.ok(aRest.quat.angleTo(expectedQuat) < 1e-6);
      assert.ok(bRest.pos.distanceTo(new THREE.Vector3(-4, 0, -2)) < 1e-6);
      assert.ok(bRest.quat.angleTo(expectedQuat) < 1e-6);

      // 2. At t = 1.0 (riding): ride delta (+1,+2,0) composes onto restA -> (5,2,-2) turned +90 Y; kit/b unchanged!
      await subject.seek(1.0);
      const aRide = readWorld("kit/a");
      const bRide = readWorld("kit/b");
      assert.ok(aRide.pos.distanceTo(new THREE.Vector3(5, 2, -2)) < 1e-6, `riding kit/a pos=${aRide.pos.toArray()}`);
      assert.ok(aRide.quat.angleTo(expectedQuat) < 1e-6);
      assert.ok(Math.abs((aRide.box.min.x - aRest.box.min.x) - 1) < 1e-5 && Math.abs((aRide.box.min.y - aRest.box.min.y) - 2) < 1e-5);
      assert.ok(bRide.pos.distanceTo(new THREE.Vector3(-4, 0, -2)) < 1e-6);
      assert.ok(bRide.box.min.distanceTo(bRest.box.min) < 1e-5);
      // Verify picking hits kit/a at its composed riding world position!
      camera.position.set(5, 2, 1);
      camera.lookAt(5, 2, -2);
      camera.updateMatrixWorld(true);
      const hit = AutoMovieRenderInspection.pick({ scene, camera, point: { u: 0.5, v: 0.5 } });
      assert.equal(hit.hits[0]?.attributes.find((a) => a.id === "node")?.value, "kit/a");
      await subject.seek(0.5);
      assert.deepEqual(readWorld("kit/a").pos.toArray(), aRest.pos.toArray());
      await subject.seek(1.0);
      assert.deepEqual(readWorld("kit/a").pos.toArray(), aRide.pos.toArray());

      // 3. Insert earlier entry kit/lead at t = 1.5, remove at t = 2.0, then seek backward to t = 0.25 (reset):
      //    kit/a stays composed by occurrence identity and returns to exact restA; kit/b stays fixed.
      await subject.seek(1.5);
      assert.ok(readWorld("kit/a").pos.distanceTo(new THREE.Vector3(5, 2, -2)) < 1e-6);
      assert.ok(readWorld("kit/lead").pos.distanceTo(new THREE.Vector3(0, 0, -6)) < 1e-6);
      await subject.seek(2.0);
      assert.ok(readWorld("kit/a").pos.distanceTo(new THREE.Vector3(5, 2, -2)) < 1e-6);
      await subject.seek(0.25);
      const aBack = readWorld("kit/a");
      const bBack = readWorld("kit/b");
      assert.ok(aBack.pos.distanceTo(new THREE.Vector3(4, 0, -2)) < 1e-6, `reset kit/a pos=${aBack.pos.toArray()}`);
      assert.ok(aBack.quat.angleTo(expectedQuat) < 1e-6);
      assert.ok(bBack.pos.distanceTo(new THREE.Vector3(-4, 0, -2)) < 1e-6);
    } finally {
      subject.dispose();
    }
  });

  test("retires allocations after a rejected group", (): void => {
    const base = createModel();
    const modelA: IAutoMovieModel = { ...base, id: "unwind-a" };
    const modelB: IAutoMovieModel = { ...base, id: "unwind-b" };
    const pubA: IAutoMovieModelPublication = {
      type: "model-publication",
      id: "pub:unwind-a",
    } as unknown as IAutoMovieModelPublication;

    // 1. Mid-construction throw from imageProxy on the second occurrence must unwind
    //    proxies, LODs, instances (before templates!), owned tinted materials, and templates!
    const createdTemplates: { readonly template: IAutoMovieRenderPreparedModel; disposed: boolean; liveAtDispose: number }[] = [];
    let proxyCalls: number = 0;
    assert.throws(
      () =>
        AutoMovieRenderSceneLayout.prepareEnvironmentDrawGroups({
          draws: [
            { placement: "kit/first", model: modelA },
            { placement: "kit/second", model: modelB },
          ],
          instances: [plantedInstances(2, pubA, { tinted: true })],
          resolveModel: () => modelA,
          resolvePaletteColor: (hex) => new THREE.Color(hex),
          prepareTemplate: (model, resolveTexture) => {
            const prepared = prepareSceneModel(model, resolveTexture);
            const record = { template: prepared, disposed: false, liveAtDispose: -1 };
            const origDispose = prepared.dispose.bind(prepared);
            const wrapped: IAutoMovieRenderPreparedModel = {
              ...prepared,
              get liveInstanceCount(): number {
                return prepared.liveInstanceCount;
              },
              instantiate: () => prepared.instantiate(),
              dispose: (): void => {
                record.liveAtDispose = prepared.liveInstanceCount;
                record.disposed = true;
                origDispose();
              },
            };
            createdTemplates.push(record);
            return wrapped;
          },
          lod: { errors: [0.005], minUses: 2 },
          imageProxy: () => {
            ++proxyCalls;
            if (proxyCalls === 2) throw new Error("proxy-bake-refused");
            return undefined;
          },
        }),
      /proxy-bake-refused/u,
    );
    assert.equal(createdTemplates.length, 2);
    for (const rec of createdTemplates) {
      assert.equal(rec.disposed, true, "template must be disposed after mid-construction throw");
      assert.equal(rec.liveAtDispose, 0, "instances must retire before template disposal");
      assert.equal(rec.template.liveInstanceCount, 0);
    }

    // 2. Throwing sibling disposer during dispose() must still retire remaining siblings and templates,
    //    report the failure once, and leave repeated dispose() a safe no-op!
    const siblingTemplates: { readonly template: IAutoMovieRenderPreparedModel; disposed: boolean; liveAtDispose: number }[] = [];
    const groups = AutoMovieRenderSceneLayout.prepareEnvironmentDrawGroups({
      draws: [
        { placement: "sib/0", model: modelA },
        { placement: "sib/1", model: modelB },
      ],
      prepareTemplate: (model, resolveTexture) => {
        const prepared = prepareSceneModel(model, resolveTexture);
        const record = { template: prepared, disposed: false, liveAtDispose: -1 };
        const origDispose = prepared.dispose.bind(prepared);
        const wrapped: IAutoMovieRenderPreparedModel = {
          ...prepared,
          get liveInstanceCount(): number {
            return prepared.liveInstanceCount;
          },
          instantiate: () => prepared.instantiate(),
          dispose: (): void => {
            record.liveAtDispose = prepared.liveInstanceCount;
            record.disposed = true;
            origDispose();
          },
        };
        siblingTemplates.push(record);
        return wrapped;
      },
    });
    const occ0 = groups.occurrences.get("sib/0")!;
    const origOcc0Dispose = occ0.instance.dispose.bind(occ0.instance);
    (occ0.instance as { dispose: () => void }).dispose = (): void => {
      origOcc0Dispose();
      throw new Error("sibling-0-dispose-failed");
    };
    assert.throws(() => groups.dispose(), /sibling-0-dispose-failed/u);
    for (const rec of siblingTemplates) {
      assert.equal(rec.disposed, true, "remaining templates must dispose even if one sibling throws");
      assert.equal(rec.liveAtDispose, 0, "all sibling instances must retire before templates");
      assert.equal(rec.template.liveInstanceCount, 0);
    }
    // Repeated disposal is a safe no-op.
    assert.doesNotThrow(() => groups.dispose());
  });
});

import { AutoMovieCompiler } from "@automovie/compiler";
import { vclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartModel,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import { AutoMovieRenderSceneResource } from "../../scene/assembly/AutoMovieRenderSceneResource";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { sceneFixture } from "../test/engine/sceneFixture";
import { buildScene } from "./buildScene";

describe("buildScene", (): void => {
  test("places the displayed part of a nested space separately from a name containing a slash", (): void => {
    using compiler = new AutoMovieCompiler();
    const kit: IAutoMoviePartModel = {
      type: "part-model", id: "kit",
      root: { part: { type: "leaf", ports: {}, element: {
        shape: { type: "box", width: 0.25, height: 0.5, depth: 0.75 },
        material: "wood", weight: { type: "measured", kg: 2 },
      } } },
    };
    const use = { part: { type: "reference", target: "part-model", id: kit.id } } as const;
    const stage: IAutoMovieEnvironmentDeclaration = {
      type: "environment", id: "stage", entries: [],
      space: {
        type: "space", id: "yard",
        places: [{ name: "rack/box", use, frame: { xyz: [-4, 0, 0], xyzw: [0, 0, 0, 1] } }],
        children: [{
          name: "rack", frame: { xyz: [3, 0, 0], xyzw: [0, 1, 0, 0] },
          space: {
            type: "space", id: "module",
            places: [{ name: "box", use, frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } }],
          },
        }],
      },
    };
    assert.ok(compiler.replace([kit, stage]).success);
    const source = compiler.parts.appearance(kit.id);
    if (!source.success) assert.fail(JSON.stringify(source.errors));
    const { object } = AutoMovieRenderSceneLayout.buildModel(source.value);
    const local: THREE.Box3 = new THREE.Box3();
    try {
      local.setFromObject(object, true);
      assert.ok(vclose(local.min, { x: -0.125, y: -0.25, z: -0.375 }, 1e-7));
      assert.ok(vclose(local.max, { x: 0.125, y: 0.25, z: 0.375 }, 1e-7));
    } finally {
      AutoMovieRenderSceneResource.createSubtreeRetirement(object)();
    }
    const built = compiler.environment.compile(stage.id);
    if (!built.success) assert.fail(JSON.stringify(built.errors));
    const draws = compiler.environment.display(built.value);
    if (!draws.success) assert.fail(JSON.stringify(draws.errors));
    const models = new Map(draws.value.map(({ placement, model }) => [placement, model]));
    const { placements } = built.value;
    assert.deepEqual(placements.map(({ path }) => path), [["rack/box"], ["rack", "box"]]);
    assert.equal(models.size, 2);
    const { scene } = AutoMovieRenderSceneLayout.buildScene({
      scene: {
        id: stage.id, name: null, lights: [], cameras: [],
        nodes: placements.map(({ id, frame }) => ({
          id, model: id, motion: null, pose: null,
          transform: { translation: frame.position, rotation: frame.rotation, scale: { x: 1, y: 1, z: 1 } },
        })),
      },
      getModelObject: (id) => AutoMovieRenderSceneLayout.buildModel(models.get(id)!),
    });
    try {
      scene.updateMatrixWorld(true);
      for (const [index, x] of [-4, 2].entries()) {
        const node = scene.getObjectByName(placements[index]!.id)!;
        const box: THREE.Box3 = new THREE.Box3().setFromObject(node, true);
        assert.deepEqual(box, local.clone().translate(new THREE.Vector3(x, 0, 0)));
      }
    } finally {
      AutoMovieRenderSceneResource.createSubtreeRetirement(scene)();
    }
  });

  test("keeps the place of a node whose model nobody has, names it, and draws every other node", (): void => {
    const design: IAutoMovieSceneDisplay = sceneFixture();
    const { scene } = buildScene(design, (model): IAutoMovieRenderModelObject | undefined => model === "door-model"
      ? undefined : { object: new THREE.Group(), bones: new Map(), parts: new Map() });
    for (const { id, model } of design.nodes) {
      const group: THREE.Object3D = scene.getObjectByName(id)!;
      const missing: boolean = model === "door-model";
      assert.equal(group.children.length, missing ? 0 : 1);
      assert.deepEqual(readDrawFaults(group).map(({ code }): string => code), missing ? ["model-missing"] : []);
    }
  });
});

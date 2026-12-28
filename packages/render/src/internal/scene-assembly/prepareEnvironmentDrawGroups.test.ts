import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieModel,
  IAutoMovieModelPublication,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { drawWithRepeats } from "../repeat-batching/drawWithRepeats";
import { SCENE_NODE_IDS } from "../semantic-mask/SCENE_NODE_IDS";
import { createModel } from "../test/engine/createModel";
import { prepareEnvironmentDrawGroups } from "./prepareEnvironmentDrawGroups";
import { prepareSceneModel } from "./prepareSceneModel";

describe("prepareEnvironmentDrawGroups (#8760)", (): void => {
  function plantedInstances(
    count: number,
    options?: {
      readonly mirroredHalf?: boolean;
      readonly tinted?: boolean;
      readonly pathPrefix?: readonly [string, ...string[]];
    },
  ): IAutoMovieCompilerEnvironment.IInstances {
    const publication: IAutoMovieModelPublication = {
      type: "model-publication",
      id: "pub:pine",
    } as unknown as IAutoMovieModelPublication;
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

  test("shares one prepared template across planted instances and repeated kits, preserves authored paths, 3/4 split, mirrors, edits and cleanup", (): void => {
    const pineModel: IAutoMovieModel = { ...createModel(), id: "pine-model" };
    const kitModel: IAutoMovieModel = { ...createModel(), id: "kit-crate" };

    for (const count of [6, 8, 16]) {
      let templateBuilds: number = 0;
      const groups = prepareEnvironmentDrawGroups({
        draws: [
          { placement: "kit/a", model: kitModel },
          { placement: "kit/b", model: kitModel },
        ],
        instances: [plantedInstances(count, { mirroredHalf: true })],
        resolveModel: () => pineModel,
        prepareTemplate: (model, resolveTexture) => {
          ++templateBuilds;
          return prepareSceneModel(model, resolveTexture);
        },
      });
      try {
        // Strictly 2 shared templates (1 pine prototype + 1 kit model), never count + 2 fresh builds.
        assert.equal(templateBuilds, 2);
        assert.equal(groups.templates.size, 2);
        // Each visible occurrence mounted exactly once.
        assert.equal(groups.occurrences.size, count + 2);
        const pineTemplate = groups.templates.get("proto:pine:pine-model")!;
        assert.equal(pineTemplate.liveInstanceCount, count);

        // Authored path, set parent frame and slot identity preserved.
        const first = groups.occurrences.get("terrain/grove/plant-0")!;
        assert.equal(SCENE_NODE_IDS.get(first.group), "terrain/grove/plant-0");
        assert.equal(first.slotId, "plant-0");
        assert.equal(first.prototypeId, "pine");
        groups.root.updateMatrixWorld(true);
        const worldPos = new THREE.Vector3();
        first.group.getWorldPosition(worldPos);
        assert.deepEqual([worldPos.x, worldPos.y, worldPos.z], [10, 0, -4]);

        // Moving parent frame propagates cleanly to all occurrences without mutating local state.
        const setGroup = groups.sets.get("terrain/grove")!;
        setGroup.position.x = 25;
        groups.root.updateMatrixWorld(true);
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

        // Verify 3/4 split & mirrored batch separation through real drawWithRepeats.
        const scene = new THREE.Scene();
        scene.add(groups.root);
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
        drawWithRepeats(renderer, scene, () => renderer.render(scene));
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
      }
      assert.equal(groups.occurrences.size, 0);
      assert.equal(groups.templates.size, 0);
    }

    // Palette tints keep distinct occurrence colors without mutating shared template material.
    const tinted = prepareEnvironmentDrawGroups({
      instances: [plantedInstances(4, { tinted: true })],
      resolveModel: () => pineModel,
      resolvePaletteColor: (name) =>
        name === "#00ff00" ? new THREE.Color(0x00ff00) : new THREE.Color(0xff0000),
    });
    try {
      assert.equal(tinted.templates.size, 1);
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
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCorePopulationRuntime } from "@automovie/core";
import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieInstanceSlot,
  IAutoMovieModel,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInstanceSet } from "../../index";
import { createModel } from "../test/engine/createModel";
import { buildInstancedInstanceSet } from "./buildInstancedInstanceSet";

describe("buildInstancedInstanceSet", (): void => {
  /** Three red boxes two metres apart in one row, 10 m in front of the origin. */
  const compiled: IAutoMovieCompiledInstanceSet =
    AutoMovieCorePopulationRuntime.materializeCompiledInstanceSet({
      instanceSet: {
        id: "crates",
        model: "box",
        count: 3,
        layout: { kind: "grid", rows: 1, columns: 3, spacing: { x: 2, z: 2 } },
        anchor: { x: 1, y: 0, z: -10 },
        facingDeg: 0,
        seed: 7,
        variation: {
          scale: { min: 1, max: 1 },
          palette: ["#ff0000"],
          traits: [{ name: "sway", min: 0, max: 1 }],
        },
      },
      world: { routes: [] },
    });
  /** The compiled identity the base prototype's one tier draws. */
  const runtimeModel: string = compiled.prototypes[0]!.lod[0]!.runtimeModel;
  const models: ReadonlyMap<string, IAutoMovieModel> = new Map([
    [runtimeModel, { ...createModel(null), id: runtimeModel }],
  ]);

  function camera(yaw: number): THREE.PerspectiveCamera {
    const result: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    result.rotation.y = yaw;
    return result;
  }

  test("draws every slot as one batch per chunk, prototype and tier at the slot's own placement, colour and traits", (): void => {
    const built = buildInstancedInstanceSet({ instanceSet: compiled, models });
    if (!built.success) throw new Error(built.errors[0]!.reason);
    const set = built.value;
    try {
      assert.equal(set.object.name, "instance-set:crates");
      const meshes: THREE.InstancedMesh[] = set.object.children.filter(
        (child: THREE.Object3D): child is THREE.InstancedMesh => child instanceof THREE.InstancedMesh,
      );
      assert.deepEqual(
        meshes.map((mesh: THREE.InstancedMesh): [string, number, boolean] => [mesh.name, mesh.count, mesh.visible]),
        [["crates:0:default:near", 3, false]],
      );
      const [mesh] = meshes;
      const slotOf: (slot: number) => IAutoMovieInstanceSlot =
        AutoMovieCorePopulationRuntime.prepareInstanceSlot(compiled);
      assert.deepEqual(mesh!.userData.automovieSlots, [0, 1, 2]);
      set.object.updateMatrixWorld(true);
      const traits: THREE.BufferAttribute = mesh!.geometry.getAttribute("automovieTrait0") as THREE.BufferAttribute;
      for (const index of [0, 1, 2]) {
        const slot: IAutoMovieInstanceSlot = slotOf(index);
        const matrix: THREE.Matrix4 = new THREE.Matrix4();
        mesh!.getMatrixAt(index, matrix);
        const placed: THREE.Vector3 = new THREE.Vector3()
          .setFromMatrixPosition(matrix)
          .applyMatrix4(set.object.matrixWorld);
        assert.ok(placed.distanceTo(new THREE.Vector3(slot.position.x, slot.position.y, slot.position.z)) < 1e-12);
        // The palette swatch is pure sRGB red, linear (1, 0, 0) under any transfer.
        assert.deepEqual(mesh!.getColorAt(index, new THREE.Color()).toArray(), [1, 0, 0]);
        assert.equal(traits.getX(index), Math.fround(slot.traits.sway!));
      }
      assert.deepEqual(set.stats, { visible: { hero: 0, near: 0, far: 0 }, culled: 0, hidden: 0 });
    } finally {
      set.dispose();
    }
  });

  test("shows the selected tier of a chunk in view and hides and counts a chunk behind the camera", (): void => {
    const set = AutoMovieRenderInstanceSet.buildInstancedInstanceSet({ instanceSet: compiled, models });
    try {
      const mesh: THREE.Object3D = set.object.children[0]!;
      set.update(camera(0), 720);
      assert.deepEqual([set.stats.visible, set.stats.culled, mesh.visible], [{ hero: 0, near: 3, far: 0 }, 0, true]);
      set.update(camera(Math.PI), 720);
      assert.deepEqual([set.stats.visible, set.stats.culled, mesh.visible], [{ hero: 0, near: 0, far: 0 }, 3, false]);
    } finally {
      set.dispose();
    }
  });

  test("refuses a set whose prototype names a model the caller did not supply", (): void => {
    const built = buildInstancedInstanceSet({ instanceSet: compiled, models: new Map() });
    assert.equal(built.success, false);
    assert.equal(built.value, null);
    assert.throws(
      (): unknown => AutoMovieRenderInstanceSet.buildInstancedInstanceSet({ instanceSet: compiled, models: new Map() }),
      { message: `Instance set "crates" prototype "default" LOD "near" references missing runtime model "${runtimeModel}".` },
    );
  });

  test("empties the group on release, tolerates a second release and refuses a later update", (): void => {
    const set = AutoMovieRenderInstanceSet.buildInstancedInstanceSet({ instanceSet: compiled, models });
    const parent: THREE.Group = new THREE.Group();
    parent.add(set.object);
    set.dispose();
    assert.equal(set.object.parent, null);
    assert.equal(set.object.children.length, 0);
    set.dispose();
    assert.throws((): void => set.update(camera(0), 720), /Instance set "crates" is disposed\./u);
  });
});

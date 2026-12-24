import { AutoMovieGeometryPlantingGrowthOperations } from "@automovie/geometry";
import type {
  IAutoMoviePlantingArrangement,
  IAutoMoviePlantingDetail,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingState,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderBuildPlantingObjectProps } from "../../scene/geometry/IAutoMovieRenderBuildPlantingObjectProps";
import type { IAutoMovieRenderPlantingObject } from "../../scene/geometry/IAutoMovieRenderPlantingObject";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { plantingCluster } from "../test/render/plantingCluster";
import { plantingRecipe } from "../test/render/plantingRecipe";
import { buildScenePlantingObject } from "./buildScenePlantingObject";

const FOLIAGE: IAutoMoviePlantingDomain["foliage"] = {
  density: 4,
  minLevel: 1,
  size: { x: 0.05, y: 0.125, z: 0.05 },
  scaleJitter: 0,
  rollJitter: 0,
};

const FINE: IAutoMoviePlantingDetail = {
  tolerance: 0.001,
  minRadius: 0,
  joinDeg: 30,
  leafShare: 1,
  maxLeafGrowth: 1,
};

const LEVELS: IAutoMovieRenderBuildPlantingObjectProps["levels"] = [
  { tier: "close", minimumPixels: 100, deadband: 0.1, detail: FINE },
  {
    tier: "far",
    minimumPixels: 0,
    deadband: 0,
    detail: { ...FINE, tolerance: 0.01, leafShare: 0.5, maxLeafGrowth: 2 },
  },
];

function grow(overrides: Partial<IAutoMoviePlantingDomain> = {}): IAutoMoviePlantingState {
  return AutoMovieGeometryPlantingGrowthOperations.growPlanting(
    plantingRecipe({ foliage: FOLIAGE, ...overrides }),
  );
}

function arrange(
  overrides: Parameters<typeof plantingCluster>[0] = {},
): IAutoMoviePlantingArrangement {
  return AutoMovieGeometryPlantingGrowthOperations.arrangePlantingCluster(plantingCluster(overrides));
}

function build(
  overrides: Partial<IAutoMovieRenderBuildPlantingObjectProps> = {},
): IAutoMovieRenderPlantingObject {
  const built = buildScenePlantingObject({
    plant: grow(),
    arrangement: arrange(),
    levels: LEVELS,
    ...overrides,
  });
  assert.ok(built.success, JSON.stringify(built));
  return built.value;
}

/** The batches a camera would draw. */
function visible(object: IAutoMovieRenderPlantingObject): THREE.Object3D[] {
  return object.object.children.filter((child) => child.visible);
}

/** Counts how often a resource is released. */
function watch(resource: THREE.BufferGeometry | THREE.Material): () => number {
  let count: number = 0;
  (resource as THREE.BufferGeometry).addEventListener("dispose", () => ++count);
  return () => count;
}

/** A camera `distance` metres in front of the bed. */
function camera(distance: number): THREE.PerspectiveCamera {
  const eye = new THREE.PerspectiveCamera(50, 1, 0.1, 1000);
  eye.position.set(0, 0.5, distance);
  eye.updateMatrixWorld(true);
  return eye;
}

describe("buildScenePlantingObject", () => {
  test("stands every member at its own place, turn and scale of each axis", () => {
    const arrangement = arrange();
    const { levels } = build({ arrangement });
    const { wood, leaves } = levels[0]!;
    assert.equal(wood.count, arrangement.placements.length);
    assert.equal(leaves.count, arrangement.placements.length);
    for (const [at, { translation, rotation, scale }] of arrangement.placements.entries()) {
      assert.notEqual(scale.x, scale.y);
      for (const batch of [wood, leaves]) {
        const matrix = new THREE.Matrix4();
        batch.getMatrixAt(at, matrix);
        const local = new THREE.Vector3(0.25, 1, -0.5);
        // Scaled on the plant's own axes, then turned, then moved.
        const expected = new THREE.Vector3(0.25 * scale.x, scale.y, -0.5 * scale.z)
          .applyQuaternion(
            new THREE.Quaternion(rotation.x, rotation.y, rotation.z, rotation.w),
          )
          .add(new THREE.Vector3(translation.x, translation.y, translation.z));
        assert.ok(local.applyMatrix4(matrix).distanceTo(expected) < 1e-6);
      }
    }
  });

  test("draws the triangles it planned, in two batches that share one buffer", () => {
    const object = build();
    const buffers = new Set(
      object.levels.flatMap(({ wood, leaves }) => [wood.instanceMatrix, leaves.instanceMatrix]),
    );
    assert.equal(buffers.size, 1);
    for (const { plan, wood, leaves } of object.levels) {
      assert.equal(wood.geometry.index!.count, 3 * plan.wood.triangles);
      assert.equal(leaves.geometry.index!.count, 3 * plan.leaves.triangles);
    }
    assert.equal(visible(object).length, 2);
  });

  test("encloses every drawn vertex, so no member is culled while in view", () => {
    for (const { wood, leaves } of build().levels)
      for (const batch of [wood, leaves]) {
        const sphere = batch.boundingSphere!;
        const positions = batch.geometry.getAttribute("position");
        const matrix = new THREE.Matrix4();
        const vertex = new THREE.Vector3();
        for (let member = 0; member < batch.count; ++member) {
          batch.getMatrixAt(member, matrix);
          for (let at = 0; at < positions.count; ++at)
            assert.ok(
              vertex
                .fromBufferAttribute(positions, at)
                .applyMatrix4(matrix)
                .distanceTo(sphere.center) <=
                sphere.radius + 1e-5,
            );
        }
      }
  });

  test("shows the fine level near and the coarse one far", () => {
    const object = build();
    object.update(camera(3), 1080);
    assert.deepEqual(visible(object), [object.levels[0]!.wood, object.levels[0]!.leaves]);
    object.update(camera(200), 1080);
    assert.deepEqual(visible(object), [object.levels[1]!.wood, object.levels[1]!.leaves]);
  });

  test("hides what holds nothing and bounds it at a point", () => {
    const bare = build({ plant: grow({ foliage: null }) });
    assert.deepEqual(visible(bare), [bare.levels[0]!.wood]);
    const dormant = build({ plant: grow({ growth: { stage: 0, onset: 0.25 } }) });
    const empty = build({ arrangement: { ...arrange(), placements: [] } });
    for (const object of [dormant, empty]) {
      assert.equal(visible(object).length, 0);
      for (const { wood, leaves } of object.levels)
        for (const batch of [wood, leaves]) assert.equal(batch.boundingSphere!.radius, 0);
      object.update(camera(3), 1080);
      assert.equal(visible(object).length, 0);
    }
  });

  test("keeps the wood when only the leaves change", () => {
    const plant = grow();
    const arrangement = arrange();
    const object = build({ plant, arrangement });
    const { wood, leaves } = object.levels[0]!;
    const [keptWood, oldLeaves] = [wood.geometry, leaves.geometry];
    const matrices = wood.instanceMatrix;
    const [woodReleased, leavesReleased] = [watch(keptWood), watch(oldLeaves)];
    const edited = object.edit({
      plant: {
        ...plant,
        leaves: plant.leaves.map((leaf) => ({
          ...leaf,
          scale: { x: 2 * leaf.scale.x, y: leaf.scale.y, z: leaf.scale.z },
        })),
      },
      arrangement,
      levels: LEVELS,
    });
    assert.ok(edited.success);
    assert.equal(object.levels[0]!.wood.geometry, keptWood);
    assert.equal(object.levels[0]!.wood.instanceMatrix, matrices);
    assert.notEqual(object.levels[0]!.leaves.geometry, oldLeaves);
    assert.deepEqual([woodReleased(), leavesReleased()], [0, 1]);
  });

  test("keeps both meshes when the members move or the material changes", () => {
    const plant = grow();
    const object = build({ plant });
    const before = object.levels.flatMap(({ wood, leaves }) => [wood.geometry, leaves.geometry]);
    const leafMaterial = new THREE.MeshBasicMaterial();
    const moved = arrange({ seed: 99, count: 3 });
    assert.ok(object.edit({ plant, arrangement: moved, levels: LEVELS, leafMaterial }).success);
    assert.deepEqual(
      object.levels.flatMap(({ wood, leaves }) => [wood.geometry, leaves.geometry]).map((geometry, at) => geometry === before[at]),
      before.map(() => true),
    );
    const { wood, leaves } = object.levels[0]!;
    assert.equal(leaves.material, leafMaterial);
    assert.equal(wood.count, moved.placements.length);
    const matrix = new THREE.Matrix4();
    wood.getMatrixAt(0, matrix);
    const { x, y, z } = moved.placements[0]!.translation;
    assert.ok(
      new THREE.Vector3().setFromMatrixPosition(matrix).distanceTo(new THREE.Vector3(x, y, z)) < 1e-6,
    );
  });

  test("stays as it was when an edit is refused", () => {
    const plant = grow();
    const object = build({ plant });
    const before = object.levels;
    const children = [...object.object.children];
    const refused = object.edit({
      plant,
      arrangement: arrange({ seed: 99 }),
      levels: [{ tier: "close", minimumPixels: 0, deadband: 0, detail: { ...FINE, tolerance: 0 } }],
    });
    assert.equal(refused.success, false);
    assert.equal(object.levels, before);
    assert.deepEqual(object.object.children, children);
  });

  test("is an empty group that names the missing level until an edit brings one", () => {
    const plant = grow();
    const arrangement = arrange();
    const bare = buildScenePlantingObject({ plant, arrangement, levels: [] });
    assert.ok(!bare.success && bare.value !== null);
    assert.deepEqual(bare.errors.map(({ path }) => path), ["$input.levels"]);
    const object = bare.value;
    object.update(camera(3), 1080);
    assert.deepEqual([object.object.children.length, readDrawFaults(object.object).length], [0, 1]);
    assert.ok(object.edit({ plant, arrangement, levels: LEVELS }).success);
    object.update(camera(3), 1080);
    assert.deepEqual(visible(object), [object.levels[0]!.wood, object.levels[0]!.leaves]);
    assert.equal(readDrawFaults(object.object).length, 0);
    const released = object.levels.flatMap(({ wood, leaves }) => [watch(wood.geometry), watch(leaves.geometry)]);
    const emptied = object.edit({ plant, arrangement, levels: [] });
    assert.ok(!emptied.success);
    assert.deepEqual(emptied.value, []);
    assert.deepEqual(released.map((count) => count()), released.map(() => 1));
    assert.deepEqual([object.object.children.length, readDrawFaults(object.object).length], [0, 1]);
    object.dispose();
  });

  test("releases what it made once and never a borrowed material", () => {
    const branchMaterial = new THREE.MeshBasicMaterial();
    const borrowed = watch(branchMaterial);
    const object = build({ branchMaterial });
    const owned = object.levels.flatMap(({ wood, leaves }) => [
      watch(wood.geometry),
      watch(leaves.geometry),
    ]);
    const leafMaterial = watch(object.levels[0]!.leaves.material as THREE.Material);
    object.dispose();
    object.dispose();
    assert.deepEqual(owned.map((count) => count()), owned.map(() => 1));
    assert.equal(leafMaterial(), 1);
    assert.equal(borrowed(), 0);
  });
});

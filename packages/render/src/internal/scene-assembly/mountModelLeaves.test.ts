import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieMotionBranch,
  IAutoMovieWind,
} from "@automovie/interface";
import assert from "node:assert/strict";
import type * as THREE from "three";
import { describe, it } from "vitest";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderPreparedModel } from "../../scene/mesh/IAutoMovieRenderPreparedModel";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { prepareSceneModel } from "./prepareSceneModel";

describe("IAutoMovieRenderModelInstance.leaves", () => {
  it("turns one instance's leaves and leaves its sibling's geometry as it was", () => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(shrub(STEMS));
    const a: IAutoMovieRenderModelInstance = prepared.instantiate();
    const b: IAutoMovieRenderModelInstance = prepared.instantiate();
    const leafA: THREE.Mesh = a.model.parts.get("leaves") as THREE.Mesh;
    const leafB: THREE.Mesh = b.model.parts.get("leaves") as THREE.Mesh;
    const shared: THREE.BufferGeometry = leafA.geometry;
    assert.equal(leafB.geometry, shared);
    shared.computeBoundingBox();
    const rest: THREE.Box3 = shared.boundingBox!.clone();

    const leaves = a.leaves(GUSTY);
    leaves.apply(1.5);
    const own: THREE.BufferGeometry = leafA.geometry;
    assert.notEqual(own, shared);
    assert.equal(readVertexDeformations(leafA).length, 1);
    assert.equal(own.getAttribute("position"), shared.getAttribute("position"));
    assert.equal(own.index, shared.index);
    assert.notEqual(own.getAttribute("automovieLeafBase"), undefined);
    assert.ok(own.boundingBox!.max.y > rest.max.y);

    assert.equal(leafB.geometry, shared);
    assert.equal(readVertexDeformations(leafB).length, 0);
    assert.equal(shared.getAttribute("automovieLeafBase"), undefined);
    assert.ok(shared.boundingBox!.equals(rest));
    assert.equal(readVertexDeformations(a.model.parts.get("stem")!).length, 0);

    let held: string[] | null = null;
    own.addEventListener("dispose", (): void => {
      held = [...Object.keys(own.attributes), ...(own.index === null ? [] : ["index"])];
    });
    leaves.dispose();
    leaves.dispose();
    assert.deepEqual(held, []);
    assert.equal(leafA.geometry, shared);
    assert.equal(readVertexDeformations(leafA).length, 0);
    assert.equal(shared.getAttribute("automovieLeafBase"), undefined);
    a.dispose();
    b.dispose();
    prepared.dispose();
  });

  it("turns nothing for a model without stems", () => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(shrub(undefined));
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const leaf: THREE.Mesh = instance.model.parts.get("leaves") as THREE.Mesh;
    const geometry: THREE.BufferGeometry = leaf.geometry;
    const material: THREE.Material | THREE.Material[] = leaf.material;
    const leaves = instance.leaves(GUSTY);
    leaves.apply(2);
    assert.equal(leaf.geometry, geometry);
    assert.equal(leaf.material, material);
    leaves.dispose();
    prepared.dispose(true);
  });

  it("names a stem for a part that is not drawn, and turns the leaves that are", () => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(
      shrub({ ...STEMS, petals: STEMS.leaves! }),
    );
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const leaf: THREE.Mesh = instance.model.parts.get("leaves") as THREE.Mesh;
    instance.leaves(GUSTY);
    assert.equal(readVertexDeformations(leaf).length, 1);
    const [fault, ...others] = readDrawFaults(instance.model.object);
    assert.deepEqual([fault?.code, fault?.about, others.length], ["leaves-missing", "petals", 0]);
    prepared.dispose(true);
  });

  it("gives the leaves back when the instance is disposed", () => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(shrub(STEMS));
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const leaf: THREE.Mesh = instance.model.parts.get("leaves") as THREE.Mesh;
    const shared: THREE.BufferGeometry = leaf.geometry;
    instance.leaves(GUSTY);
    assert.notEqual(leaf.geometry, shared);
    instance.dispose();
    assert.equal(leaf.geometry, shared);
    assert.equal(readVertexDeformations(leaf).length, 0);
    assert.throws(() => instance.leaves(GUSTY), /has been disposed/);
    prepared.dispose();
  });
});

/** A leaf: 4 cm of stem bearing 30 cm² of blade. */
const STEMS: Readonly<Record<string, IAutoMovieMotionBranch>> = {
  leaves: {
    length: 0.04,
    radius: 0.0012,
    tip: 0.0008,
    stiffness: 2e8,
    density: 900,
    leaves: 0.003,
    damping: 0.3,
  },
};

const GUSTY: IAutoMovieWind = {
  mean: { x: 4, y: 0, z: 3 },
  gusts: { intensity: 0.3, length: 3, seed: "crown" },
  shear: { height: 2, exponent: 0.2 },
};

/** A stem part and a part of two blades whose `v` runs from base to tip. */
function shrub(
  stems: Readonly<Record<string, IAutoMovieMotionBranch>> | undefined,
): IAutoMovieModel {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const [base, along] of [
    [[0, 1, 0], [0, 0.1, 0]],
    [[0.2, 1.05, 0.1], [0.06, 0.06, 0.05]],
  ] as const) {
    const first: number = positions.length / 3;
    for (const v of [0, 1])
      for (const u of [0, 0.5, 1]) {
        positions.push(
          base[0] + along[0] * v + (u - 0.5) * 0.04,
          base[1] + along[1] * v,
          base[2] + along[2] * v,
        );
        uvs.push(u, v);
      }
    for (const [x, y, z] of [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4]] as const)
      indices.push(first + x, first + y, first + z);
  }
  const blades: IAutoMovieMesh = { positions, normals: null, uvs, indices, skin: null };
  const stem: IAutoMovieMesh = {
    positions: [0, 0, 0, 0.02, 0, 0, 0, 1, 0],
    normals: null,
    uvs: null,
    indices: [0, 1, 2],
    skin: null,
  };
  return {
    id: "shrub",
    name: "shrub",
    origin: "generated",
    asset: null,
    parts: [
      {
        id: "stem",
        name: "stem",
        geometry: { type: "mesh", mesh: stem },
        material: null,
        attachedBone: null,
        transform: null,
      },
      {
        id: "leaves",
        name: "leaves",
        geometry: { type: "mesh", mesh: blades },
        material: null,
        attachedBone: null,
        transform: null,
      },
    ],
    skeleton: null,
    body: null,
    materials: [],
    ...(stems === undefined ? {} : { stems }),
  };
}

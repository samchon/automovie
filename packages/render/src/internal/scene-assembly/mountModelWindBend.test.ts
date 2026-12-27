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

describe("IAutoMovieRenderModelInstance.windBend", () => {
  it("turns one instance's plates and leaves its sibling's geometry as it was", () => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(fixture(STEMS));
    const a: IAutoMovieRenderModelInstance = prepared.instantiate();
    const b: IAutoMovieRenderModelInstance = prepared.instantiate();
    const plateA: THREE.Mesh = a.model.parts.get("plates") as THREE.Mesh;
    const plateB: THREE.Mesh = b.model.parts.get("plates") as THREE.Mesh;
    const shared: THREE.BufferGeometry = plateA.geometry;
    assert.equal(plateB.geometry, shared);
    shared.computeBoundingBox();
    const rest: THREE.Box3 = shared.boundingBox!.clone();

    const bend = a.windBend(GUSTY);
    bend.apply(1.5);
    const own: THREE.BufferGeometry = plateA.geometry;
    assert.notEqual(own, shared);
    assert.equal(readVertexDeformations(plateA).length, 1);
    assert.equal(own.getAttribute("position"), shared.getAttribute("position"));
    assert.equal(own.index, shared.index);
    assert.notEqual(own.getAttribute("automovieBendBase"), undefined);
    assert.ok(own.boundingBox!.max.y > rest.max.y);

    assert.equal(plateB.geometry, shared);
    assert.equal(readVertexDeformations(plateB).length, 0);
    assert.equal(shared.getAttribute("automovieBendBase"), undefined);
    assert.ok(shared.boundingBox!.equals(rest));
    assert.equal(readVertexDeformations(a.model.parts.get("post")!).length, 0);

    let held: string[] | null = null;
    own.addEventListener("dispose", (): void => {
      held = [...Object.keys(own.attributes), ...(own.index === null ? [] : ["index"])];
    });
    bend.dispose();
    bend.dispose();
    assert.deepEqual(held, []);
    assert.equal(plateA.geometry, shared);
    assert.equal(readVertexDeformations(plateA).length, 0);
    assert.equal(shared.getAttribute("automovieBendBase"), undefined);
    a.dispose();
    b.dispose();
    prepared.dispose();
  });

  it("turns nothing for a model without stems", () => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(fixture(undefined));
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const plate: THREE.Mesh = instance.model.parts.get("plates") as THREE.Mesh;
    const geometry: THREE.BufferGeometry = plate.geometry;
    const material: THREE.Material | THREE.Material[] = plate.material;
    const bend = instance.windBend(GUSTY);
    bend.apply(2);
    assert.equal(plate.geometry, geometry);
    assert.equal(plate.material, material);
    bend.dispose();
    prepared.dispose(true);
  });

  it("records wind-bend-missing for an undrawn part and turns the plates that are drawn", () => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(
      fixture({ ...STEMS, missing: STEMS.plates! }),
    );
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const plate: THREE.Mesh = instance.model.parts.get("plates") as THREE.Mesh;
    instance.windBend(GUSTY);
    assert.equal(readVertexDeformations(plate).length, 1);
    const [fault, ...others] = readDrawFaults(instance.model.object);
    assert.deepEqual([fault?.code, fault?.about, others.length], ["wind-bend-missing", "missing", 0]);
    prepared.dispose(true);
  });

  it("restores shared geometry when the instance is disposed", () => {
    const prepared: IAutoMovieRenderPreparedModel = prepareSceneModel(fixture(STEMS));
    const instance: IAutoMovieRenderModelInstance = prepared.instantiate();
    const plate: THREE.Mesh = instance.model.parts.get("plates") as THREE.Mesh;
    const shared: THREE.BufferGeometry = plate.geometry;
    instance.windBend(GUSTY);
    assert.notEqual(plate.geometry, shared);
    instance.dispose();
    assert.equal(plate.geometry, shared);
    assert.equal(readVertexDeformations(plate).length, 0);
    assert.throws(() => instance.windBend(GUSTY), /has been disposed/);
    prepared.dispose();
  });
});

const STEMS: Readonly<Record<string, IAutoMovieMotionBranch>> = {
  plates: {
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
  gusts: { intensity: 0.3, length: 3, seed: "field" },
  shear: { height: 2, exponent: 0.2 },
};

function fixture(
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
  const post: IAutoMovieMesh = {
    positions: [0, 0, 0, 0.02, 0, 0, 0, 1, 0],
    normals: null,
    uvs: null,
    indices: [0, 1, 2],
    skin: null,
  };
  return {
    id: "plate-fixture",
    name: "plate-fixture",
    origin: "generated",
    asset: null,
    parts: [
      {
        id: "post",
        name: "post",
        geometry: { type: "mesh", mesh: post },
        material: null,
        attachedBone: null,
        transform: null,
      },
      {
        id: "plates",
        name: "plates",
        geometry: { type: "mesh", mesh: blades },
        material: null,
        attachedBone: null,
        transform: null,
      },
    ],
    body: null,
    materials: [],
    ...(stems === undefined ? {} : { stems }),
  };
}

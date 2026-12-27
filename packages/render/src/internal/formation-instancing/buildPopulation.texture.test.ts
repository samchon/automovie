import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderPopulation } from "../../index";
import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";

/** Two oak-card members, one metre apart, 10 m in front of the origin. */
const compiled: IAutoMovieCompiledPopulation =
  AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
    projectionRadii: new Map([["card", 0.5]]),
    population: {
      id: "sprigs",
      model: "card",
      count: 2,
      layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 1, z: 1 } },
      anchor: { x: 0, y: 0, z: -10 },
      facingDeg: 0,
      seed: 7,
      variation: { scale: { min: 1, max: 1 }, palette: ["#ffffff"], traits: [] },
    },
  });
const runtimeModel: string = compiled.prototypes[0]!.lod[0]!.runtimeModel;

test("draws a cut-out card's texture in a population and names its absence", (): void => {
  // Two texels straddle the half-coverage edge, as the hair card's test draws.
  const map: THREE.DataTexture = new THREE.DataTexture(
    Uint8Array.of(255, 255, 255, 127, 255, 255, 255, 128), 2, 1,
  );
  const models: ReadonlyMap<string, IAutoMovieModel> = new Map([[runtimeModel, card(runtimeModel)]]);
  let set: IAutoMovieRenderPopulationObject | null = null;
  try {
    const refused: ReturnType<typeof AutoMovieRenderPopulation.preparePopulation> =
      AutoMovieRenderPopulation.preparePopulation({ population: compiled, models });
    assert.ok(!refused.success);
    assert.deepEqual(
      refused.errors.map(({ path, reason }) => [path, /binds textures/u.test(reason)]),
      [["$input.population.prototypes[0].lod[0].runtimeModel.materials", true]],
    );
    refused.value.dispose();

    set = AutoMovieRenderPopulation.buildPopulation({
      population: compiled,
      models,
      resolveTexture: (): THREE.DataTexture => map,
    });
    const mesh: THREE.Object3D | undefined = set.object.children[0];
    assert.ok(mesh instanceof THREE.InstancedMesh);
    assert.equal(mesh.count, 2);
    const materials: THREE.Material[] = [mesh.material].flat();
    assert.equal(materials.length, 1);
    const drawn: THREE.MeshStandardMaterial = materials[0] as THREE.MeshStandardMaterial;
    assert.equal(drawn.map, map);
    assert.equal(map.colorSpace, THREE.SRGBColorSpace);
    assert.equal(drawn.alphaTest, 0.5);
    assert.equal(drawn.transparent, false);
    assert.equal(drawn.side, THREE.DoubleSide);
    assert.ok(mesh.geometry.hasAttribute("uv"));
  } finally {
    set?.dispose();
    map.dispose();
  }
});

test.each([true, false])("shared population edit resolves each generated card's private texture binding (alias %s)", (alias: boolean): void => {
  const source = compiled.prototypes[0]!;
  const first: IAutoMovieModel = card(runtimeModel);
  const maps = [new THREE.DataTexture(), new THREE.DataTexture()];
  let bindings = 0;
  const built = AutoMovieRenderPopulation.preparePopulation({
    population: {
      ...compiled,
      prototypes: [{
        ...source,
        lod: [
          { ...source.lod[0]!, tier: "near", minimumPixels: 24 },
          { ...source.lod[0]!, tier: "far", runtimeModel: "other" },
        ],
      }],
    },
    models: new Map([[runtimeModel, first], ["other", alias ? first : card("other")]]),
    resolveTexture: () => maps[bindings++],
  });
  try {
    assert.ok(built.success);
    assert.equal(bindings, 2);
    for (const [index, mesh] of built.value.object.children.entries()) {
      assert.ok(mesh instanceof THREE.InstancedMesh);
      const material = [mesh.material].flat()[0];
      assert.ok(material instanceof THREE.MeshStandardMaterial);
      assert.equal(material.map, maps[index]);
    }
  } finally {
    built.value.dispose();
    for (const map of maps) map.dispose();
  }
});

/** One square card whose `v` runs from base to tip, under a masked texture. */
function card(id: string): IAutoMovieModel {
  const mesh: IAutoMovieMesh = {
    positions: [-0.1, 1, 0, 0.1, 1, 0, -0.1, 1.2, 0, 0.1, 1.2, 0],
    normals: null,
    uvs: [0, 0, 1, 0, 0, 1, 1, 1],
    indices: [0, 1, 3, 0, 3, 2],
    skin: null,
  };
  const material: IAutoMovieMaterial = {
    id: "card",
    name: null,
    baseColor: { r: 0.3, g: 0.45, b: 0.2, a: 1, hex: null },
    opacity: 1,
    metallic: 0,
    roughness: 0.6,
    emissive: null,
    doubleSided: true,
    alphaMode: "mask",
    alphaCutoff: 0.5,
    baseColorTexture: "card",
  };
  return {
    id,
    name: id,
    origin: "generated",
    asset: null,
    parts: [
      {
        id: "leaves",
        name: "leaves",
        geometry: { type: "mesh", mesh },
        material: "card",
        attachedBone: null,
        transform: null,
      },
    ],
    body: null,
    materials: [material],
  };
}

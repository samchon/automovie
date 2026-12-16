import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCorePopulationRuntime } from "@automovie/core";
import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieModel,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { createModel } from "../test/engine/createModel";
import type { IInstanceRepresentation } from "./IInstanceRepresentation";
import { prepareInstanceSetPrototypeRepresentation } from "./prepareInstanceSetPrototypeRepresentation";

describe("prepareInstanceSetPrototypeRepresentation", (): void => {
  const instanceSet: IAutoMovieCompiledInstanceSet =
    AutoMovieCorePopulationRuntime.materializeCompiledInstanceSet({
      instanceSet: {
        id: "crates",
        model: "box",
        count: 1,
        layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 2, z: 2 } },
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
        seed: 7,
        variation: { scale: { min: 1, max: 1 }, palette: ["#ff0000"], traits: [] },
      },
      world: { routes: [] },
    });
  const base: IAutoMovieCompiledInstancePrototype = instanceSet.prototypes[0]!;
  const runtimeModel: string = base.lod[0]!.runtimeModel;
  const model: IAutoMovieModel = { ...createModel(null), id: runtimeModel };
  const models: ReadonlyMap<string, IAutoMovieModel> = new Map([[runtimeModel, model]]);

  test("flattens a source named by two tiers once and publishes it only on success", (): void => {
    const prototype: IAutoMovieCompiledInstancePrototype = {
      ...base,
      lod: [
        { ...base.lod[0]!, tier: "near", maxDistance: 10 },
        { ...base.lod[0]!, tier: "far", maxDistance: null },
      ],
    };
    const prepared: Map<IAutoMovieModel | IAutoMovieRenderModelObject, IInstanceRepresentation> = new Map();
    const built: ReturnType<typeof prepareInstanceSetPrototypeRepresentation> =
      prepareInstanceSetPrototypeRepresentation({ instanceSet, models }, prototype, 0, prepared);
    if (!built.success) throw new Error(built.errors[0]!.reason);
    try {
      assert.equal(built.value.get("near"), built.value.get("far"));
      assert.deepEqual([...prepared.entries()], [[model, built.value.get("near")]]);
    } finally {
      built.value.get("near")!.geometry.dispose();
      for (const material of built.value.get("near")!.materials) material.dispose();
    }
  });

  test("leaves a representation another prototype draws intact when a later tier refuses", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const material: THREE.Material = new THREE.MeshStandardMaterial();
    const shared: IInstanceRepresentation = { geometry, materials: [material] };
    let disposals: number = 0;
    geometry.addEventListener("dispose", (): void => void ++disposals);
    material.addEventListener("dispose", (): void => void ++disposals);
    const prepared: Map<IAutoMovieModel | IAutoMovieRenderModelObject, IInstanceRepresentation> = new Map([[model, shared]]);
    const prototype: IAutoMovieCompiledInstancePrototype = {
      ...base,
      lod: [
        { ...base.lod[0]!, tier: "near", maxDistance: 10 },
        { ...base.lod[0]!, tier: "far", maxDistance: null, runtimeModel: "missing" },
      ],
    };
    const built: ReturnType<typeof prepareInstanceSetPrototypeRepresentation> =
      prepareInstanceSetPrototypeRepresentation({ instanceSet, models }, prototype, 1, prepared);
    if (built.success) throw new Error("A missing far tier must refuse the prototype.");
    assert.deepEqual(built.errors.map((error): string => error.path), ["$input.instanceSet.prototypes[1].lod[1].runtimeModel"]);
    assert.equal(disposals, 0);
    assert.deepEqual([...prepared.entries()], [[model, shared]]);
  });
});

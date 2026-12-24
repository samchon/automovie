import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledInstanceSet,
  IAutoMovieModel,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { createModel } from "../test/engine/createModel";
import { vertexColourMesh } from "../test/render/vertexColourMesh";
import { vertexColourModel } from "../test/render/vertexColourModel";
import type { IRigidPrototype } from "./IRigidPrototype";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import { prepareInstanceSetPrototypeRepresentation } from "./prepareInstanceSetPrototypeRepresentation";

describe("prepareInstanceSetPrototypeRepresentation", (): void => {
  const instanceSet: IAutoMovieCompiledInstanceSet =
    AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
      projectionRadii: new Map([["box", 0.5]]),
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

  test("equal rigid sources share only the matched buffers, also beside a tier without a model", (): void => {
    const adjacent: { current?: IRigidPrototype } = {};
    const prepared: Map<IAutoMovieModel | IAutoMovieRenderModelObject, IFormationTierRepresentation> = new Map();
    function prepare(source: IAutoMovieModel, missing: boolean = false) {
      const prototype: IAutoMovieCompiledInstancePrototype = missing
        ? { ...base, lod: [...base.lod, { ...base.lod[0]!, tier: "far", runtimeModel: "missing" }] }
        : base;
      return prepareInstanceSetPrototypeRepresentation(
        { instanceSet, models: new Map([[runtimeModel, source]]) }, prototype, 0, prepared, adjacent,
      );
    }
    const source: IAutoMovieModel = vertexColourModel([vertexColourMesh()]);
    const initial: ReturnType<typeof prepare> = prepare(source);
    assert.ok(initial.success);
    const first: IFormationTierRepresentation = initial.value.get("full")!;
    let released: number = 0;
    first.geometry.addEventListener("dispose", () => { ++released; });
    try {
      const partial: ReturnType<typeof prepare> = prepare(vertexColourModel([vertexColourMesh()]), true);
      assert.ok(!partial.success);
      assert.equal(partial.value!.get("far"), partial.value!.get("full"));
      assert.equal(partial.value!.get("full")!.geometry, first.geometry);
      assert.equal(released, 0);
      assert.equal(prepared.size, 2);
      const twin: ReturnType<typeof prepare> = prepare(vertexColourModel([vertexColourMesh()]));
      assert.ok(twin.success);
      assert.equal(twin.value.get("full")!.geometry, first.geometry);
      assert.notEqual(twin.value.get("full")!.materials[0], first.materials[0]);
      for (const edit of ["indices", "color", "opacity", "mirror", "getter", "label"] as const) {
        const control: ReturnType<typeof prepare> = prepare(vertexColourModel([vertexColourMesh()]));
        assert.ok(control.success);
        const mesh: ReturnType<typeof vertexColourMesh> = vertexColourMesh();
        const next: IAutoMovieModel = vertexColourModel([mesh]);
        if (edit === "indices") mesh.indices = [0, 2, 1];
        if (edit === "color") mesh.colors![0] = 0;
        if (edit === "opacity") next.materials[0]!.opacity = 0.5;
        if (edit === "mirror") next.parts[0]!.transform!.scale.x = -1;
        let reads: number = 0;
        if (edit === "label")
          Object.defineProperty(next, "name", { get: () => { ++reads; return "twin"; } });
        if (edit === "getter") {
          const positions: number[] | Float32Array = mesh.positions;
          Object.defineProperty(mesh, "positions", { get: () => positions });
        }
        const changed: ReturnType<typeof prepare> = prepare(next);
        assert.ok(changed.success);
        assert.notEqual(changed.value.get("full")!.geometry, control.value.get("full")!.geometry, edit);
        if (edit === "label") assert.ok(reads > 0);
        const restored: ReturnType<typeof prepare> = prepare(vertexColourModel([vertexColourMesh()]));
        assert.ok(restored.success);
        assert.notEqual(restored.value.get("full")!.geometry, changed.value.get("full")!.geometry, edit);
      }
    } finally {
      for (const geometry of new Set([...prepared.values()].map((tier) => tier.geometry))) geometry.dispose();
      for (const material of new Set([...prepared.values()].flatMap((tier) => tier.materials))) material.dispose();
    }
    assert.equal(released, 1);
  });

  test("keeps each part's colour under a tint set's palette and whitens it under an exact one", (): void => {
    const colourOf = (tint: boolean): number => {
      const set: IAutoMovieCompiledInstanceSet = {
        ...instanceSet,
        variation: { ...instanceSet.variation, ...(tint ? { tint } : {}) },
      };
      const built: ReturnType<typeof prepareInstanceSetPrototypeRepresentation> =
        prepareInstanceSetPrototypeRepresentation({ instanceSet: set, models }, base, 0, new Map());
      if (!built.success) throw new Error(built.errors[0]!.reason);
      const { geometry, materials } = built.value.get("full")!;
      try {
        const [material] = materials;
        assert.ok(material instanceof THREE.MeshStandardMaterial);
        return material.color.getHex(THREE.LinearSRGBColorSpace);
      } finally {
        geometry.dispose();
        for (const material of materials) material.dispose();
      }
    };
    // The palette multiplies the material's colour in three, so an exact
    // swatch needs white beneath it, and a tint the model's own red.
    assert.equal(colourOf(false), 0xffffff);
    assert.equal(
      colourOf(true),
      new THREE.Color().setRGB(0.8, 0.1, 0.1, THREE.LinearSRGBColorSpace).getHex(THREE.LinearSRGBColorSpace),
    );
  });

  test("flattens a source named by two tiers once and publishes it only on success", (): void => {
    const prototype: IAutoMovieCompiledInstancePrototype = {
      ...base,
      lod: [
        { ...base.lod[0]!, tier: "near", minimumPixels: 24, deadband: 0.1 },
        { ...base.lod[0]!, tier: "far", minimumPixels: 0, deadband: 0 },
      ],
    };
    const prepared: Map<IAutoMovieModel | IAutoMovieRenderModelObject, IFormationTierRepresentation> = new Map();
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

  test("draws a tier without a model by the nearest one, which another prototype draws too", (): void => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    const material: THREE.Material = new THREE.MeshStandardMaterial();
    const shared: IFormationTierRepresentation = { geometry, materials: [material], cycle: null, shadows: null };
    let disposals: number = 0;
    geometry.addEventListener("dispose", (): void => void ++disposals);
    material.addEventListener("dispose", (): void => void ++disposals);
    const prepared: Map<IAutoMovieModel | IAutoMovieRenderModelObject, IFormationTierRepresentation> = new Map([[model, shared]]);
    const prototype: IAutoMovieCompiledInstancePrototype = {
      ...base,
      lod: [
        { ...base.lod[0]!, tier: "near", minimumPixels: 24, deadband: 0.1 },
        { ...base.lod[0]!, tier: "far", minimumPixels: 0, deadband: 0, runtimeModel: "missing" },
      ],
    };
    const built: ReturnType<typeof prepareInstanceSetPrototypeRepresentation> =
      prepareInstanceSetPrototypeRepresentation({ instanceSet, models }, prototype, 1, prepared);
    assert.ok(!built.success);
    assert.deepEqual([...(built.value ?? [])], [["near", shared], ["far", shared]]);
    assert.deepEqual(built.errors.map((error): string => error.path), ["$input.instanceSet.prototypes[1].lod[1].runtimeModel"]);
    assert.equal(disposals, 0);
    assert.deepEqual([...prepared.entries()], [[model, shared]]);
  });
});

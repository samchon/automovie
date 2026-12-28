import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledPopulation,
  IAutoMovieModel,
  IAutoMovieModelOutput,
  IAutoMovieResolvedRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsRigAdmission,
} from "@automovie/kinematics";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { buildSceneModel } from "../scene-assembly/buildSceneModel";
import { createModel } from "../test/engine/createModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { vertexColourMesh } from "../test/render/vertexColourMesh";
import { vertexColourModel } from "../test/render/vertexColourModel";
import type { IRigidPrototype } from "./IRigidPrototype";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import { disposeFormationRepresentations } from "./disposeFormationRepresentations";
import { preparePopulationRepresentation } from "./preparePopulationRepresentation";

describe("preparePopulationRepresentation", (): void => {
  const population: IAutoMovieCompiledPopulation =
    AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      projectionRadii: new Map([["box", 0.5]]),
      population: {
        id: "crates",
        model: "box",
        count: 1,
        layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 2, z: 2 } },
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
        seed: 7,
        variation: { scale: { min: 1, max: 1 }, palette: ["#ff0000"], traits: [] },
      },
    });
  const base: IAutoMovieCompiledInstancePrototype = population.prototypes[0]!;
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
      return preparePopulationRepresentation(
        { population, models: new Map([[runtimeModel, source]]) }, prototype, 0, prepared, adjacent,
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
      for (const edit of ["indices", "color", "opacity", "mirror", "getter", "label", "outputs", "lights"] as const) {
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
        if (edit === "outputs" || edit === "lights")
          Object.defineProperty(next, edit, { get: () => { ++reads; return []; } });
        if (edit === "getter") {
          const positions: number[] | Float32Array = mesh.positions;
          Object.defineProperty(mesh, "positions", { get: () => positions });
        }
        const changed: ReturnType<typeof prepare> = prepare(next);
        assert.ok(changed.success);
        assert.notEqual(changed.value.get("full")!.geometry, control.value.get("full")!.geometry, edit);
        if (edit === "label" || edit === "outputs" || edit === "lights") assert.ok(reads > 0, edit);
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

  test("keeps each part's colour under a tint palette and whitens it under an exact one", (): void => {
    const colourOf = (tint: boolean): number => {
      const painted: IAutoMovieCompiledPopulation = {
        ...population,
        variation: { ...population.variation, ...(tint ? { tint } : {}) },
      };
      const built: ReturnType<typeof preparePopulationRepresentation> =
        preparePopulationRepresentation({ population: painted, models }, base, 0, new Map());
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
    const built: ReturnType<typeof preparePopulationRepresentation> =
      preparePopulationRepresentation({ population, models }, prototype, 0, prepared);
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
    const built: ReturnType<typeof preparePopulationRepresentation> =
      preparePopulationRepresentation({ population, models }, prototype, 1, prepared);
    assert.ok(!built.success);
    assert.deepEqual([...(built.value ?? [])], [["near", shared], ["far", shared]]);
    assert.deepEqual(built.errors.map((error): string => error.path), ["$input.population.prototypes[1].lod[1].runtimeModel"]);
    assert.equal(disposals, 0);
    assert.deepEqual([...prepared.entries()], [[model, shared]]);
  });

  test("shared population edit keeps a different joint palette and shadows for each animated source", (): void => {
    const { model: tube, motion, staged } = foldStagedTube();
    const prototype: IAutoMovieCompiledInstancePrototype = {
      ...base,
      lod: [
        { ...base.lod[0]!, tier: "near", minimumPixels: 24 },
        { ...base.lod[0]!, tier: "far", runtimeModel: "other" },
      ],
    };
    const first = { ...motion, shown: staged, name: "fold", samples: 2 };
    const second = { ...first, read: () => motion.read(0, "right") };
    const built = preparePopulationRepresentation({
      population,
      models: new Map([[runtimeModel, tube], ["other", tube]]),
      cycles: new Map([[runtimeModel, [first]], ["other", [second]]]),
    }, prototype, 0, new Map());
    assert.ok(built.value);
    try {
      assert.ok(built.success);
      const near = built.value.get("near")!;
      const far = built.value.get("far")!;
      assert.ok(near.cycle && far.cycle && near.shadows && far.shadows);
      assert.notEqual(near.shadows.depth, far.shadows.depth);
      assert.notEqual(near.shadows.distance, far.shadows.distance);
      const a = near.cycle.active.matrices;
      const b = far.cycle.active.matrices;
      // Both start at rest. Only the near tier bends on its second sample.
      for (let row = 0; row < b.length; row += 8) {
        assert.deepEqual(a.slice(row, row + 4), b.slice(row, row + 4));
        assert.deepEqual(b.slice(row, row + 4), b.slice(row + 4, row + 8));
      }
      assert.notDeepEqual(a, b);
    } finally {
      disposeFormationRepresentations(built.value.values());
    }
  });

  test("shared population edit preserves a partial bake finding at each source occurrence", (): void => {
    const { model: tube, motion, staged } = foldStagedTube();
    const built = preparePopulationRepresentation({
      population,
      models: new Map([[runtimeModel, tube]]),
      cycles: new Map([[runtimeModel, [{ ...motion, shown: staged, name: "fold", samples: 0 }]]]),
    }, {
      ...base,
      lod: [{ ...base.lod[0]!, tier: "near", minimumPixels: 24 }, base.lod[0]!],
    }, 0, new Map());
    assert.ok(built.value);
    try {
      assert.ok(!built.success);
      assert.deepEqual(built.errors.map(({ path }) => path), [
        "$input.motions[0].samples", "$input.motions[0].samples",
      ]);
    } finally {
      disposeFormationRepresentations(built.value.values());
    }
  });

  test("bakes cycles from a loaded model object with the same rows and matrices as a built model and leaves it at rest", (): void => {
    const tube: IAutoMovieModel = { ...createSkinnedTubeModel(), id: runtimeModel };
    const loaded: IAutoMovieRenderModelObject = buildSceneModel(tube);
    loaded.object.updateMatrixWorld(true);
    const restPos: number[] = loaded.object.position.toArray();
    const restQuat: number[] = loaded.object.quaternion.toArray();
    const restBones: Map<string, [number[], number[]]> = new Map(
      [...loaded.bones.entries()].map(([id, bone]): [string, [number[], number[]]] => [
        id,
        [bone.position.toArray(), bone.quaternion.toArray()],
      ]),
    );
    const { staged, motion } = foldStagedTube();
    const cycles = new Map([
      [runtimeModel, [{ ...motion, name: "fold", shown: staged, samples: 4 }]],
    ]);
    const fromBuilt = preparePopulationRepresentation(
      { population, models: new Map([[runtimeModel, tube]]), cycles },
      base,
      0,
      new Map(),
    );
    const fromLoaded = preparePopulationRepresentation(
      {
        population,
        models: new Map([[runtimeModel, tube]]),
        prototypeObjects: new Map([[runtimeModel, loaded]]),
        cycles,
      },
      base,
      0,
      new Map(),
    );
    assert.ok(fromBuilt.success);
    assert.ok(fromLoaded.success);
    const builtTier: IFormationTierRepresentation = fromBuilt.value.get("full")!;
    const loadedTier: IFormationTierRepresentation = fromLoaded.value.get("full")!;
    try {
      assert.ok(builtTier.cycle !== null && loadedTier.cycle !== null);
      assert.deepEqual(loadedTier.cycle.names, builtTier.cycle.names);
      assert.equal(
        loadedTier.cycle.fallback.matrices.length,
        builtTier.cycle.fallback.matrices.length,
      );
      for (let i: number = 0; i < builtTier.cycle.fallback.matrices.length; ++i)
        assert.ok(
          Math.abs(
            loadedTier.cycle.fallback.matrices[i]! -
              builtTier.cycle.fallback.matrices[i]!,
          ) <= 1e-5,
        );
      assert.deepEqual(loaded.object.position.toArray(), restPos);
      assert.deepEqual(loaded.object.quaternion.toArray(), restQuat);
      for (const [id, [pos, quat]] of restBones) {
        const bone: THREE.Object3D = loaded.bones.get(id)!;
        assert.deepEqual(bone.position.toArray(), pos);
        assert.deepEqual(bone.quaternion.toArray(), quat);
      }
    } finally {
      for (const tier of [builtTier, loadedTier]) {
        tier.geometry.dispose();
        for (const material of tier.materials) material.dispose();
        for (const { texture } of tier.cycle?.takes.values() ?? []) texture.dispose();
        tier.shadows?.dispose();
      }
    }
  });

  test("baking a loaded model with loose parts and driven materials leaks no children and mutates no borrowed state", (): void => {
    const tube: IAutoMovieModel = { ...createSkinnedTubeModel(), id: runtimeModel };
    const loaded: IAutoMovieRenderModelObject = buildSceneModel(tube);
    loaded.object.updateMatrixWorld(true);
    const drivenMat: THREE.MeshPhysicalMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x336699,
      opacity: 0.85,
      transparent: true,
    });
    const priorColorHex: number = drivenMat.color.getHex();
    const priorOpacity: number = drivenMat.opacity;
    const partId: string = tube.parts[0]!.id;
    const partObj: THREE.Object3D = loaded.parts.get(partId)!;
    const admitted: ReturnType<typeof AutoMovieKinematicsRigAdmission.admit> =
      AutoMovieKinematicsRigAdmission.admit({
        rig: {
          type: "rig",
          id: "tube-with-loose-and-channel",
          links: [
            { id: "hips", mass: null, solids: [] },
            { id: "spine", mass: null, solids: [] },
          ],
          joints: [
            {
              id: "spine",
              parent: "hips",
              child: "spine",
              frame: {
                position: { x: 0, y: 1, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              motion: {
                type: "axes",
                axes: [
                  {
                    id: "flexion",
                    motion: "turn",
                    direction: { x: 1, y: 0, z: 0 },
                    range: null,
                    rest: 0,
                  },
                ],
              },
            },
          ],
          channels: [{ id: "fade", unit: "share", range: null, rest: 0 }],
          materials: [{ id: "cord-mat" }],
          loose: [
            {
              type: "cord",
              id: partId,
              parts: [partId],
              rest: Float64Array.of(0, 0, 0, 0, 1, 0),
              fixed: [],
              material: "cord-mat",
              closed: false,
              radius: 0.05,
              density: 0.1,
              stretch: null,
              bend: 0,
              twist: 0,
            },
          ],
        },
      });
    assert.ok(admitted.success);
    const looseRig: IAutoMovieResolvedRig = admitted.value;
    const interval = { start: 0, end: 1 };
    const whole: Float64Array = Float64Array.of(0, 1);
    const stagedMotion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "test",
      digest: "",
      interval,
      relations: [],
      events: [],
      instants: [],
      curves: [
        { kind: "scalar", width: 1, times: whole, coefficients: Float64Array.of(0, 0, 0, 0) },
        { kind: "scalar", width: 1, times: whole, coefficients: Float64Array.of(0.8, 0, 0, 0) },
        { kind: "place", width: 3, times: whole, coefficients: new Float64Array(12) },
        {
          kind: "attitude",
          width: 4,
          times: whole,
          coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
        },
      ],
      orders: [{ interval, bodies: Int32Array.of(0) }],
      bodies: [
        {
          id: "tube",
          rig: looseRig,
          exists: [interval],
          loose: [],
          coordinates: Int32Array.of(0, 1),
          still: new Float64Array(2),
          placements: [{ type: "free", interval, place: 2, attitude: 3 }],
        },
      ],
    };
    const player: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> =
      AutoMovieKinematicsMotionPlaying.prepare({ motion: stagedMotion });
    assert.ok(player.success);
    const output: IAutoMovieModelOutput = {
      channel: "fade",
      factor: -0.5,
      to: { type: "material", material: "paint", property: "opacity" },
    };
    const borrowed: IAutoMovieRenderModelObject = {
      ...loaded,
      rig: { ...loaded.rig!, rig: looseRig.rig },
      outputs: [output],
      materials: new Map([
        [
          "paint",
          {
            stated: { ...tube.materials[0]!, opacity: 0.85 },
            drawn: [drivenMat],
          },
        ],
      ]),
    };
    const priorChildCount: number = borrowed.object.children.length;
    const cordPoints: Float32Array = Float32Array.of(0, 0, 0, 0, 1, 0);
    const cycles = new Map([
      [
        runtimeModel,
        [
          {
            name: "fold",
            shown: { rig: looseRig },
            motion: stagedMotion,
            body: 0,
            interval,
            samples: 4,
            read: (second: number, side: "left" | "right"): IAutoMovieStagedSampleBody => {
              const sample: IAutoMovieStagedSampleBody = player.value.read({ second, side }).bodies[0]!;
              return sample.type === "present"
                ? { ...sample, loose: [cordPoints], cells: [null] }
                : sample;
            },
          },
        ],
      ],
    ]);
    const built = preparePopulationRepresentation(
      {
        population,
        models: new Map([[runtimeModel, tube]]),
        prototypeObjects: new Map([[runtimeModel, borrowed]]),
        cycles,
      },
      base,
      0,
      new Map(),
    );
    assert.ok(built.success);
    try {
      assert.equal(borrowed.object.children.length, priorChildCount);
      assert.equal(
        borrowed.object.children.some((child): boolean => child.name.endsWith("#loose")),
        false,
      );
      assert.equal(partObj.visible, true);
      assert.equal(partObj.userData.automovieLooseHidden, undefined);
      assert.equal(drivenMat.color.getHex(), priorColorHex);
      assert.equal(drivenMat.opacity, priorOpacity);
    } finally {
      const tier: IFormationTierRepresentation = built.value.get("full")!;
      tier.geometry.dispose();
      for (const material of tier.materials) material.dispose();
      for (const { texture } of tier.cycle?.takes.values() ?? []) texture.dispose();
      tier.shadows?.dispose();
      drivenMat.dispose();
    }
  });

  test("clones a shared material of a loaded model once across its parts", (): void => {
    const shared: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0x336699 });
    const other: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: 0x993333 });
    const makeLoaded = (mats: readonly THREE.Material[]): IAutoMovieRenderModelObject => {
      const root: THREE.Group = new THREE.Group();
      const parts: Map<string, THREE.Object3D> = new Map();
      for (const [index, mat] of mats.entries()) {
        const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
        mesh.position.x = index * 2;
        root.add(mesh);
        parts.set(`part-${index}`, mesh);
      }
      return { object: root, bones: new Map(), parts };
    };
    const oneMatLoaded: IAutoMovieRenderModelObject = makeLoaded([shared, shared, shared]);
    const twoMatLoaded: IAutoMovieRenderModelObject = makeLoaded([shared, other, shared]);
    const builtOne = preparePopulationRepresentation(
      { population, models, prototypeObjects: new Map([[runtimeModel, oneMatLoaded]]) },
      base,
      0,
      new Map(),
    );
    const builtTwo = preparePopulationRepresentation(
      { population, models, prototypeObjects: new Map([[runtimeModel, twoMatLoaded]]) },
      base,
      0,
      new Map(),
    );
    assert.ok(builtOne.success && builtTwo.success);
    try {
      const matsOne: readonly THREE.Material[] = builtOne.value.get("full")!.materials;
      assert.equal(new Set(matsOne).size, 1);
      assert.notEqual(matsOne[0], shared);
      // Positive control: two distinct source materials produce two distinct clones.
      const matsTwo: readonly THREE.Material[] = builtTwo.value.get("full")!.materials;
      assert.equal(new Set(matsTwo).size, 2);
      assert.strictEqual(matsTwo[0], matsTwo[2]);
      assert.notStrictEqual(matsTwo[0], matsTwo[1]);
    } finally {
      disposeFormationRepresentations(builtOne.value.values());
      disposeFormationRepresentations(builtTwo.value.values());
      for (const loaded of [oneMatLoaded, twoMatLoaded])
        for (const part of loaded.parts.values()) (part as THREE.Mesh).geometry.dispose();
      shared.dispose();
      other.dispose();
    }
  });
});

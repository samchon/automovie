import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieExplicitInstanceTransform,
  IAutoMovieVector3,
  IAutoMovieInstanceSlot,
  IAutoMovieModel,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderInstanceSetViewerObject } from "../../scene/formation/IAutoMovieRenderInstanceSetViewerObject";
import { AutoMovieRenderInstanceSet } from "../../index";
import type { IFramePicks } from "../draw-session/IFramePicks";
import { readFramePicks } from "../draw-session/readFramePicks";
import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import { createModel } from "../test/engine/createModel";
import { createSkinnedTubeModel } from "../test/render/createSkinnedTubeModel";
import { foldStagedTube } from "../test/render/foldStagedTube";
import { readBoundFormationCycle } from "./readBoundFormationCycle";
import { INSTANCE_PICK_SOURCES } from "./INSTANCE_PICK_SOURCES";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildInstancedInstanceSet } from "./buildInstancedInstanceSet";
import { flattenInstancedModel } from "./flattenInstancedModel";

describe("buildInstancedInstanceSet", (): void => {
  /** Three red boxes two metres apart in one row, 10 m in front of the origin. */
  const compiled: IAutoMovieCompiledInstanceSet =
    AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
      projectionRadii: new Map([["box", 0.5]]),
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

  test("follows an explicit member across slot permutation and refuses ambiguous paths", (): void => {
    const transforms: IAutoMovieExplicitInstanceTransform[] = ["door/front", "elsewhere"].map(
      (id: string, index: number): IAutoMovieExplicitInstanceTransform => ({
        id,
        translation: { x: 2 * index, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      }),
    );
    const path: string = "instance-set:crates/member/door/front/part/part-1";
    const scene: THREE.Scene = new THREE.Scene();
    const view: THREE.PerspectiveCamera = camera(0);
    const sets: IAutoMovieRenderInstanceSetViewerObject[] = [];
    function add(order: IAutoMovieExplicitInstanceTransform[]): void {
      const instanceSet: IAutoMovieCompiledInstanceSet =
        AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
          projectionRadii: new Map([["box", 0.5]]),
          instanceSet: {
            id: "crates", model: "box", count: 2,
            anchor: { x: 0, y: 0, z: -10 }, facingDeg: 0, seed: 7,
            variation: compiled.variation,
            layout: { kind: "explicit", transforms: order },
          },
          world: { routes: [] },
        });
      const set: IAutoMovieRenderInstanceSetViewerObject =
        AutoMovieRenderInstanceSet.buildInstancedInstanceSet({ instanceSet, models });
      sets.push(set);
      scene.add(set.object);
      set.update(view, 720);
    }
    function pick(scope?: string): IFramePicks {
      return readFramePicks(scene, view, [{ u: 0.5, v: 0.5 }, { u: 0.5, v: 0.5 }], scope);
    }
    try {
      add(transforms);
      assert.equal(pick().instanceInspection, undefined);
      const initial: IFramePicks = pick("crates");
      assert.deepEqual(initial.picks.map(({ hits }) => hits.map((hit) => hit.path)), [[path], [path]]);
      assert.deepEqual(initial.instanceInspection?.model?.parts.map((part) => part.path), [path]);
      assert.equal(initial.instanceInspection?.model?.parts[0]?.inputs.instanceColor, "[1,0,0]");
      // An ordinary path can spell the same address. Neither traversal order
      // can assign the observed input to a unique source.
      const ordinary: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial> =
        new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
      ordinary.name = path;
      ordinary.position.z = -5;
      scene.add(ordinary);
      try {
        assert.equal(pick("crates").instanceInspection, undefined);
        scene.remove(sets[0]!.object);
        scene.add(sets[0]!.object);
        assert.equal(pick("crates").instanceInspection, undefined);
      } finally {
        scene.remove(ordinary);
        ordinary.geometry.dispose();
        ordinary.material.dispose();
      }
      scene.remove(sets[0]!.object);
      add([...transforms].reverse());
      assert.deepEqual(pick("crates"), initial);
      scene.add(sets[0]!.object);
      const ambiguous: IFramePicks = pick("crates");
      assert.equal(ambiguous.picks[0]!.hits.length, 2);
      assert.equal(ambiguous.instanceInspection, undefined);
    } finally {
      for (const set of sets) set.dispose();
    }
  });

  test("draws every slot as one batch per chunk, prototype and tier at the slot's own placement, colour and traits", (): void => {
    const built: ReturnType<typeof buildInstancedInstanceSet> = buildInstancedInstanceSet({ instanceSet: compiled, models });
    if (!built.success) throw new Error(built.errors[0]!.reason);
    const set: IAutoMovieRenderInstanceSetViewerObject = built.value;
    try {
      assert.equal(set.object.name, "instance-set:crates");
      const meshes: THREE.InstancedMesh[] = set.object.children.filter(
        (child: THREE.Object3D): child is THREE.InstancedMesh => child instanceof THREE.InstancedMesh,
      );
      assert.deepEqual(
        meshes.map((mesh: THREE.InstancedMesh): [string, number, boolean] => [mesh.name, mesh.count, mesh.visible]),
        [["crates:0:default:full", 3, false]],
      );
      const [mesh] = meshes;
      const slotOf: (slot: number) => IAutoMovieInstanceSlot =
        AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(compiled);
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
      assert.deepEqual(set.stats, { visible: { full: 0 }, culled: 0, hidden: 0 });
    } finally {
      set.dispose();
    }
  });

  test("lets the members of a set repeat a motion, each from a phase of its own", (): void => {
    const { staged, motion } = foldStagedTube();
    const set: IAutoMovieRenderInstanceSetViewerObject = AutoMovieRenderInstanceSet.buildInstancedInstanceSet({
      instanceSet: compiled,
      models: new Map([[runtimeModel, { ...createSkinnedTubeModel(), id: runtimeModel }]]),
      cycles: new Map([[runtimeModel, [{ ...motion, name: "sway", shown: staged }]]]),
    });
    try {
      const mesh = set.object.children[0] as THREE.InstancedMesh;
      const cycle: IAutoMovieRenderFormationCycle = readBoundFormationCycle(mesh)!;
      assert.equal(cycle.active.gait, "sway");
      const phases = mesh.geometry.getAttribute("automoviePhase");
      assert.equal(new Set([0, 1, 2].map((member): number => phases.getX(member))).size, 3);
      // The tube folds once in two seconds, so half a second is a quarter of the period.
      set.update(camera(0), 720, 0.5);
      assert.equal(cycle.uniforms.automovieCycleAdvance.value, 0.25);
      assert.equal(mesh.customDepthMaterial !== undefined, true);
      // A baked rest pose is no place of a surface.
      assert.equal(INSTANCE_PICK_SOURCES.has(mesh), false);
    } finally {
      set.dispose();
    }
  });

  test("shows the selected tier of a chunk in view and hides and counts a chunk behind the camera", (): void => {
    const set: IAutoMovieRenderInstanceSetViewerObject = AutoMovieRenderInstanceSet.buildInstancedInstanceSet({ instanceSet: compiled, models });
    try {
      const mesh: THREE.Object3D = set.object.children[0]!;
      set.update(camera(0), 720);
      assert.deepEqual([set.stats.visible, set.stats.culled, mesh.visible], [{ full: 3 }, 0, true]);
      set.update(camera(Math.PI), 720);
      assert.deepEqual([set.stats.visible, set.stats.culled, mesh.visible], [{ full: 0 }, 3, false]);
    } finally {
      set.dispose();
    }
  });

  test("camera edits reuse bounds, geometry and placements while following a moved parent", (): void => {
    let reads: number = 0;
    const source: IAutoMovieModel = models.get(runtimeModel)!;
    const model: IAutoMovieModel = {
      ...source,
      get parts(): IAutoMovieModel["parts"] {
        ++reads;
        return source.parts;
      },
    };
    const instanceSet: IAutoMovieCompiledInstanceSet = {
      ...compiled,
      get anchor(): IAutoMovieVector3 {
        ++reads;
        return compiled.anchor;
      },
      get projectionRadius(): number {
        ++reads;
        return compiled.projectionRadius;
      },
    };
    const set: IAutoMovieRenderInstanceSetViewerObject = AutoMovieRenderInstanceSet.buildInstancedInstanceSet({
      instanceSet, models: new Map([[runtimeModel, model]]),
    });
    try {
      const parent: THREE.Group = new THREE.Group();
      parent.add(set.object);
      const mesh: THREE.Object3D = set.object.children[0]!;
      assert.ok(mesh instanceof THREE.InstancedMesh);
      const geometry: THREE.BufferGeometry = mesh.geometry;
      const version: number = mesh.instanceMatrix.version;
      const prepared: number = reads;
      assert.ok(prepared > 0);
      for (const [z, yaw, visible] of [[0, 0, true], [0, Math.PI, false], [20, Math.PI, true], [0, 0, true]] as const) {
        parent.position.z = z;
        set.update(camera(yaw), 720);
        assert.equal(mesh.visible, visible);
        assert.equal(set.stats.culled, visible ? 0 : 3);
        assert.equal(mesh.geometry, geometry);
        assert.equal(mesh.instanceMatrix.version, version);
      }
      assert.equal(reads, prepared);
    } finally {
      set.dispose();
    }
  });

  test("batches mirrored slots apart at their own placement and names a flat one", (): void => {
    const scales: IAutoMovieVector3[] = [
      { x: -1, y: 1, z: 1 },
      { x: -4, y: -2, z: 1 },
      { x: 1, y: 0, z: 1 },
      { x: -1, y: -1, z: -1 },
      { x: 1, y: 1, z: 1 },
    ];
    const instanceSet: IAutoMovieCompiledInstanceSet =
      AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
        projectionRadii: new Map([["box", 0.5]]),
        instanceSet: {
          id: "crates", model: "box", count: scales.length,
          anchor: compiled.anchor, facingDeg: 0, seed: 7,
          variation: compiled.variation,
          layout: {
            kind: "explicit",
            transforms: scales.map(
              (scale: IAutoMovieVector3, index: number): IAutoMovieExplicitInstanceTransform => ({
                id: "box-" + index,
                translation: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale,
              }),
            ),
          },
        },
        world: { routes: [] },
      });
    const slot: (index: number) => IAutoMovieInstanceSlot =
      AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(instanceSet);
    assert.equal(slot(0).scale3.x, -1);
    const result: ReturnType<typeof AutoMovieRenderInstanceSet.prepareInstancedInstanceSet> =
      AutoMovieRenderInstanceSet.prepareInstancedInstanceSet({ instanceSet, models });
    try {
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ path }) => path), [
        "$input.instanceSet.layout.transforms[2].scale",
      ]);
      assert.ok(result.value);
      const [mesh, mirrored] = result.value.object.children;
      assert.ok(mesh instanceof THREE.InstancedMesh);
      assert.ok(mirrored instanceof THREE.InstancedMesh);
      assert.deepEqual(mesh.userData.automovieSlots, [1, 4]);
      assert.deepEqual(mirrored.userData.automovieSlots, [0, 3]);
      assert.equal(mirrored.geometry.index, mesh.geometry.index);
      assert.equal(mesh.count, 2);
      const matrix: THREE.Matrix4 = new THREE.Matrix4();
      mesh.getMatrixAt(0, matrix);
      assert.equal(matrix.determinant(), 8);
      assert.equal(matrix.elements[0], -4);
      assert.equal(matrix.elements[5], -2);
      result.value.update(camera(0), 720);
      assert.equal(result.value.stats.visible["full"], 4);
      assert.equal(result.value.stats.hidden, 1);
      // Adding zero drops the sign of a zero.
      const unsigned = (value: number): number => value + 0;
      // The object turns the front face; its members stand where they were put.
      assert.equal(mirrored.matrixWorld.determinant(), -1);
      for (const [index, scale] of [scales[0]!, scales[3]!].entries()) {
        mirrored.getMatrixAt(index, matrix);
        assert.ok(matrix.determinant() > 0);
        assert.deepEqual(
          matrix.premultiply(mirrored.matrixWorld).elements.map(unsigned),
          new THREE.Matrix4().makeScale(scale.x, scale.y, scale.z)
            .setPosition(1, 0, -10).elements.map(unsigned),
        );
      }
      // Slot 0 is hit from outside, on the side a front face shows.
      const hits: THREE.Intersection[] = new THREE.Raycaster(
        new THREE.Vector3(1.1, 0.1, 0), new THREE.Vector3(0, 0, -1),
      ).intersectObject(mirrored);
      const alone: THREE.Intersection[] = new THREE.Raycaster(
        new THREE.Vector3(1.1, 0.1, 0), new THREE.Vector3(0, 0, -1),
      ).intersectObject(mesh);
      assert.ok(hits.length > 0);
      assert.ok(Math.abs(hits[0]!.distance - alone[0]!.distance) < 1e-6);
    } finally {
      result.value?.dispose();
    }
    const partial: IAutoMovieRenderInstanceSetViewerObject = AutoMovieRenderInstanceSet.buildInstancedInstanceSet({ instanceSet, models });
    assert.deepEqual(readDrawFaults(partial.object).map(({ code, message }) => [code, /slot 2 is flat/u.test(message)]),
      [["population-fault", true]]);
    partial.dispose();
  });

  test("draws a mirroring scale from uniform and axis ranges", (): void => {
    for (const axis of [true, false]) {
      const scale: IAutoMovieVector3 = { x: 1, y: 1, z: -1 };
      const instanceSet: IAutoMovieCompiledInstanceSet =
        AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
          projectionRadii: new Map([["box", 0.5]]),
          instanceSet: {
            id: "crates", model: "box", count: 1,
            anchor: compiled.anchor, facingDeg: 0, seed: 7,
            layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 1, z: 1 } },
            variation: {
              ...compiled.variation,
              ...(axis
                ? { scale3: { min: scale, max: scale } }
                : { scale: { min: -1, max: -1 } }),
            },
          },
          world: { routes: [] },
        });
      const result: ReturnType<typeof buildInstancedInstanceSet> =
        buildInstancedInstanceSet({ instanceSet, models });
      try {
        assert.ok(result.success);
        assert.equal(result.value.object.children.length, 1);
        assert.equal(result.value.object.children[0]!.scale.x, -1);
      } finally {
        result.value?.dispose();
      }
    }
  });

  test("refuses a set whose prototype names a model the caller did not supply", (): void => {
    const built: ReturnType<typeof buildInstancedInstanceSet> = buildInstancedInstanceSet({ instanceSet: compiled, models: new Map() });
    assert.equal(built.success, false);
    assert.equal(built.value, null);
    assert.throws(
      (): unknown => AutoMovieRenderInstanceSet.buildInstancedInstanceSet({ instanceSet: compiled, models: new Map() }),
      { message: `Instance set "crates" prototype "default" LOD "full" references missing runtime model "${runtimeModel}".` },
    );
  });

  test("draws the other prototypes of a set and names once a prototype without a level of detail", (): void => {
    const twin: IAutoMovieCompiledInstanceSet = AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
      projectionRadii: new Map([["box", 0.5]]),
      instanceSet: {
        id: "crates",
        model: "box",
        count: 8,
        layout: { kind: "grid", rows: 1, columns: 8, spacing: { x: 2, z: 2 } },
        anchor: { x: 1, y: 0, z: -10 },
        facingDeg: 0,
        seed: 7,
        variation: compiled.variation,
        prototypes: [{ id: "twin", model: "box", weight: 1 }],
      },
      world: { routes: [] },
    });
    const bare: IAutoMovieCompiledInstanceSet = {
      ...twin,
      prototypes: [twin.prototypes[0]!, { ...twin.prototypes[1]!, lod: [] }],
    };
    const slotOf: (slot: number) => IAutoMovieInstanceSlot = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(bare);
    const kept: number[] = Array.from({ length: 8 }, (_: unknown, slot: number): number => slot)
      .filter((slot: number): boolean => slotOf(slot).prototype === "default");
    assert.ok(kept.length > 0 && kept.length < 8);
    const built: ReturnType<typeof buildInstancedInstanceSet> = buildInstancedInstanceSet({ instanceSet: bare, models });
    assert.ok(!built.success && built.value !== null);
    try {
      assert.deepEqual(built.errors.map(({ path }) => path), ["$input.instanceSet.prototypes[1].lod"]);
      assert.deepEqual(readDrawFaults(built.value.object).map(({ code, about }) => [code, about]),
        [["population-fault", "$input.instanceSet.prototypes[1].lod"]]);
      built.value.update(camera(0), 720);
      assert.deepEqual(built.value.object.children.map(({ userData }) => userData.automovieSlots), [kept]);
      assert.deepEqual(built.value.stats, { visible: { full: kept.length }, culled: 0, hidden: 8 - kept.length });
    } finally {
      built.value.dispose();
    }
  });

  test("uploads one vertex set per source across chunks and prototypes, matching direct flattening", (): void => {
    const twin: IAutoMovieCompiledInstanceSet = AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
      projectionRadii: new Map([["box", 0.5]]),
      instanceSet: {
        id: "crates",
        model: "box",
        count: 8,
        layout: { kind: "grid", rows: 1, columns: 8, spacing: { x: 2, z: 2 } },
        anchor: { x: 1, y: 0, z: -10 },
        facingDeg: 0,
        seed: 7,
        variation: { scale: { min: 1, max: 1 }, palette: ["#ff0000", "#00ff00"], traits: [{ name: "sway", min: 0, max: 1 }] },
        prototypes: [{ id: "twin", model: "box", weight: 1 }],
      },
      world: { routes: [] },
    });
    const [whole] = twin.chunks;
    const split: IAutoMovieCompiledInstanceSet = {
      ...twin,
      chunks: [
        { ...whole!, index: 0, start: 0, count: 4 },
        { ...whole!, index: 1, start: 4, count: 4 },
      ],
    };
    const model: IAutoMovieModel = models.get(runtimeModel)!;
    const built: ReturnType<typeof buildInstancedInstanceSet> = buildInstancedInstanceSet({ instanceSet: split, models });
    if (!built.success) throw new Error(built.errors[0]!.reason);
    const set: IAutoMovieRenderInstanceSetViewerObject = built.value;
    const reference: ReturnType<typeof flattenInstancedModel> = flattenInstancedModel(model);
    if (!reference.success) throw new Error(reference.errors[0]!.reason);
    const disposals: Map<object, number> = new Map();
    try {
      const meshes: THREE.InstancedMesh[] = set.object.children as THREE.InstancedMesh[];
      const names: string[] = meshes.map((mesh: THREE.InstancedMesh): string => mesh.name).sort();
      assert.deepEqual(names, ["crates:0:default:full", "crates:0:twin:full", "crates:1:default:full", "crates:1:twin:full"]);
      const expected: THREE.BufferGeometry = reference.value.geometry;
      const vertexNames: string[] = Object.keys(expected.attributes).sort();
      // The renderer uploads each attribute object once: the direct path
      // uploaded one copy per batch, the shared path one per source.
      const vertexBytes: (geometry: THREE.BufferGeometry) => number = (geometry: THREE.BufferGeometry): number =>
        vertexNames.reduce((sum: number, name: string): number =>
          sum + (geometry.getAttribute(name) as THREE.BufferAttribute).array.byteLength,
        geometry.index?.array.byteLength ?? 0);
      const uploaded: Set<unknown> = new Set();
      for (const mesh of meshes) {
        const geometry: THREE.BufferGeometry = mesh.geometry;
        assert.deepEqual(Object.keys(geometry.attributes).sort(), [...vertexNames, "automovieTrait0"].sort());
        for (const name of vertexNames) {
          const attribute: THREE.BufferAttribute = geometry.getAttribute(name) as THREE.BufferAttribute;
          const direct: THREE.BufferAttribute = expected.getAttribute(name) as THREE.BufferAttribute;
          assert.deepEqual([attribute.itemSize, attribute.normalized, [...attribute.array]], [direct.itemSize, direct.normalized, [...direct.array]]);
          uploaded.add(attribute);
        }
        if (geometry.index !== null) uploaded.add(geometry.index);
        assert.deepEqual(geometry.index?.array ?? null, expected.index?.array ?? null);
        assert.deepEqual(geometry.groups, expected.groups);
        assert.deepEqual(geometry.drawRange, expected.drawRange);
        expected.computeBoundingBox();
        assert.deepEqual(geometry.boundingBox, expected.boundingBox);
        assert.notEqual(geometry.boundingBox, expected.boundingBox);
        const traits: THREE.InstancedBufferAttribute = geometry.getAttribute("automovieTrait0") as THREE.InstancedBufferAttribute;
        assert.equal(traits.count, mesh.count);
        geometry.addEventListener("dispose", (): void => {
          disposals.set(geometry, (disposals.get(geometry) ?? 0) + 1);
        });
      }
      assert.equal(uploaded.size, vertexNames.length + (expected.index === null ? 0 : 1));
      assert.equal(vertexBytes(meshes[0]!.geometry) * meshes.length, meshes.reduce(
        (sum: number, mesh: THREE.InstancedMesh): number => sum + vertexBytes(mesh.geometry), 0));
      // Instance data stays per batch: matrices, colours and traits are never shared.
      const [first, second] = meshes;
      assert.notEqual(first!.geometry, second!.geometry);
      assert.notEqual(first!.instanceMatrix, second!.instanceMatrix);
      assert.notEqual(first!.instanceColor, second!.instanceColor);
      assert.notEqual(first!.geometry.getAttribute("automovieTrait0"), second!.geometry.getAttribute("automovieTrait0"));
      const before: number[] = second!.getColorAt(0, new THREE.Color()).toArray();
      first!.setColorAt(0, new THREE.Color(0, 0, 1));
      assert.deepEqual(second!.getColorAt(0, new THREE.Color()).toArray(), before);
      assert.equal(first!.material, second!.material);
      // Picking resolves each batch's own instance and slot.
      set.object.updateMatrixWorld(true);
      const slotOf: (slot: number) => IAutoMovieInstanceSlot = AutoMovieGeometryPopulationRuntime.prepareInstanceSlot(split);
      for (const mesh of meshes)
        for (const [instance, slot] of (mesh.userData.automovieSlots as number[]).entries()) {
          const target: IAutoMovieInstanceSlot = slotOf(slot);
          const raycaster: THREE.Raycaster = new THREE.Raycaster(
            new THREE.Vector3(target.position.x, target.position.y + 5, target.position.z),
            new THREE.Vector3(0, -1, 0),
          );
          const hits: THREE.Intersection[] = raycaster.intersectObjects(meshes, false);
          assert.equal(hits[0]?.object, mesh);
          assert.equal(hits[0]?.instanceId, instance);
        }
    } finally {
      set.dispose();
      reference.value.geometry.dispose();
      for (const material of reference.value.materials) material.dispose();
    }
    assert.deepEqual([...disposals.values()], [1, 1, 1, 1]);
  });

  test("keeps a changed mesh under the same part ID out of another source's buffers", (): void => {
    const twin: IAutoMovieCompiledInstanceSet = AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
      projectionRadii: new Map([["box", 0.5], ["wide-box", 0.5]]),
      instanceSet: {
        id: "crates",
        model: "box",
        count: 8,
        layout: { kind: "grid", rows: 1, columns: 8, spacing: { x: 2, z: 2 } },
        anchor: { x: 1, y: 0, z: -10 },
        facingDeg: 0,
        seed: 7,
        variation: { scale: { min: 1, max: 1 }, palette: ["#ff0000"], traits: [] },
        prototypes: [{ id: "wide", model: "wide-box", weight: 1 }],
      },
      world: { routes: [] },
    });
    const wide: IAutoMovieModel = { ...createModel(null), id: twin.prototypes[1]!.lod[0]!.runtimeModel };
    wide.parts = [{ ...wide.parts[0]!, geometry: { type: "primitive", shape: { type: "box", width: 0.8, height: 0.6, depth: 0.2 } } }];
    const set: IAutoMovieRenderInstanceSetViewerObject = AutoMovieRenderInstanceSet.buildInstancedInstanceSet({
      instanceSet: twin,
      models: new Map([
        [twin.prototypes[0]!.lod[0]!.runtimeModel, { ...createModel(null), id: twin.prototypes[0]!.lod[0]!.runtimeModel }],
        [wide.id, wide],
      ]),
    });
    try {
      const meshes: THREE.InstancedMesh[] = set.object.children as THREE.InstancedMesh[];
      assert.deepEqual(meshes.map((mesh: THREE.InstancedMesh): string => mesh.name), ["crates:0:default:full", "crates:0:wide:full"]);
      const [box, broad] = meshes.map((mesh: THREE.InstancedMesh): THREE.BufferAttribute => mesh.geometry.getAttribute("position") as THREE.BufferAttribute);
      assert.notEqual(box, broad);
      assert.notDeepEqual([...box!.array], [...broad!.array]);
      assert.notEqual(meshes[0]!.material, meshes[1]!.material);
    } finally {
      set.dispose();
    }
  });

  test("prepares each slot once for every tier and gives each tier its own instance data", (): void => {
    const [base] = compiled.prototypes;
    const tiered: IAutoMovieCompiledInstanceSet = {
      ...compiled,
      prototypes: [{
        ...base!,
        lod: [
          { ...base!.lod[0]!, tier: "near", minimumPixels: 24, deadband: 0.1 },
          { ...base!.lod[0]!, tier: "far", minimumPixels: 0, deadband: 0 },
        ],
      }],
    };
    // Each slot's placement reads the anchor, so an added tier that adds no
    // anchor reads re-placed no slot.
    function anchorReads(instanceSet: IAutoMovieCompiledInstanceSet): number {
      let reads: number = 0;
      const anchor: IAutoMovieVector3 = {
        get x(): number {
          ++reads;
          return instanceSet.anchor.x;
        },
        y: instanceSet.anchor.y,
        z: instanceSet.anchor.z,
      };
      const built: ReturnType<typeof buildInstancedInstanceSet> =
        buildInstancedInstanceSet({ instanceSet: { ...instanceSet, anchor }, models });
      const before: number = reads;
      built.value?.dispose();
      return before;
    }
    assert.equal(anchorReads(tiered), anchorReads(compiled));
    const built: ReturnType<typeof buildInstancedInstanceSet> = buildInstancedInstanceSet({ instanceSet: tiered, models });
    if (!built.success) throw new Error(built.errors[0]!.reason);
    const set: IAutoMovieRenderInstanceSetViewerObject = built.value;
    const meshes: THREE.InstancedMesh[] = set.object.children as THREE.InstancedMesh[];
    const disposals: Map<object, number> = new Map();
    try {
      assert.deepEqual(meshes.map((mesh: THREE.InstancedMesh): string => mesh.name), ["crates:0:default:near", "crates:0:default:far"]);
      const [near, far] = meshes as [THREE.InstancedMesh, THREE.InstancedMesh];
      // Both tiers name one source, so they draw one vertex set.
      assert.equal(near.geometry.getAttribute("position"), far.geometry.getAttribute("position"));
      const nearTraits: THREE.BufferAttribute = near.geometry.getAttribute("automovieTrait0") as THREE.BufferAttribute;
      const farTraits: THREE.BufferAttribute = far.geometry.getAttribute("automovieTrait0") as THREE.BufferAttribute;
      const pairs: [ArrayLike<number>, ArrayLike<number>][] = [
        [near.instanceMatrix.array, far.instanceMatrix.array],
        [near.instanceColor!.array, far.instanceColor!.array],
        [nearTraits.array, farTraits.array],
        [near.userData.automovieSlots as number[], far.userData.automovieSlots as number[]],
      ];
      for (const [mine, theirs] of pairs) {
        assert.notEqual(mine, theirs);
        assert.deepEqual(Array.from(mine), Array.from(theirs));
      }
      const farColor: number[] = far.getColorAt(1, new THREE.Color()).toArray();
      const farTrait: number = farTraits.getX(1);
      const farMatrix: THREE.Matrix4 = new THREE.Matrix4();
      far.getMatrixAt(1, farMatrix);
      near.setColorAt(1, new THREE.Color(0, 0, 1));
      // Traits lie in [0, 1], so one more is a different value.
      nearTraits.setX(1, farTrait + 1);
      near.setMatrixAt(1, new THREE.Matrix4().makeTranslation(0, 3, 0));
      assert.deepEqual(far.getColorAt(1, new THREE.Color()).toArray(), farColor);
      assert.equal(farTraits.getX(1), farTrait);
      const farAfter: THREE.Matrix4 = new THREE.Matrix4();
      far.getMatrixAt(1, farAfter);
      assert.deepEqual(farAfter.elements, farMatrix.elements);
      for (const mesh of meshes)
        mesh.geometry.addEventListener("dispose", (): void => {
          disposals.set(mesh.geometry, (disposals.get(mesh.geometry) ?? 0) + 1);
        });
    } finally {
      set.dispose();
    }
    assert.deepEqual([...disposals.values()], [1, 1]);
  });

  test("empties the group on release, tolerates a second release and refuses a later update", (): void => {
    const set: IAutoMovieRenderInstanceSetViewerObject = AutoMovieRenderInstanceSet.buildInstancedInstanceSet({ instanceSet: compiled, models });
    const parent: THREE.Group = new THREE.Group();
    parent.add(set.object);
    const [mesh] = set.object.children as THREE.InstancedMesh[];
    assert.ok(INSTANCE_PICK_SOURCES.has(mesh!));
    set.dispose();
    // A batch a host still holds no longer certifies an instance identity.
    assert.equal(INSTANCE_PICK_SOURCES.has(mesh!), false);
    assert.equal(set.object.parent, null);
    assert.equal(set.object.children.length, 0);
    set.dispose();
    assert.throws((): void => set.update(camera(0), 720), /Instance set "crates" is disposed\./u);
  });
});

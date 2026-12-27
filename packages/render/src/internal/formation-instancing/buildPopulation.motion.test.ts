import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryMath, AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotState,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import * as THREE from "three";
import { Group, PerspectiveCamera } from "three";

import { AutoMovieRenderPopulation, AutoMovieRenderInspection } from "../../index";

import { createFormationShadowInputs } from "../test/render/createFormationShadowInputs";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { createFilmProductionCollisionCache } from "../production-admission/createFilmProductionCollisionCache";
import { inspectFilmProduction } from "../production-admission/inspectFilmProduction";
import { bindCollisionInstances } from "../collision-inspection/bindCollisionInstances";
import { readBoundCollisionInstances } from "../collision-inspection/readBoundCollisionInstances";
import type { IAutoMovieRenderBuildPopulationProps } from "../../scene/formation/IAutoMovieRenderBuildPopulationProps";
import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";

import { buildPopulation } from "./buildPopulation";

describe("cues of a population", (): void => {
  test("picks each original rigid part, preserving the slot across tier changes and withdrawal", (): void => {
    const { runtime, near, far, draw }: IPopulationFixture = prepareFixture();
    const scene: THREE.Scene = new THREE.Scene();
    const parent: THREE.Group = new THREE.Group();
    parent.name = "named parent";
    scene.add(parent);
    parent.add(runtime.object);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    function paths(seconds: number, distance: number): string[] {
      draw(seconds, distance);
      camera.position.set(3, 0, distance);
      camera.updateMatrixWorld();
      const pick: ReturnType<typeof AutoMovieRenderInspection.pick> =
        AutoMovieRenderInspection.pick({ scene, camera, point: { u: 0.5, v: 0.5 } });
      assert.deepEqual(pick.skipped, []);
      return pick.hits.map(({ path }) => path);
    }
    try {
      const expected: string[] = ["part-1", "second-box", "third-box"].map(
        (part: string): string => "population:sparse-matrices/slot/1/part/" + part,
      );
      assert.deepEqual(paths(2.5, 10), expected);
      // The mask reads the member behind each instance, without the hero in slot 3.
      assert.deepEqual([near.userData.automovieSlots, far.userData.automovieSlots], [[0, 1, 2], [0, 1, 2]]);
      assert.ok(Array.isArray(near.material));
      near.material[2]!.visible = false;
      assert.deepEqual(paths(2.5, 10), expected.slice(0, 2));
      near.material[2]!.visible = true;
      const middle: THREE.GeometryGroup = near.geometry.groups[1]!;
      near.geometry.setDrawRange(middle.start, middle.count);
      assert.deepEqual(paths(2.5, 10), [expected[1]]);
      near.geometry.setDrawRange(0, Infinity);
      assert.deepEqual(paths(2.5, 30), expected);
      const bound: ReturnType<typeof readBoundCollisionInstances> = readBoundCollisionInstances(far);
      assert.ok(bound);
      bindCollisionInstances(far, { ...bound, slots: [0, 2, 1] });
      assert.deepEqual(paths(2.5, 30), expected.map(
        (path: string): string => path.replace("/slot/1/", "/slot/2/"),
      ));
      assert.deepEqual(paths(2.5, 10), expected);
      assert.deepEqual(paths(8, 10), []);
      assert.deepEqual(paths(2.5, 10), expected);
    } finally {
      runtime.dispose();
    }
  });

  test("names a cue whose motion no model repeats and picks the members at rest", (): void => {
    const built: ReturnType<typeof buildPopulation> = buildPopulation(createFormationShadowInputs(1, true));
    assert.ok(!built.success);
    assert.deepEqual(built.errors.map(({ path }) => path), ["$input.motions[0].motion", "$input.motions[1].motion"]);
    const runtime: IAutoMovieRenderPopulationObject = built.value;
    const scene: THREE.Scene = new THREE.Scene();
    scene.add(runtime.object);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.z = 10;
    try {
      runtime.update(camera, 720, 0);
      const pick: ReturnType<typeof AutoMovieRenderInspection.pick> =
        AutoMovieRenderInspection.pick({ scene, camera, point: { u: 0.5, v: 0.5 } });
      assert.equal(pick.hits.length, 3);
      assert.deepEqual(pick.skipped, []);
    } finally {
      runtime.dispose();
    }
  });

  test("retains held placements and upload versions through camera changes and rewind", (): void => {
    const { runtime, near, far, hero, draw } = prepareFixture();
    try {
      draw(2.5);
      assert.equal(near.visible, true);
      assert.equal(far.visible, false);
      assert.equal(hero.visible, true);
      assert.deepEqual([runtime.stats.visible, runtime.stats.visibleHeroes], [{ near: 3, far: 0 }, 1]);
      assert.deepEqual(readSlot(near, 1), [3, 0, 0, 1]);
      assert.deepEqual(readSlot(far, 1), [3, 0, 0, 1]);

      const nearMatrices: ArrayLike<number> = near.instanceMatrix.array.slice();
      const farMatrices: ArrayLike<number> = far.instanceMatrix.array.slice();
      const heldVersions: readonly [number, number] = versions(near, far);
      draw(2.5, 30);
      assert.equal(near.visible, false);
      assert.equal(far.visible, true);
      assert.deepEqual([runtime.stats.visible, runtime.stats.visibleHeroes], [{ near: 0, far: 3 }, 1]);
      draw(3);
      draw(2.75);
      assert.deepEqual([runtime.stats.visible, runtime.stats.visibleHeroes], [{ near: 3, far: 0 }, 1]);
      assert.deepEqual(near.instanceMatrix.array, nearMatrices);
      assert.deepEqual(far.instanceMatrix.array, farMatrices);
      assert.deepEqual(versions(near, far), heldVersions);

      draw(2.75, 10, 20);
      assert.equal(near.visible, false);
      assert.equal(far.visible, false);
      assert.equal(hero.visible, false);
      assert.equal(runtime.stats.culled, 3);
      assert.deepEqual(versions(near, far), heldVersions);
      draw(2.5);
      assert.deepEqual([runtime.stats.visible, runtime.stats.visibleHeroes], [{ near: 3, far: 0 }, 1]);
      assert.deepEqual(versions(near, far), heldVersions);
    } finally {
      runtime.dispose();
    }
  });

  test("writes a held exception once per tier through a 240-frame hold and not at all on its replay", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      // From 2 s the cue holds its 4 m offset and the base line is unchanged
      // until the column cue at 4 s, so every frame of the hold encodes the
      // same matrix: the first frame writes and flags it once per tier, the
      // rest flag nothing. Each written slot raises its tier's upload version,
      // so unconditional writes would cost 240 versions per tier per pass.
      const frames: number[] = Array.from(
        { length: 240 },
        (_, index: number): number => 2 + index / 120,
      );
      const before: readonly [number, number] = versions(near, far);
      for (const seconds of frames) draw(seconds);
      const held: readonly [number, number] = versions(near, far);
      assert.deepEqual([held[0] - before[0], held[1] - before[1]], [1, 1]);
      assert.deepEqual(readSlot(near, 1), [3, 0, 0, 1]);
      for (const seconds of frames) draw(seconds);
      for (const seconds of [...frames].reverse()) draw(seconds);
      assert.deepEqual(versions(near, far), held);
      assert.deepEqual(readSlot(far, 1), [3, 0, 0, 1]);
    } finally {
      runtime.dispose();
    }
  });

  test("bounds pending matrix ranges while a moving exception is culled", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      draw(0.5);
      upload(near);
      for (let step: number = 1; step <= 480; ++step) {
        draw(step % 2 ? 1.25 : 1.75, 10, 20);
        assert.equal(near.visible || far.visible, false);
        assert.equal(near.instanceMatrix.updateRanges.length, 1);
      }
      const latest = readSlot(near, 1);
      draw(1.75, 30);
      assert.equal(far.visible, true);
      assert.deepEqual(readSlot(far, 1), latest);
      assert.deepEqual(upload(far), [{ start: 16, count: 16 }]);
      draw(1.25);
      assert.notDeepEqual(readSlot(near, 1), latest);
      assert.deepEqual(upload(near), [{ start: 16, count: 16 }]);
      draw(4.5);
      draw(1.75);
      draw(1.25);
      assert.deepEqual(near.instanceMatrix.updateRanges, [{ start: 0, count: 48 }]);
    } finally {
      runtime.dispose();
    }
  });

  test("uploads only a moved exception's slot, and the whole buffer after an arrangement rewrite", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      draw(0.5);
      upload(near);
      // The step-aside cue moves slot 1 (instance index 1) between 1 s and 2 s:
      // one 16-element matrix for both tiers, at elements 16..31.
      draw(1.5);
      assert.equal(near.instanceMatrix, far.instanceMatrix);
      assert.deepEqual(upload(near), [{ start: 16, count: 16 }]);
      // No change uploads nothing.
      draw(1.5);
      assert.equal(near.instanceMatrix.updateRanges.length, 0);
      // The column cue rewrites every member; the exception merges into it.
      draw(4.5);
      assert.deepEqual(upload(near), [{ start: 0, count: 48 }]);
      // A sparse write left pending by one update must not narrow a rewrite
      // that a second update makes before the renderer uploads.
      draw(1.25);
      draw(4.25);
      assert.deepEqual(upload(near), [{ start: 0, count: 48 }]);
      // And a rewrite left pending keeps a later sparse write inside it.
      draw(1.25);
      draw(1.75);
      assert.deepEqual(upload(near), [{ start: 0, count: 48 }]);
      draw(1.5);
      assert.deepEqual(upload(near), [{ start: 16, count: 16 }]);
    } finally {
      runtime.dispose();
    }
  });

  test("updates both tiers for changing offsets, reform and sparse presence while retaining slot identity", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      draw(0.5);
      assert.deepEqual(readSlot(near, 1), [-1, 0, 0, 1]);
      const initial: readonly [number, number] = versions(near, far);
      draw(1.5);
      assert.deepEqual(readSlot(near, 1), [1, 0, 0, 1]);
      assert.deepEqual(readSlot(far, 1), [1, 0, 0, 1]);
      assert.deepEqual(versions(near, far), [initial[0] + 1, initial[1] + 1]);

      draw(2.5);
      const beforeReform: readonly [number, number] = versions(near, far);
      draw(4.5);
      // The line's middle left slot starts at x = -1, z = 0 and the
      // ten-metre column puts it at x = 0, z = 10. Its 4 m offset holds.
      assert.deepEqual(readSlot(near, 1), [3.5, 0, 5, 1]);
      assert.deepEqual(readSlot(far, 1), [3.5, 0, 5, 1]);
      assert.deepEqual(readSlot(near, 2), [0.5, 0, 10, 1]);
      assert.ok(near.instanceMatrix.version > beforeReform[0]);
      assert.ok(far.instanceMatrix.version > beforeReform[1]);
      const firstReform: readonly [number, number] = versions(near, far);
      draw(6.5);
      // The same target and progress now start from a twenty-metre column.
      assert.deepEqual(readSlot(near, 1), [4, 0, 15, 1]);
      assert.deepEqual(readSlot(far, 1), [4, 0, 15, 1]);
      assert.ok(near.instanceMatrix.version > firstReform[0]);
      assert.ok(far.instanceMatrix.version > firstReform[1]);
      draw(4.5);
      assert.deepEqual(readSlot(near, 1), [3.5, 0, 5, 1]);
      assert.deepEqual(readSlot(far, 1), [3.5, 0, 5, 1]);

      draw(7.5);
      const beforeRemoval: readonly [number, number] = versions(near, far);
      draw(8.25);
      assert.deepEqual(readSlot(near, 1), [4, 0, 10, 0]);
      assert.deepEqual(readSlot(far, 1), [4, 0, 10, 0]);
      assert.deepEqual(versions(near, far), [
        beforeRemoval[0] + 1,
        beforeRemoval[1] + 1,
      ]);
      assert.equal(runtime.stats.removed, 1);
      draw(8.5);
      assert.deepEqual(versions(near, far), [
        beforeRemoval[0] + 1,
        beforeRemoval[1] + 1,
      ]);
      draw(7.5);
      assert.deepEqual(readSlot(near, 1), [4, 0, 10, 1]);
      assert.deepEqual(readSlot(far, 1), [4, 0, 10, 1]);
      assert.deepEqual(versions(near, far), [
        beforeRemoval[0] + 2,
        beforeRemoval[1] + 2,
      ]);
      assert.equal(runtime.stats.removed, 0);
      // The rewrite composes each slot once and copies it across tiers; the
      // exceptions then reach every tier alike, so the tiers stay identical.
      assert.deepEqual(near.instanceMatrix.array, far.instanceMatrix.array);
      assert.deepEqual(
        readBoundCollisionInstances(near)?.slots,
        [0, 1, 2],
      );
      assert.deepEqual(
        readBoundCollisionInstances(far)?.slots,
        [0, 1, 2],
      );
    } finally {
      runtime.dispose();
    }
  });

  test("scales 100 and 300 slots across advance, progressing reform, held reform and sparse exceptions with identical tiers", (): void => {
    for (const total of [100, 300]) {
      const input: IAutoMovieRenderBuildPopulationProps = createFormationShadowInputs(
        total,
        false,
      );
      const originalTier: IAutoMovieCompiledFormationLod = input.population.lod[0]!;
      input.population =
        AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
          population: {
            id: `crowd-${total}`,
            model: "box",
            count: total,
            layout: {
              kind: "grid", rows: 1, columns: total, spacing: { x: 1, z: 1 },
            },
            anchor: { x: 0, y: 0, z: 0 },
            facingDeg: 0,
            seed: 13,
            heroes: [{ slot: total - 1, actor: "hero-lead" }],
          },
          projectionRadii: new Map([["box", 0.25]]),
        });
      input.population.prototypes[0]!.lod = [
        { ...originalTier, tier: "near", minimumPixels: 24, deadband: 0.1 },
        { ...originalTier, tier: "far", minimumPixels: 0, deadband: 0 },
      ];
      input.heroObjects = new Map([["hero-lead", new THREE.Group()]]);
      const still: IAutoMovieFormationMotion["from"] = {
        translation: { x: 0, y: 0, z: 0 },
        facingOffsetDeg: 0,
        spacingScale: { lateral: 1, depth: 1 },
      };
      input.motions = [
        {
          id: "advance",
          formation: input.population.id,
          start: 0,
          end: 2,
          from: still,
          to: { ...still, translation: { x: 0, y: 0, z: 10 } },
          easing: "linear",
        },
        {
          id: "reform",
          formation: input.population.id,
          layout: {
            kind: "grid", rows: total / 10, columns: 10, spacing: { x: 1.5, z: 1.5 }, order: "columns",
          },
          start: 2,
          end: 4,
          from: { ...still, translation: { x: 0, y: 0, z: 10 } },
          to: { ...still, translation: { x: 0, y: 0, z: 10 } },
          easing: "linear",
        },
      ];
      input.slotMotions = [
        {
          id: "sparse-step",
          formation: input.population.id,
          slots: [5],
          start: 0.5,
          end: 1.5,
          from: { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 },
          to: { present: true, offset: { x: 3, y: 0, z: 0 }, facingOffsetDeg: 0 },
          easing: "linear",
        },
      ];
      const prepared: ReturnType<typeof buildPopulation> =
        buildPopulation(input);
      assert.ok(prepared.success);
      const runtime: IAutoMovieRenderPopulationObject = prepared.value;
      const meshes: THREE.InstancedMesh[] = runtime.object.children.filter(
        (child: THREE.Object3D): child is THREE.InstancedMesh =>
          child instanceof THREE.InstancedMesh,
      );
      const nearMeshes: THREE.InstancedMesh[] = meshes.filter((m) =>
        m.name.endsWith(":near"),
      );
      const farMeshes: THREE.InstancedMesh[] = meshes.filter((m) =>
        m.name.endsWith(":far"),
      );
      assert.equal(nearMeshes.length, farMeshes.length);
      assert.ok(nearMeshes.length > 0);
      // Both tiers name one model: one flattened, baked representation
      // uploads once, and both levels of a batch share its matrices.
      assert.equal(new Set(meshes.map((mesh) => mesh.geometry.getAttribute("position"))).size, 1);
      assert.equal(new Set(meshes.map((mesh) => mesh.material)).size, 1);
      assert.equal(new Set(meshes.map((mesh) => mesh.userData.automovieFormationClip)).size, 1);
      assert.equal(new Set(meshes.map((mesh) => mesh.geometry)).size, meshes.length);
      assert.equal(new Set(meshes.map((mesh) => mesh.instanceMatrix)).size, nearMeshes.length);
      const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
        50,
        16 / 9,
        0.1,
        500,
      );
      camera.position.set(0, 20, 60);
      camera.lookAt(0, 0, 10);
      try {
        // 1. Pure advance (t = 0.0 -> 0.4): 0 arrangement rewrites, 0 buffer uploads.
        runtime.update(camera, 720, 0);
        for (const m of meshes) upload(m);
        const beforeAdvance: number[] = meshes.map((m) => m.instanceMatrix.version);
        for (const t of [0.1, 0.2, 0.3, 0.4]) runtime.update(camera, 720, t);
        assert.deepEqual(
          meshes.map((m) => m.instanceMatrix.version),
          beforeAdvance,
        );

        // 2. Progressing re-form (t = 2.5, 3.0, 3.5): both tiers stay bit-exact identical.
        for (const t of [2.5, 3.0, 3.5]) {
          runtime.update(camera, 720, t);
          for (let c: number = 0; c < nearMeshes.length; ++c)
            assert.deepEqual(
              nearMeshes[c]!.instanceMatrix.array,
              farMeshes[c]!.instanceMatrix.array,
            );
        }

        // 3. Held re-form (t = 4.0 -> 5.0): 0 further buffer version bumps across repeated frames.
        runtime.update(camera, 720, 4.0);
        const heldVersions: number[] = meshes.map((m) => m.instanceMatrix.version);
        for (const t of [4.25, 4.5, 4.75, 5.0, 4.25]) runtime.update(camera, 720, t);
        assert.deepEqual(
          meshes.map((m) => m.instanceMatrix.version),
          heldVersions,
        );
      } finally {
        runtime.dispose();
      }
    }
  });
});

interface IPopulationFixture {
  runtime: IAutoMovieRenderPopulationObject;
  near: THREE.InstancedMesh;
  far: THREE.InstancedMesh;
  hero: THREE.Group;
  draw: (seconds: number, distance?: number, lookAtZ?: number) => void;
}

function prepareFixture(): IPopulationFixture {
  const input: IAutoMovieRenderBuildPopulationProps = createFormationShadowInputs(
    4,
    false,
  );
  const originalTier: IAutoMovieCompiledFormationLod = input.population.lod[0]!;
  input.population =
    AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
      population: {
        id: "sparse-matrices",
        model: "box",
        count: 4,
        layout: {
          kind: "grid", rows: 1, columns: 4, spacing: { x: 2, z: 1 },
        },
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
        seed: 7,
        heroes: [{ slot: 3, actor: "placed-hero" }],
      },
      projectionRadii: new Map([["box", 0.25]]),
    });
  input.population.prototypes[0]!.lod = [
    { ...originalTier, tier: "near", minimumPixels: 24, deadband: 0.1 },
    { ...originalTier, tier: "far", minimumPixels: 0, deadband: 0 },
  ];
  const hero: THREE.Group = new THREE.Group();
  input.heroObjects = new Map([["placed-hero", hero]]);
  const still: IAutoMovieFormationMotion["from"] = {
    translation: { x: 0, y: 0, z: 0 },
    facingOffsetDeg: 0,
    spacingScale: { lateral: 1, depth: 1 },
  };
  input.motions = [10, 20, 10].map(
    (depth, index): IAutoMovieFormationMotion => ({
      id: `column-${index}`,
      formation: input.population.id,
      layout: {
        kind: "grid", rows: 4, columns: 1, spacing: { x: 1, z: depth },
      },
      start: 4 + index,
      end: 5 + index,
      from: still,
      to: still,
      easing: "linear",
    }),
  );
  const shifted: IAutoMovieFormationSlotState = {
    present: true,
    offset: { x: 4, y: 0, z: 0 },
    facingOffsetDeg: 0,
  };
  input.slotMotions = [
    {
      id: "step-aside",
      formation: input.population.id,
      slots: [1],
      start: 1,
      end: 2,
      from: { ...shifted, offset: { x: 0, y: 0, z: 0 } },
      to: shifted,
      easing: "linear",
    },
    {
      id: "leave",
      formation: input.population.id,
      slots: [1],
      start: 7,
      end: 8,
      from: shifted,
      to: { ...shifted, present: false },
      easing: "linear",
    },
  ];
  const prepared: ReturnType<typeof buildPopulation> =
    buildPopulation(input);
  assert.ok(prepared.success);
  const runtime: IAutoMovieRenderPopulationObject = prepared.value;
  const [near, far] = runtime.object.children;
  assert.ok(near instanceof THREE.InstancedMesh && far instanceof THREE.InstancedMesh);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    40,
    1,
    0.1,
    100,
  );
  return {
    runtime,
    near,
    far,
    hero,
    draw(seconds: number, distance: number = 10, lookAtZ: number = 0): void {
      camera.position.set(0, 0, distance);
      camera.lookAt(0, 0, lookAtZ);
      runtime.update(camera, 720, seconds);
    },
  };
}

/**
 * The element ranges three r187 `WebGLAttributes.updateBuffer` sends for the
 * pending version: the whole array without ranges, otherwise the sorted ranges
 * with adjacent or overlapping ones merged; then cleared as the renderer does.
 */
function upload(
  mesh: THREE.InstancedMesh,
): { start: number; count: number }[] {
  const attribute: THREE.InstancedBufferAttribute = mesh.instanceMatrix;
  const merged: { start: number; count: number }[] = [];
  for (const range of [...attribute.updateRanges].sort(
    (a, b): number => a.start - b.start,
  )) {
    const last: { start: number; count: number } | undefined = merged.at(-1);
    if (last !== undefined && range.start <= last.start + last.count + 1)
      last.count = Math.max(last.count, range.start + range.count - last.start);
    else merged.push({ ...range });
  }
  attribute.clearUpdateRanges();
  return merged.length === 0
    ? [{ start: 0, count: attribute.array.length }]
    : merged;
}

function versions(
  near: THREE.InstancedMesh,
  far: THREE.InstancedMesh,
): readonly [number, number] {
  return [near.instanceMatrix.version, far.instanceMatrix.version];
}

function readSlot(
  mesh: THREE.InstancedMesh,
  slot: number,
): readonly [number, number, number, number] {
  const slots: readonly number[] | undefined =
    readBoundCollisionInstances(mesh)?.slots;
  assert.ok(slots);
  const index: number = slots.indexOf(slot);
  assert.ok(index >= 0);
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  mesh.getMatrixAt(index, matrix);
  return [
    matrix.elements[12]!,
    matrix.elements[13]!,
    matrix.elements[14]!,
    AutoMovieGeometryMath.hypot(matrix.elements[0]!, matrix.elements[1]!, matrix.elements[2]!),
  ];
}

describe("members as bodies of their own", (): void => {
  function prepareCrowd(
    lateral: number,
    change: (input: IAutoMovieRenderBuildPopulationProps) => void = (): void => {},
  ): { runtime: IAutoMovieRenderPopulationObject; mesh: THREE.InstancedMesh } {
    const input: IAutoMovieRenderBuildPopulationProps = createFormationShadowInputs(2, false);
    const { prototypes } = input.population;
    input.population = {
      ...AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        population: {
          id: "cars",
          model: "box",
          count: 2,
          layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: lateral, z: 1 } },
          anchor: { x: 0, y: 0, z: 0 },
          facingDeg: 0,
          lean: 1,
          seed: 7,
          grounded: true,
        },
        world: {
          surfaces: [
            {
              id: "hill",
              polygon: [{ x: -50, z: -50 }, { x: 50, z: -50 }, { x: 50, z: 50 }, { x: -50, z: 50 }],
              height: { kind: "plane", originHeight: 0, slopeX: AutoMovieGeometryMath.tan((20 * Math.PI) / 180), slopeZ: 0 },
              walkable: true,
            },
          ],
        },
        projectionRadii: new Map([["box", 1]]),
      }),
      prototypes,
    };
    change(input);
    const built: ReturnType<typeof buildPopulation> = buildPopulation(input);
    assert.ok(built.success);
    const mesh: THREE.Object3D | undefined = built.value.object.children[0];
    assert.ok(mesh instanceof THREE.InstancedMesh);
    return { runtime: built.value, mesh };
  }

  /** The world direction of a member's up axis. */
  function readUp(runtime: IAutoMovieRenderPopulationObject, mesh: THREE.InstancedMesh, index: number): THREE.Vector3 {
    runtime.object.updateMatrixWorld(true);
    const placed: THREE.Matrix4 = new THREE.Matrix4();
    mesh.getMatrixAt(index, placed);
    return new THREE.Vector3(0, 1, 0).transformDirection(placed.premultiply(mesh.matrixWorld));
  }

  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 20;

  test("leans with the slope, falls by its own cue and rolls with its unit", (): void => {
    const slope: number = (20 * Math.PI) / 180;
    const quarter: { x: number; y: number; z: number; w: number } = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
    const { runtime, mesh } = prepareCrowd(4, (input): void => {
      const still: IAutoMovieFormationMotion["from"] = {
        translation: { x: 0, y: 0, z: 0 },
        facingOffsetDeg: 0,
        spacingScale: { lateral: 1, depth: 1 },
      };
      const upright: IAutoMovieFormationSlotState = { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 };
      input.slotMotions = [{
        id: "fall", formation: "cars", slots: [1], start: 1, end: 2, easing: "linear",
        from: upright, to: { ...upright, tilt: quarter },
      }];
      input.motions = [{
        id: "roll", formation: "cars", start: 3, end: 4, easing: "linear",
        from: still, to: { ...still, tilt: { x: 0, y: 0, z: AutoMovieGeometryMath.sin(-slope / 2), w: AutoMovieGeometryMath.cos(slope / 2) } },
      }];
    });
    try {
      runtime.update(camera, 720, 0);
      assert.ok(readUp(runtime, mesh, 0).distanceTo(new THREE.Vector3(-AutoMovieGeometryMath.sin(slope), AutoMovieGeometryMath.cos(slope), 0)) < 1e-6);
      // Laid on its face, its head points along its front, +Z.
      runtime.update(camera, 720, 2.5);
      assert.ok(readUp(runtime, mesh, 1).distanceTo(new THREE.Vector3(0, 0, 1)) < 1e-6);
      // The unit's roll takes back the slope.
      runtime.update(camera, 720, 5);
      assert.ok(readUp(runtime, mesh, 0).distanceTo(new THREE.Vector3(0, 1, 0)) < 1e-6);
    } finally {
      runtime.dispose();
    }
  });

  test("names two members that stand in one place and none that stand apart", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    function find(lateral: number): (readonly string[])[] {
      const { runtime } = prepareCrowd(lateral);
      const scene: THREE.Scene = new THREE.Scene();
      scene.add(runtime.object);
      function place(seconds: number): void {
        runtime.update(camera, 720, seconds);
        scene.updateMatrixWorld(true);
      }
      place(0);
      try {
        const { findings }: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
          name: "crowd",
          production: { scene, camera, seek: place, dispose: (): void => {} },
          geometry,
          collisions: createFilmProductionCollisionCache(),
          fps: 8,
          now: (): number => 0,
          sample: {
            scene,
            camera,
            time: { filmTime: 0, outputFrame: 0 },
            width: 720,
            height: 720,
            mode: "viewer",
            collisions: "motion",
            place,
          },
        });
        return findings.filter(({ check }) => check === "collision").map(({ paths }) => paths);
      } finally {
        runtime.dispose();
      }
    }
    assert.deepEqual(find(0.01), [["population:cars/slot/0", "population:cars/slot/1"]]);
    assert.deepEqual(find(8), []);
  });
});

describe("population without a level of detail", (): void => {
  test("still places and shows its hero, draws no member and names the empty list once", (): void => {
    const input = createFormationShadowInputs(2, false);
    const compiled = AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        population: {
          id: "bare",
          model: "box",
          count: 2,
          layout: { kind: "grid", rows: 1, columns: 2, spacing: { x: 4, z: 1 } },
          anchor: { x: 0, y: 0, z: 0 },
          facingDeg: 0,
          seed: 7,
          heroes: [{ slot: 1, actor: "right" }],
        },
        projectionRadii: new Map([["box", 0.1]]),
      });
    input.population = { ...compiled, prototypes: [{ ...compiled.prototypes[0]!, lod: [] }] };
    const right: Group = new Group();
    right.position.set(2, 0, 0);
    input.heroObjects = new Map([["right", right]]);
    const built: ReturnType<typeof buildPopulation> = buildPopulation(input);
    assert.ok(!built.success);
    assert.deepEqual(built.errors.map(({ path }) => path), ["$input.population.prototypes[0].lod"]);
    const { object, stats } = built.value;
    const camera: PerspectiveCamera = new PerspectiveCamera(60, 1, 0.1, 20);
    camera.position.z = 10;
    try {
      for (const [target, hero] of [[0, true], [20, false], [0, true]] as const) {
        camera.lookAt(0, 0, target);
        built.value.update(camera, 720, 0);
        assert.deepEqual([right.visible, stats.visibleHeroes, stats.hidden], [hero, hero ? 1 : 0, 1]);
        assert.deepEqual(stats.visible, {});
      }
      assert.equal(object.children.length, 0);
      assert.deepEqual(readDrawFaults(object).map(({ code, about }) => [code, about]),
        [["population-fault", "$input.population.prototypes[0].lod"]]);
    } finally {
      built.value.dispose();
    }
  });
});

describe("hero frustum", (): void => {
  /**
   * Cull placed heroes against each frame's resolved camera and cropped lens.
   *
   * Scenarios:
   *
   * 1. Both promoted actors stand inside an uncropped forward camera.
   * 2. A right-half delivery view keeps only the right actor.
   * 3. A camera turning away hides both actors. Seeking back with the whole view
   *    restores both and discards the prior camera's culling planes.
   *
   */
  test("culls placed heroes against each frame's resolved camera and cropped lens", (): void => {
    const input = createFormationShadowInputs(2, false);
    input.population =
      AutoMovieGeometryPopulationRuntime.materializeCompiledPopulation({
        population: {
          id: "two-heroes",
          model: "box",
          count: 2,
          layout: {
            kind: "grid", rows: 1, columns: 2, spacing: { x: 4, z: 1 }
          },
          anchor: { x: 0, y: 0, z: 0 },
          facingDeg: 0,
          seed: 7,
          heroes: [
            { slot: 0, actor: "left" },
            { slot: 1, actor: "right" },
          ],
        },
        projectionRadii: new Map([["box", 0.1]]),
      });
    const left: Group = new Group();
    left.position.set(-2, 0, 0);
    const right: Group = new Group();
    right.position.set(2, 0, 0);
    input.heroObjects = new Map([
      ["left", left],
      ["right", right],
    ]);
    const runtime = AutoMovieRenderPopulation.buildPopulation(input);
    const camera: PerspectiveCamera = new PerspectiveCamera(60, 1, 0.1, 20);
    camera.position.z = 10;
    const visible = (): [boolean, boolean, number] => [
      left.visible,
      right.visible,
      runtime.stats.visibleHeroes,
    ];
    try {
      camera.lookAt(0, 0, 0);
      runtime.update(camera, 720, 0);
      assert.deepEqual(visible(), [
        true,
        true,
        2,
      ]);
      camera.setViewOffset(720, 720, 360, 0, 360, 720);
      runtime.update(camera, 720, 1);
      assert.deepEqual(visible(), [
        false,
        true,
        1,
      ]);
      camera.lookAt(0, 0, 20);
      runtime.update(camera, 720, 2);
      assert.deepEqual(visible(), [
        false,
        false,
        0,
      ]);
      camera.clearViewOffset();
      camera.lookAt(0, 0, 0);
      runtime.update(camera, 720, 0);
      assert.deepEqual(visible(), [
        true,
        true,
        2,
      ]);
    } finally {
      runtime.dispose();
    }
  });
});

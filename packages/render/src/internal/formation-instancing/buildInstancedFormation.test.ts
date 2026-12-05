import { AutoMovieEnginePopulationRuntime } from "@automovie/engine";
import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotState,
} from "@automovie/interface";
import * as THREE from "three";

import { createFormationShadowInputs } from "../../../../../test/src/features/internal/createFormationShadowInputs";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieRenderCollisionSource } from "../../index";
import type { IAutoMovieRenderFormationViewerObject } from "../../scene/IAutoMovieRenderFormationViewerObject";

import type { IBuildInstancedFormationProps } from "./IBuildInstancedFormationProps";
import { buildInstancedFormation } from "./buildInstancedFormation";

describe("buildInstancedFormation sparse matrices", (): void => {
  test("retains held placements and upload versions through camera changes and rewind", (): void => {
    const { runtime, near, far, hero, draw } = prepareFixture();
    try {
      draw(2.5);
      assert.equal(near.visible, true);
      assert.equal(far.visible, false);
      assert.equal(hero.visible, true);
      assert.deepEqual(runtime.stats.visible, { hero: 1, near: 3, far: 0 });
      assert.deepEqual(readSlot(near, 1), [3, 0, 0, 1]);
      assert.deepEqual(readSlot(far, 1), [3, 0, 0, 1]);

      const nearMatrices: ArrayLike<number> = near.instanceMatrix.array.slice();
      const farMatrices: ArrayLike<number> = far.instanceMatrix.array.slice();
      const heldVersions: readonly [number, number] = versions(near, far);
      draw(2.5, 30);
      assert.equal(near.visible, false);
      assert.equal(far.visible, true);
      assert.deepEqual(runtime.stats.visible, { hero: 1, near: 0, far: 3 });
      draw(3);
      draw(2.75);
      assert.deepEqual(runtime.stats.visible, { hero: 1, near: 3, far: 0 });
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
      assert.deepEqual(runtime.stats.visible, { hero: 1, near: 3, far: 0 });
      assert.deepEqual(versions(near, far), heldVersions);
    } finally {
      runtime.dispose();
    }
  });

  test("writes a held exception once per tier through a 240-frame hold and not at all on its replay", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      const writes: [number, number] = [0, 0];
      countWrites(near, writes, 0);
      countWrites(far, writes, 1);
      // From 2 s the cue holds its 4 m offset and the base line is unchanged
      // until the column cue at 4 s, so every frame of the hold encodes the
      // same matrix: the first frame writes it to each tier, the rest write
      // nothing. Unconditional writes would cost 240 per tier per pass.
      const frames: number[] = Array.from(
        { length: 240 },
        (_, index: number): number => 2 + index / 120,
      );
      for (const seconds of frames) draw(seconds);
      assert.deepEqual(writes, [1, 1]);
      const held: readonly [number, number] = versions(near, far);
      assert.deepEqual(readSlot(near, 1), [3, 0, 0, 1]);
      for (const seconds of frames) draw(seconds);
      for (const seconds of [...frames].reverse()) draw(seconds);
      assert.deepEqual(writes, [1, 1]);
      assert.deepEqual(versions(near, far), held);
      assert.deepEqual(readSlot(far, 1), [3, 0, 0, 1]);
    } finally {
      runtime.dispose();
    }
  });

  test("uploads only a moved exception's slot, and the whole buffer after an arrangement rewrite", (): void => {
    const { runtime, near, far, draw } = prepareFixture();
    try {
      draw(0.5);
      upload(near);
      upload(far);
      // The step-aside cue moves slot 1 (instance index 1) between 1 s and 2 s:
      // one 16-element matrix per tier, at elements 16..31.
      draw(1.5);
      assert.deepEqual(upload(near), [{ start: 16, count: 16 }]);
      assert.deepEqual(upload(far), [{ start: 16, count: 16 }]);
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
      assert.deepEqual(
        AutoMovieRenderCollisionSource.instances(near)?.slots,
        [0, 1, 2],
      );
      assert.deepEqual(
        AutoMovieRenderCollisionSource.instances(far)?.slots,
        [0, 1, 2],
      );
    } finally {
      runtime.dispose();
    }
  });
});

interface IFormationFixture {
  runtime: IAutoMovieRenderFormationViewerObject;
  near: THREE.InstancedMesh;
  far: THREE.InstancedMesh;
  hero: THREE.Group;
  draw: (seconds: number, distance?: number, lookAtZ?: number) => void;
}

function prepareFixture(): IFormationFixture {
  const input: IBuildInstancedFormationProps = createFormationShadowInputs(
    4,
    false,
  );
  const originalTier: IAutoMovieCompiledFormationLod = input.formation.lod[0]!;
  input.formation =
    AutoMovieEnginePopulationRuntime.materializeCompiledFormation({
      formation: {
        id: "sparse-matrices",
        model: "box",
        count: 4,
        layout: {
          kind: "line",
          files: 4,
          ranks: 1,
          spacing: { lateral: 2, depth: 1 },
        },
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
        seed: 7,
        capabilities: [],
        heroOverrides: [{ slot: 3, actor: "placed-hero" }],
      },
      projectionRadii: new Map([["box", 0.25]]),
    });
  input.formation.lod = [
    { ...originalTier, tier: "near", maxDistance: 10 },
    { ...originalTier, tier: "far", maxDistance: null },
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
      formation: input.formation.id,
      action: "hold",
      layout: {
        kind: "column",
        files: 1,
        ranks: 4,
        spacing: { lateral: 1, depth },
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
      formation: input.formation.id,
      slots: [1],
      start: 1,
      end: 2,
      from: { ...shifted, offset: { x: 0, y: 0, z: 0 } },
      to: shifted,
      easing: "linear",
    },
    {
      id: "leave",
      formation: input.formation.id,
      slots: [1],
      start: 7,
      end: 8,
      from: shifted,
      to: { ...shifted, present: false },
      easing: "linear",
    },
  ];
  const runtime: IAutoMovieRenderFormationViewerObject =
    buildInstancedFormation(input);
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

function countWrites(
  mesh: THREE.InstancedMesh,
  writes: [number, number],
  tier: 0 | 1,
): void {
  const write: THREE.InstancedMesh["setMatrixAt"] = mesh.setMatrixAt.bind(mesh);
  mesh.setMatrixAt = (index: number, matrix: THREE.Matrix4): void => {
    ++writes[tier];
    write(index, matrix);
  };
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
    AutoMovieRenderCollisionSource.instances(mesh)?.slots;
  assert.ok(slots);
  const index: number = slots.indexOf(slot);
  assert.ok(index >= 0);
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  mesh.getMatrixAt(index, matrix);
  return [
    matrix.elements[12]!,
    matrix.elements[13]!,
    matrix.elements[14]!,
    Math.hypot(matrix.elements[0]!, matrix.elements[1]!, matrix.elements[2]!),
  ];
}

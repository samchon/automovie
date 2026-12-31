import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerMotionPhysics,
  IAutoMovieEffectSample,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderEffect } from "../../scene/assembly/AutoMovieRenderEffect";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { mistEffect } from "../test/mistEffect";
import { buildInstancedEffect } from "./buildInstancedEffect";

type IPhysics = Pick<IAutoMovieCompilerMotion["physics"], "effect">;

const CAMERA: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();

/** One particle at every second before 1, and no answer from then on. */
function answering(withWarnings: boolean = false): IPhysics {
  const issue: IAutoMovieCompilerFinding = {
    domain: "compiler", kind: "range", producer: "motion.effect", severity: "error",
    path: "time", segments: ["time"], value: 1, sources: [], iterations: [],
    expected: "a time below one", reason: "The clock has ended.", fix: "Ask for an earlier second.",
  };
  const warnings: IAutoMovieCompilerFinding[] = withWarnings
    ? [{ ...issue, severity: "warning", reason: "Only the first particle is available." }] : [];
  const read: IAutoMovieCompilerMotionPhysics.IEffectReader["read"] = ({ time }) => {
    if (time >= 1) return { success: false, value: null, errors: [issue] };
    const sample: IAutoMovieEffectSample = {
      time, active: true, intensity: 1, omitted: 2,
      particles: [{
        index: 0, ageRatio: time, position: { x: 0, y: 0, z: 0 },
        velocity: { x: 0, y: -10, z: 0 }, size: 1, opacity: 1,
      }],
    };
    return { success: true, value: sample, warnings };
  };
  return { effect: () => ({
    success: true, warnings,
    value: { maxParticles: 3, capacity: 3, read, batch: (requests) => requests.map(read) },
  }) };
}

describe("buildInstancedEffect", (): void => {
  test("the preparation warning outlives the warning of one sample", (): void => {
    const drawn = buildInstancedEffect(answering(true), mistEffect());
    try {
      drawn.update(CAMERA, 0);
      assert.deepEqual(readDrawFaults(drawn.object).map(({ code, category }) => [code, category]),
        [["effect-preparation", "warning"], ["effect-sample", "warning"]]);
      drawn.update(CAMERA, 1);
      assert.deepEqual(readDrawFaults(drawn.object).map(({ code }) => code), ["effect-preparation", "effect-unsampled"]);
    } finally {
      drawn.dispose();
    }
  });

  test("the public drawer uses the admitted budget and the number that can be emitted", (): void => {
    for (const burst of [32, 64]) {
      for (const [requested, cap] of [[-1, 1], [0, 1], [1.6, 2], [3, 3], [128, 128]] as const) {
        const effect = mistEffect();
        effect.recipe.emission.burst = burst;
        effect.recipe.budget.maxParticles = requested;
        const drawn = AutoMovieRenderEffect.buildInstancedEffect(effect);
        try {
          drawn.update(CAMERA, 1);
          const count: number = Math.min(cap, burst);
          assert.deepEqual([drawn.object.count, drawn.stats.particles, drawn.stats.cap, drawn.stats.omitted],
            [count, count, cap, burst - count]);
          assert.equal(drawn.object.instanceMatrix.count, count);
          assert.equal(drawn.object.geometry.getAttribute("automovieOpacity").count, count);
          assert.deepEqual(readDrawFaults(drawn.object).map(({ code }) => code),
            requested === cap ? [] : ["effect-preparation"]);
          const first = drawn.object.instanceMatrix.array.slice();
          drawn.update(CAMERA, 2);
          assert.equal(drawn.object.visible, false);
          drawn.update(CAMERA, 1);
          assert.deepEqual(drawn.object.instanceMatrix.array, first);
        } finally {
          drawn.dispose();
        }
      }
    }
  });

  test("shows nothing of an effect that cannot be prepared, and says why", (): void => {
    const physics = { effect: () => ({ success: false, value: null, errors: [{ reason: "The zone is empty." }] }) } as unknown as IPhysics;
    const { object, stats, update, dispose } = buildInstancedEffect(physics, mistEffect());
    update(CAMERA, 0);
    assert.deepEqual([object.visible, object.count, stats.cap], [false, 0, 0]);
    const [fault, ...others] = readDrawFaults(object);
    assert.deepEqual([fault?.code, others.length], ["effect-undrawn", 0]);
    assert.match(fault!.message, /The zone is empty\./u);
    dispose();
  });

  test("hides an effect only for the seconds that cannot be sampled", (): void => {
    const { object, stats, update, dispose } = buildInstancedEffect(answering(), mistEffect());
    for (const [second, shown] of [[0, true], [1, false], [0.5, true]] as const) {
      update(CAMERA, second);
      assert.deepEqual([object.visible, stats.active, stats.particles], [shown, shown, shown ? 1 : 0]);
      assert.equal(object.count, shown ? 1 : 0);
      assert.equal(stats.omitted, shown ? 2 : undefined);
      assert.deepEqual(readDrawFaults(object).map(({ code }) => code), shown ? [] : ["effect-unsampled"]);
    }
    dispose();
  });

  test("draws the particles of an unreadable profile by the default one", (): void => {
    const [own, plain] = [mistEffect([]), mistEffect()].map((effect) => buildInstancedEffect(answering(), effect));
    assert.deepEqual(readDrawFaults(own!.object).map(({ code }) => code), ["particle-profile"]);
    assert.deepEqual(readDrawFaults(plain!.object), []);
    const [a, b] = [own!, plain!].map(({ object }) => (object.material as THREE.Material).customProgramCacheKey());
    assert.equal(a, b);
    own!.dispose();
    plain!.dispose();
  });

  test("draws a streak of a stated shape and material inside its bounds", (): void => {
    const effect: IAutoMovieCompiledEffect = mistEffect();
    Object.assign(effect.recipe.particle, {
      material: "steel", turn: { type: "flight", stretch: 0.2 },
      shape: { positions: [-0.5, -0.5, 0, 0.5, -0.5, 0, 0, 0.5, 0], normals: null, uvs: null, skin: null, indices: null },
    });
    const steel: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ metalness: 1 });
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    camera.position.set(0, 0, 10);
    camera.updateMatrixWorld();
    const { object, update, dispose } = buildInstancedEffect(answering(), effect, () => steel);
    update(camera, 0);
    assert.deepEqual([object.castShadow, (object.material as THREE.MeshStandardMaterial).metalness], [true, 1]);
    // One metre and the way of a fifth of a second at 10 m/s, downward.
    const matrix: THREE.Matrix4 = new THREE.Matrix4();
    object.getMatrixAt(0, matrix);
    const tip: THREE.Vector3 = new THREE.Vector3(0, 0.5, 0).applyMatrix4(matrix);
    assert.ok(tip.distanceTo(new THREE.Vector3(0, -1.5, 0)) < 1e-6);
    assert.ok(object.boundingSphere!.containsPoint(tip));
    dispose();
  });

  test("uploads only the live particle range after initial upload and skips upload when empty", (): void => {
    let liveCount: number = 1;
    const read: IAutoMovieCompilerMotionPhysics.IEffectReader["read"] = ({ time }) => ({
      success: true,
      value: {
        time,
        active: liveCount > 0,
        intensity: liveCount > 0 ? 1 : 0,
        omitted: 0,
        particles: Array.from({ length: liveCount }, (_, index) => ({
          index,
          ageRatio: 0.25,
          position: { x: index, y: 0, z: 0 },
          velocity: { x: 0, y: 1, z: 0 },
          size: 1,
          opacity: 0.5,
        })),
      },
    });
    const physics: IPhysics = {
      effect: () => ({
        success: true,
        value: { maxParticles: 10, capacity: 10, read, batch: (requests) => requests.map(read) },
      }),
    };
    const { object, update, dispose } = buildInstancedEffect(physics, mistEffect());
    const opacity = object.geometry.getAttribute("automovieOpacity") as THREE.InstancedBufferAttribute;
    try {
      // Simulate first upload consuming the full capacity buffer.
      update(CAMERA, 0);
      object.instanceMatrix.onUploadCallback();
      opacity.onUploadCallback();
      assert.deepEqual(object.instanceMatrix.updateRanges, []);
      assert.deepEqual(opacity.updateRanges, []);

      // Update with 2 active particles on a capacity-10 buffer queues only 2 slots.
      liveCount = 2;
      update(CAMERA, 0.1);
      assert.deepEqual(object.instanceMatrix.updateRanges, [{ start: 0, count: 32 }]);
      assert.deepEqual(opacity.updateRanges, [{ start: 0, count: 2 }]);
      object.instanceMatrix.onUploadCallback();
      opacity.onUploadCallback();

      // Empty update uploads nothing.
      const matVer: number = object.instanceMatrix.version;
      const opVer: number = opacity.version;
      liveCount = 0;
      update(CAMERA, 0.2);
      assert.equal(object.instanceMatrix.version, matVer);
      assert.equal(opacity.version, opVer);
      assert.deepEqual(object.instanceMatrix.updateRanges, []);

      // Positive control: full capacity queues all 10 slots.
      liveCount = 10;
      update(CAMERA, 0.3);
      assert.deepEqual(object.instanceMatrix.updateRanges, [{ start: 0, count: 160 }]);
      assert.deepEqual(opacity.updateRanges, [{ start: 0, count: 10 }]);
    } finally {
      dispose();
    }
  });
});

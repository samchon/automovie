import type { IAutoMovieCompilerMotion } from "@automovie/compiler";
import type { IAutoMovieCompiledEffect, IAutoMovieEffectSample } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { buildInstancedEffect } from "./buildInstancedEffect";

type IPhysics = Pick<IAutoMovieCompilerMotion["physics"], "effect">;

const CAMERA: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();

function mist(profile?: readonly { readonly radius: number; readonly cover: number }[]): IAutoMovieCompiledEffect {
  return {
    id: "mist", zone: "yard", kind: "particles", digest: "digest",
    bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } },
    recipe: { budget: { maxParticles: 3 }, motion: {}, particle: { color: "#ffffff", ...(profile && { profile }) } },
  } as unknown as IAutoMovieCompiledEffect;
}

/** One particle at every second before 1, and no answer from then on. */
function answering(): IPhysics {
  const sample = {
    active: true, intensity: 1,
    particles: [{ position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: -10, z: 0 }, size: 1, opacity: 1 }],
  } as unknown as IAutoMovieEffectSample;
  return {
    effect: () => ({ success: true, value: { read: ({ time }: { readonly time: number }) => time < 1
      ? { success: true, value: sample } : { success: false, value: null, errors: [{ reason: "The clock has ended." }] } } }),
  } as unknown as IPhysics;
}

describe("buildInstancedEffect", (): void => {
  test("shows nothing of an effect that cannot be prepared, and says why", (): void => {
    const physics = { effect: () => ({ success: false, value: null, errors: [{ reason: "The zone is empty." }] }) } as unknown as IPhysics;
    const { object, stats, update, dispose } = buildInstancedEffect(physics, mist());
    update(CAMERA, 0);
    assert.deepEqual([object.visible, object.count, stats.cap], [false, 0, 0]);
    const [fault, ...others] = readDrawFaults(object);
    assert.deepEqual([fault?.code, others.length], ["effect-undrawn", 0]);
    assert.match(fault!.message, /The zone is empty\./u);
    dispose();
  });

  test("hides an effect only for the seconds that cannot be sampled", (): void => {
    const { object, stats, update, dispose } = buildInstancedEffect(answering(), mist());
    for (const [second, shown] of [[0, true], [1, false], [0.5, true]] as const) {
      update(CAMERA, second);
      assert.deepEqual([object.visible, stats.active, stats.particles], [shown, shown, shown ? 1 : 0]);
      assert.deepEqual(readDrawFaults(object).map(({ code }) => code), shown ? [] : ["effect-unsampled"]);
    }
    dispose();
  });

  test("draws the particles of an unreadable profile by the default one", (): void => {
    const [own, plain] = [mist([]), mist()].map((effect) => buildInstancedEffect(answering(), effect));
    assert.deepEqual(readDrawFaults(own!.object).map(({ code }) => code), ["particle-profile"]);
    assert.deepEqual(readDrawFaults(plain!.object), []);
    const [a, b] = [own!, plain!].map(({ object }) => (object.material as THREE.Material).customProgramCacheKey());
    assert.equal(a, b);
    own!.dispose();
    plain!.dispose();
  });

  test("draws a streak of a stated shape and material inside its bounds", (): void => {
    const effect: IAutoMovieCompiledEffect = mist();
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
});

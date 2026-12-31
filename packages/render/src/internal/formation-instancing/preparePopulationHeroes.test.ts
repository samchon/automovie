import type { IAutoMovieFormationMotionState } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import type { IAutoMovieRenderBuildPopulationProps } from "../../scene/formation/IAutoMovieRenderBuildPopulationProps";
import { preparePopulationHeroes } from "./preparePopulationHeroes";

describe("preparePopulationHeroes", (): void => {
  test("shows a hero from its start until before its end, in either direction of the clock", (): void => {
    const [lead, guest]: readonly [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.updateMatrixWorld(true);
    const frustum: THREE.Frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const transform = {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    };
    const update = preparePopulationHeroes({
      population: {
        heroes: [{ actor: "lead", transform }, { actor: "guest", transform, from: 1, to: 2 }],
        anchor: { x: 0, y: 0, z: 0 }, facingDeg: 0, projectionRadius: 1,
      },
      heroObjects: new Map([["lead", lead], ["guest", guest]]),
    } as unknown as IAutoMovieRenderBuildPopulationProps);
    const motion: IAutoMovieFormationMotionState = {
      translation: { x: 1, y: 0, z: 0 }, facingOffsetDeg: 0, spacingScale: { lateral: 1, depth: 1 },
    };
    const seconds: readonly number[] = [0.99, 1, 1.99, 2];
    for (const t of [...seconds, ...[...seconds].reverse()]) {
      const stands: boolean = t >= 1 && t < 2;
      assert.equal(update(motion, frustum, undefined, t), stands ? 2 : 1, `at ${t}`);
      assert.deepEqual([lead.visible, guest.visible], [true, stands], `at ${t}`);
    }
    assert.equal(guest.position.x, 1);
  });

  test("skips recursive updateMatrixWorld when a hero transform is unchanged across frames", (): void => {
    const hero: THREE.Group = new THREE.Group();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.updateMatrixWorld(true);
    const frustum: THREE.Frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const update = preparePopulationHeroes({
      population: {
        heroes: [
          {
            actor: "lead",
            transform: {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
          },
        ],
        anchor: { x: 0, y: 0, z: 0 },
        facingDeg: 0,
        projectionRadius: 1,
      },
      heroObjects: new Map([["lead", hero]]),
    } as unknown as IAutoMovieRenderBuildPopulationProps);

    const motion: IAutoMovieFormationMotionState = {
      translation: { x: 1, y: 0, z: 0 },
      facingOffsetDeg: 0,
      spacingScale: { lateral: 1, depth: 1 },
      arrangement: null,
      lean: 0,
    } as unknown as IAutoMovieFormationMotionState;

    const worldSpy = vi.spyOn(hero, "updateMatrixWorld");
    try {
      assert.equal(update(motion, frustum), 1);
      assert.equal(worldSpy.mock.calls.length, 1);
      for (let i: number = 0; i < 4; ++i) assert.equal(update(motion, frustum), 1);
      assert.equal(worldSpy.mock.calls.length, 1);

      // Moving the formation updates the hero matrixWorld once again.
      const moved: IAutoMovieFormationMotionState = {
        ...motion,
        translation: { x: 2, y: 0, z: 0 },
      };
      assert.equal(update(moved, frustum), 1);
      assert.equal(worldSpy.mock.calls.length, 2);
      assert.equal(hero.position.x, 2);
    } finally {
      worldSpy.mockRestore();
    }
  });
});

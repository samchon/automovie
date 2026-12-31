import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderScenePass } from "../../scene/viewer/AutoMovieRenderScenePass";
import { bindRenderStyle } from "../cartoon-drawing/bindRenderStyle";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { collectSceneVisibilityOverrides } from "./collectSceneVisibilityOverrides";

function createStage() {
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
  const wall: THREE.Mesh = new THREE.Mesh(geometry, material);
  wall.name = "wall";
  wall.scale.set(10, 10, 0.5);
  wall.position.z = -5;
  const crate: THREE.Mesh = new THREE.Mesh(geometry, material);
  crate.name = "crate";
  crate.position.z = -10;
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(wall, crate);
  return {
    scene,
    wall,
    crate,
    camera: new THREE.PerspectiveCamera(60, 1, 0.1, 100),
    dispose: (): void => {
      geometry.dispose();
      material.dispose();
    },
  };
}

describe("collectSceneVisibilityOverrides occlusion (#9275)", (): void => {
  test("skips the hidden crate in a beauty view and in no other", (): void => {
    const stage = createStage();
    try {
      const read = collectSceneVisibilityOverrides;
      assert.deepEqual(read(stage.scene, stage.camera, "beauty"), [
        { object: stage.crate, visible: false },
      ]);
      for (const pass of ["structural", "reflection", "probe"] as const)
        assert.deepEqual(read(stage.scene, stage.camera, pass), [], pass);
      // A shadow view reaches every occurrence, the hidden crate included.
      assert.ok(
        read(stage.scene, stage.camera, "shadow").every(
          (override) => override.visible,
        ),
      );
      assert.deepEqual(
        read(stage.scene, stage.camera, "beauty", undefined, false),
        [],
      );
      assert.deepEqual(read(stage.scene, new PanoramaCamera(), "beauty"), []);
      stage.scene.overrideMaterial = new THREE.MeshNormalMaterial();
      assert.deepEqual(read(stage.scene, stage.camera, "beauty"), []);
      stage.scene.overrideMaterial = null;
      assert.equal(stage.crate.visible, true);
      assert.equal(stage.crate.geometry.boundingSphere, null);
    } finally {
      stage.dispose();
    }
  });

  test("hides a non-caster behind a non-caster or caster occluder in beauty only, never a caster", (): void => {
    const stage = createStage();
    try {
      stage.wall.castShadow = true;
      stage.crate.castShadow = false;
      assert.deepEqual(
        collectSceneVisibilityOverrides(stage.scene, stage.camera, "beauty"),
        [{ object: stage.crate, visible: false }],
      );
      for (const pass of ["structural", "reflection", "probe"] as const)
        assert.deepEqual(
          collectSceneVisibilityOverrides(stage.scene, stage.camera, pass),
          [],
          pass,
        );
      assert.ok(
        collectSceneVisibilityOverrides(stage.scene, stage.camera, "shadow").every(
          (override) => override.visible,
        ),
      );
      stage.crate.castShadow = true;
      assert.deepEqual(
        collectSceneVisibilityOverrides(stage.scene, stage.camera, "beauty"),
        [],
      );
    } finally {
      stage.dispose();
    }
  });

  test("leaves a cartoon scene whole, whose outline reaches past a surface", (): void => {
    const stage = createStage();
    try {
      bindRenderStyle(stage.scene, {
        type: "cartoon",
        steps: 2,
        shadow: { r: 0.8, g: 0.7, b: 0.75, a: null, hex: null },
        line: {
          width: 0.002,
          stroke: 0.002,
          color: { r: 0, g: 0, b: 0, a: null, hex: null },
        },
      });
      assert.deepEqual(
        collectSceneVisibilityOverrides(stage.scene, stage.camera, "beauty"),
        [],
      );
    } finally {
      bindRenderStyle(stage.scene, null);
      stage.dispose();
    }
  });

  test("draws the crate under a renderer that clips and restores it after", (): void => {
    const stage = createStage();
    try {
      const observe = (clippingPlanes: THREE.Plane[]): Set<string> => {
        const seen: Set<string> = new Set();
        const renderer = {
          clippingPlanes,
          shadowMap: {
            enabled: false,
            type: THREE.PCFShadowMap,
            needsUpdate: false,
          },
          outputColorSpace: THREE.SRGBColorSpace,
          toneMapping: THREE.NoToneMapping,
          toneMappingExposure: 1,
          render(scene: THREE.Scene): void {
            scene.traverseVisible((object: THREE.Object3D): void => {
              if (object instanceof THREE.Mesh) seen.add(object.name);
            });
          },
        } as unknown as Parameters<typeof AutoMovieRenderScenePass.render>[0];
        AutoMovieRenderScenePass.render(
          renderer,
          stage.scene,
          stage.camera,
          null,
          "beauty",
        );
        return seen;
      };
      assert.deepEqual([...observe([])], ["wall"]);
      assert.deepEqual(
        [...observe([new THREE.Plane(new THREE.Vector3(0, 0, 1), 7)])],
        ["wall", "crate"],
      );
      assert.equal(stage.crate.visible, true);
    } finally {
      stage.dispose();
    }
  });
});

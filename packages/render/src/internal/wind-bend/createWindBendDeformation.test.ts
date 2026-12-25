import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { bindOverlayToCarrier } from "../surface-overlay/bindOverlayToCarrier";
import { countFollowedCarrierDeformations } from "../surface-overlay/countFollowedCarrierDeformations";
import { isGpuCarriedMesh } from "../surface-overlay/isGpuCarriedMesh";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import type { IPlacedDeformation } from "../vertex-deformation/IPlacedDeformation";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { createWindBendDeformation } from "./createWindBendDeformation";

describe("createWindBendDeformation", (): void => {
  test("sums every gust of the wind, in a program for that number", (): void => {
    const programs: string[] = [1, 40].map((count: number): string => {
      const made: IPlacedDeformation = createWindBendDeformation({
        uniforms: {
          automovieBendMean: { value: new THREE.Vector3(3, 0, 0) },
          automovieBendDirection: { value: new THREE.Vector3(1, 0, 0) },
          automovieBendShear: { value: new THREE.Vector2(1, 0) },
          automovieBendSlope: { value: 0.01 },
          automovieBendLength: { value: 0.04 },
          automovieBendGusts: {
            value: Array.from({ length: count }, (): THREE.Vector3 => new THREE.Vector3(0.1, 1, 0)),
          },
        },
      });
      const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
      made.install(material);
      const { vertexShader } = compileMaterialShaderSource(material);
      assert.ok(vertexShader.includes(`uniform vec3 automovieBendGusts[${count}];`));
      assert.ok(vertexShader.includes(`i < ${count};`));
      return material.customProgramCacheKey();
    });
    assert.notEqual(programs[0], programs[1]);
  });

  test("marks wind-bend deformations with explicit kind so shallow copies stay classified without global WeakSet", (): void => {
    const deformation: IPlacedDeformation = createWindBendDeformation({
      uniforms: {
        automovieBendMean: { value: new THREE.Vector3(3, 0, 0) },
        automovieBendDirection: { value: new THREE.Vector3(1, 0, 0) },
        automovieBendShear: { value: new THREE.Vector2(1, 0) },
        automovieBendSlope: { value: 0.01 },
        automovieBendLength: { value: 0.04 },
        automovieBendGusts: { value: [new THREE.Vector3(0.1, 1, 0)] },
      },
    });
    assert.equal(deformation.kind, "wind-bend");

    const copied: IPlacedDeformation = { ...deformation };
    const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const overlayGeometry: THREE.BufferGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const count: number = geometry.getAttribute("position").count;
    for (const target of [geometry, overlayGeometry]) {
      target.setAttribute("automovieBendBase", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      target.setAttribute("automovieBendTip", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    }
    const carrierMaterial: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const overlayMaterial: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const mesh: THREE.Mesh = new THREE.Mesh(geometry, carrierMaterial);
    const owned: IOwnedResource[] = [];
    try {
      bindVertexDeformations(mesh, [copied]);
      assert.equal(isGpuCarriedMesh(mesh), true);
      assert.equal(countFollowedCarrierDeformations(mesh), 1);
      const overlay: THREE.Mesh = bindOverlayToCarrier(
        mesh,
        overlayGeometry,
        overlayMaterial,
        { castShadow: false, receiveShadow: false },
        (resource: IOwnedResource): void => void owned.push(resource),
      );
      assert.deepEqual(readVertexDeformations(overlay), [copied]);
    } finally {
      for (const resource of owned) resource.dispose();
      geometry.dispose();
      overlayGeometry.dispose();
      carrierMaterial.dispose();
      overlayMaterial.dispose();
    }
  });
});

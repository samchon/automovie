import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { measureInspectionPixel } from "../camera-inspection/measureInspectionPixel";
import { readInspectionFallbackBounds } from "../camera-inspection/readInspectionFallbackBounds";
import { readInspectionMaterialColor } from "./readInspectionMaterialColor";
import { selectInspectionPath } from "./selectInspectionPath";

describe("viewer scene measurement helpers in render", (): void => {
  test("measureInspectionPixel matches perspective height at distance", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    // At distance 5 with 90 deg vertical FOV, full height is 10 m -> 0.01 m/px for 1000 px.
    const metresPerPixel: number = measureInspectionPixel(camera, { x: 0, y: 0, z: 0 }, 1000);
    assert.ok(Math.abs(metresPerPixel - 0.01) < 1e-6, `${metresPerPixel}`);
  });

  test("readInspectionFallbackBounds returns nearest owner bounds then whole scene", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const box: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2));
    scene.add(box);
    scene.updateMatrixWorld(true);
    const queried: string[] = [];
    const ownerBox = { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } };
    const result = readInspectionFallbackBounds(
      {
        selected: ["room/table/cup"],
        bounds: (request) => {
          if (request?.type === "pattern") queried.push(request.pattern);
          return request?.type === "pattern" && request.pattern === selectInspectionPath("room/table", true)
            ? ownerBox
            : null;
        },
      },
      scene,
    );
    assert.equal(queried.length, 2);
    assert.equal(result.length, 2);
    assert.deepEqual(result[0], ownerBox);
    assert.equal(result[1]!.max.x, 1);
    box.geometry.dispose();
  });

  test("readInspectionMaterialColor multiplies material color by data texture mean", (): void => {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    const tex: THREE.DataTexture = new THREE.DataTexture(
      new Uint8Array([255, 0, 0, 255]),
      1,
      1,
      THREE.RGBAFormat,
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
    });
    const reading = readInspectionMaterialColor(mesh, mat);
    assert.deepEqual(reading, { color: 0xff0000, textured: false });
    assert.equal(readInspectionMaterialColor(mesh, new THREE.ShaderMaterial()), null);
    mesh.geometry.dispose();
    mat.dispose();
    tex.dispose();
  });
});

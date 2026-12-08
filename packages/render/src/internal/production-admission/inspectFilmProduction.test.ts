import { AutoMovieEnginePhysicalGeometry } from "@automovie/engine";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import { inspectFilmProduction } from "./inspectFilmProduction";

describe("inspectFilmProduction collision reuse", (): void => {
  test("sequential delivery reuse matches cold single-frame inspection and skips redundant placements", async (): Promise<void> => {
    const geometry = await AutoMovieEnginePhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const floorGeo: THREE.BoxGeometry = new THREE.BoxGeometry(10, 0.2, 10);
    const propGeo: THREE.CylinderGeometry = new THREE.CylinderGeometry(
      0.2,
      0.2,
      0.6,
      12,
    );
    const moverGeo: THREE.IcosahedronGeometry = new THREE.IcosahedronGeometry(
      0.25,
      1,
    );
    const floor: THREE.Mesh = new THREE.Mesh(floorGeo, material);
    floor.name = "floor";
    floor.position.set(0, -0.1, 0);
    const staticProp: THREE.Mesh = new THREE.Mesh(propGeo, material);
    staticProp.name = "prop";
    staticProp.position.set(2, 0.3, 0);
    const mover: THREE.Mesh = new THREE.Mesh(moverGeo, material);
    mover.name = "mover";
    scene.add(floor, staticProp, mover);

    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      45,
      16 / 9,
      0.1,
      50,
    );
    camera.position.set(0, 2, 8);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    let placeCalls: number = 0;
    function place(seconds: number): void {
      ++placeCalls;
      // Moves slowly enough (0.04 m/frame vs 0.25 m half-thickness) that no
      // bisection is required, and briefly overlaps staticProp around frame 3.
      mover.position.set(1.5 + seconds * 2.4, 0.3, 0);
      scene.updateMatrixWorld(true);
    }

    try {
      const production = { scene, camera, seek: place, dispose: (): void => {} };
      const sequential: IAutoMovieInspectionDiagnostics[] = [];
      const motionPlaceCounts: number[] = [];
      for (let frame: number = 0; frame < 5; ++frame) {
        const seconds: number = frame / 24;
        place(seconds);
        const before: number = placeCalls;
        sequential.push(
          inspectFilmProduction({
            name: "film",
            production,
            geometry,
            fps: 24,
            sample: {
              scene,
              camera,
              time: { filmTime: seconds, outputFrame: frame },
              width: 640,
              height: 360,
              mode: "delivery",
              place,
            },
          }),
        );
        motionPlaceCounts.push(placeCalls - before);
      }

      // Every sequential frame after frame 0 reuses the prior snapshotted instant
      // with zero extra placements because no bisection is triggered.
      assert.deepEqual(motionPlaceCounts, [0, 0, 0, 0, 0]);

      // Exact determinism: cold single-frame runs on fresh production objects
      // report identical findings and coverage on every frame.
      for (let frame: number = 0; frame < 5; ++frame) {
        const seconds: number = frame / 24;
        place(seconds);
        const cold: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
          name: "film",
          production: { scene, camera, seek: place, dispose: (): void => {} },
          geometry,
          fps: 24,
          sample: {
            scene,
            camera,
            time: { filmTime: seconds, outputFrame: frame },
            width: 640,
            height: 360,
            mode: "delivery",
            place,
          },
        });
        assert.deepEqual(sequential[frame], cold);
      }

      // Moving staticProp invalidates the static rigid-pair cache immediately.
      staticProp.position.set(2, -0.05, 0);
      scene.updateMatrixWorld(true);
      const afterMove: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
        name: "film",
        production,
        geometry,
        fps: 24,
        sample: {
          scene,
          camera,
          time: { filmTime: 5 / 24, outputFrame: 5 },
          width: 640,
          height: 360,
          mode: "delivery",
          place,
        },
      });
      assert.ok(
        afterMove.findings.some(
          (f) => f.paths.includes("floor") && f.paths.includes("prop"),
        ),
      );
    } finally {
      floorGeo.dispose();
      propGeo.dispose();
      moverGeo.dispose();
      material.dispose();
    }
  });

  test("does not reuse previous instant across a live skinned mesh", async (): Promise<void> => {
    const geometry = await AutoMovieEnginePhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const count: number = boxGeo.getAttribute("position").count;
    boxGeo.setAttribute(
      "skinIndex",
      new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4),
    );
    const weights: Float32Array = new Float32Array(count * 4);
    for (let i: number = 0; i < count; ++i) weights[i * 4] = 1;
    boxGeo.setAttribute(
      "skinWeight",
      new THREE.Float32BufferAttribute(weights, 4),
    );
    const skin: AutoMovieRenderSkinnedMesh = new AutoMovieRenderSkinnedMesh(
      boxGeo,
      material,
    );
    skin.name = "skin";
    const bone: THREE.Bone = new THREE.Bone();
    bone.name = "root";
    skin.add(bone);
    scene.add(skin);
    scene.updateMatrixWorld(true);
    skin.bind(new THREE.Skeleton([bone]));

    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      45,
      1,
      0.1,
      20,
    );
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    let placeCalls: number = 0;
    function place(seconds: number): void {
      ++placeCalls;
      bone.position.x = seconds;
      skin.invalidatePose();
      scene.updateMatrixWorld(true);
    }

    try {
      const production = { scene, camera, seek: place, dispose: (): void => {} };
      place(0);
      inspectFilmProduction({
        name: "skin-film",
        production,
        geometry,
        fps: 24,
        sample: {
          scene,
          camera,
          time: { filmTime: 0, outputFrame: 0 },
          width: 320,
          height: 320,
          mode: "delivery",
          place,
        },
      });
      place(1 / 24);
      const before: number = placeCalls;
      inspectFilmProduction({
        name: "skin-film",
        production,
        geometry,
        fps: 24,
        sample: {
          scene,
          camera,
          time: { filmTime: 1 / 24, outputFrame: 1 },
          width: 320,
          height: 320,
          mode: "delivery",
          place,
        },
      });
      // Because the skinned mesh surface is not snapshotted, frame 1 still
      // places `from` and restores `to`.
      assert.ok(placeCalls - before >= 2);
    } finally {
      boxGeo.dispose();
      material.dispose();
    }
  });
});

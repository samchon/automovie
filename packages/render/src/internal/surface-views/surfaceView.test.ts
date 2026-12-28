import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { preparePlanarMirrorSteps } from "./preparePlanarMirrorSteps";
import { reflectCameraAcrossPlane } from "./reflectCameraAcrossPlane";

function makeMirrorMesh(
  name: string,
  position: [number, number, number],
  reflection: { readonly reflectance: number; readonly maxRoughness: number; readonly fresnel?: boolean } = {
    reflectance: 0.95,
    maxRoughness: 0.1,
  },
): THREE.Mesh {
  const mat: THREE.MeshPhysicalMaterial = buildRenderMaterial({
    id: `${name}-mat`,
    name: `${name}-mat`,
    baseColor: { r: 0.9, g: 0.9, b: 0.9, a: 1, hex: null },
    metallic: 0.9,
    roughness: 0.05,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
    reflection,
  });
  const mesh: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), mat);
  mesh.name = name;
  mesh.position.set(position[0], position[1], position[2]);
  return mesh;
}

function makeMirrorRenderer(
  onDraw: (scene: THREE.Scene, camera: THREE.Camera, clipPlanes: readonly THREE.Plane[]) => void,
) {
  let target: THREE.WebGLRenderTarget | null = null;
  const renderer = {
    clippingPlanes: [] as THREE.Plane[],
    getRenderTarget(): THREE.WebGLRenderTarget | null {
      return target;
    },
    setRenderTarget(next: THREE.WebGLRenderTarget | null): void {
      target = next;
    },
    render(scene: THREE.Scene, camera: THREE.Camera): void {
      onDraw(scene, camera, renderer.clippingPlanes);
    },
  };
  return renderer;
}

describe("planar mirror and still water surface views (#8800 G1)", (): void => {
  test("reflects a point across its plane", (): void => {
    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    cam.position.set(0, 2, 5);
    cam.lookAt(0, 2, 0);

    // Mirror in the plane z = 0 facing +Z: point (1, 2, 3) reflects to (1, 2, -3).
    const reflected = reflectCameraAcrossPlane({
      camera: cam,
      planePoint: new THREE.Vector3(0, 0, 0),
      planeNormal: new THREE.Vector3(0, 0, 1),
    });
    const image: THREE.Vector3 = reflected.reflectPoint(new THREE.Vector3(1, 2, 3));
    assert.ok(Math.abs(image.x - 1) < 1e-12);
    assert.ok(Math.abs(image.y - 2) < 1e-12);
    assert.ok(Math.abs(image.z - -3) < 1e-12);
    assert.equal(reflected.cameraInFront, true);
    assert.ok(Math.abs(reflected.reflectedCamera.position.z - -5) < 1e-12);

    // Still water Fresnel reflectance rises at grazing angles compared to head-on view.
    const steepCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    steepCam.position.set(0, 10, 0.01);
    steepCam.lookAt(0, 0, 0);
    const grazingCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    grazingCam.position.set(0, 0.5, 20);
    grazingCam.lookAt(0, 0, 0);
    const steepWater = reflectCameraAcrossPlane({
      camera: steepCam,
      planePoint: new THREE.Vector3(0, 0, 0),
      planeNormal: new THREE.Vector3(0, 1, 0),
    });
    const grazingWater = reflectCameraAcrossPlane({
      camera: grazingCam,
      planePoint: new THREE.Vector3(0, 0, 0),
      planeNormal: new THREE.Vector3(0, 1, 0),
    });
    assert.ok(
      grazingWater.fresnelReflectance(0.02, true) >
        steepWater.fresnelReflectance(0.02, true),
    );

    // Curved reflective surface (e.g. curved shop window) is reported in findings and NEVER drawn flat.
    const curvedScene: THREE.Scene = new THREE.Scene();
    const curvedMat = buildRenderMaterial({
      id: "shop-glass",
      name: "shop-glass",
      baseColor: { r: 0.9, g: 0.95, b: 1, a: 1, hex: null },
      metallic: 0.1,
      roughness: 0.02,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
      reflection: { reflectance: 0.8, maxRoughness: 0.1 },
    });
    const curvedWindow: THREE.Mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 3, 2, 16, 1, true),
      curvedMat,
    );
    curvedWindow.name = "curved-shop-window";
    curvedScene.add(curvedWindow);
    const curvedPlan = preparePlanarMirrorSteps({
      scene: curvedScene,
      camera: () => cam,
    });
    try {
      assert.equal(curvedPlan.findings.length, 1);
      assert.equal(curvedPlan.findings[0]!.mirrorId, "curved-shop-window");
      let draws: number = 0;
      curvedPlan.step.run(
        makeMirrorRenderer(() => {
          ++draws;
        }),
        0,
      );
      assert.equal(draws, 0);
      assert.equal(curvedPlan.renderedViews, 0);
    } finally {
      curvedPlan.dispose();
      curvedWindow.geometry.dispose();
      curvedMat.dispose();
    }
  });

  test("leaves out what stands behind the mirror", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const mirror: THREE.Mesh = makeMirrorMesh("wall-mirror", [0, 2, 0]);
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    const mat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const frontProp: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    frontProp.name = "front-lamp";
    frontProp.position.set(1, 2, 3);
    const behindProp: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    behindProp.name = "behind-wall-pipe";
    behindProp.position.set(1, 2, -5);
    scene.add(mirror, frontProp, behindProp);

    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    cam.position.set(0, 2, 6);
    cam.lookAt(0, 2, 0);

    const mirrors = preparePlanarMirrorSteps({ scene, camera: () => cam });
    try {
      const seenInMirror: Set<string> = new Set();
      let clipPlaneCount: number = 0;
      const renderer = makeMirrorRenderer((s, _c, clips) => {
        clipPlaneCount = clips.length;
        s.traverseVisible((obj: THREE.Object3D): void => {
          if (obj instanceof THREE.Mesh) seenInMirror.add(obj.name);
        });
      });
      mirrors.step.run(renderer, 0);
      assert.equal(mirrors.renderedViews, 1);
      assert.equal(clipPlaneCount, 1);
      assert.equal(seenInMirror.has("front-lamp"), true);
      assert.equal(seenInMirror.has("behind-wall-pipe"), false);
      // Mirror itself is hidden during its own pass (1-level reflection) and restored afterward.
      assert.equal(seenInMirror.has("wall-mirror"), false);
      assert.equal(mirror.visible, true);
      assert.equal(behindProp.visible, true);
      assert.equal(renderer.clippingPlanes.length, 0);
    } finally {
      mirrors.dispose();
      mirror.geometry.dispose();
      (mirror.material as THREE.Material).dispose();
      boxGeo.dispose();
      mat.dispose();
    }
  });

  test("draws a chair behind the camera in the mirror", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const mirror: THREE.Mesh = makeMirrorMesh("dressing-mirror", [0, 1.5, 0]);
    const chairGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.8, 1.0, 0.8);
    const chairMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    // Main camera stands at z = +5 looking toward mirror at z = 0;
    // the chair stands at z = +9 (strictly BEHIND the main camera, yet in front of the mirror!).
    const chairBehindCamera: THREE.Mesh = new THREE.Mesh(chairGeo, chairMat);
    chairBehindCamera.name = "chair-behind-camera";
    chairBehindCamera.position.set(0, 1.5, 9);
    scene.add(mirror, chairBehindCamera);

    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    cam.position.set(0, 1.5, 5);
    cam.lookAt(0, 1.5, 0);

    const mirrors = preparePlanarMirrorSteps({ scene, camera: () => cam });
    try {
      const seenInMirror: Set<string> = new Set();
      mirrors.step.run(
        makeMirrorRenderer((s) => {
          s.traverseVisible((obj: THREE.Object3D): void => {
            if (obj instanceof THREE.Mesh) seenInMirror.add(obj.name);
          });
        }),
        0,
      );
      assert.equal(mirrors.renderedViews, 1);
      assert.equal(seenInMirror.has("chair-behind-camera"), true);
      assert.deepEqual(mirrors.drawnByMirror.get("dressing-mirror"), [
        "chair-behind-camera",
      ]);
    } finally {
      mirrors.dispose();
      mirror.geometry.dispose();
      (mirror.material as THREE.Material).dispose();
      chairGeo.dispose();
      chairMat.dispose();
    }
  });

  test("adds one view for a visible mirror and none for a hidden one", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const visibleMirror: THREE.Mesh = makeMirrorMesh("front-mirror", [0, 1.5, 0]);
    // Off-screen mirror far to the right outside the camera frustum + a second mirror facing away.
    const offscreenMirror: THREE.Mesh = makeMirrorMesh("offscreen-mirror", [100, 1.5, 0]);
    const backFacingMirror: THREE.Mesh = makeMirrorMesh("backfacing-mirror", [0, 1.5, -2]);
    backFacingMirror.rotation.y = Math.PI;
    scene.add(visibleMirror, offscreenMirror, backFacingMirror);

    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    cam.position.set(0, 1.5, 6);
    cam.lookAt(0, 1.5, 0);

    const mirrors = preparePlanarMirrorSteps({ scene, camera: () => cam });
    try {
      let renderCalls: number = 0;
      const renderer = makeMirrorRenderer(() => {
        ++renderCalls;
      });
      // Visible mirror adds exactly 1 reflection view; off-screen & back-facing add 0!
      mirrors.step.run(renderer, 0);
      assert.equal(renderCalls, 1);
      assert.equal(mirrors.renderedViews, 1);
      assert.equal(mirrors.skippedMirrors, 2);

      // Hide the visible mirror -> 0 reflection views and 0 renderer calls!
      visibleMirror.visible = false;
      renderCalls = 0;
      mirrors.step.run(renderer, 0);
      assert.equal(renderCalls, 0);
      assert.equal(mirrors.renderedViews, 0);
      assert.equal(mirrors.skippedMirrors, 3);
    } finally {
      mirrors.dispose();
      for (const m of [visibleMirror, offscreenMirror, backFacingMirror]) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    }
  });
});

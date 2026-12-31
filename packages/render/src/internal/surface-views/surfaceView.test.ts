import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import { AutoMovieRenderFilm } from "../../film/AutoMovieRenderFilm";
import { buildRenderMaterial } from "../material-textures/buildRenderMaterial";
import { createModel } from "../test/engine/createModel";
import { createTestProduction } from "../test/engine/createTestProduction";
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

  test("wires planar mirrors through public AutoMovieRenderFilm.subject placedSteps, reflection binding, draw faults and disposal", async (): Promise<void> => {
    // Control: a scene without reflective materials registers NO planar-mirrors placedStep.
    const plainScene: THREE.Scene = new THREE.Scene();
    const plainCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
    const plainSubject = await AutoMovieRenderFilm.subject("plain", {
      durationSeconds: 2,
      fps: 24,
      create: async () => ({
        scene: plainScene,
        camera: plainCam,
        seek: (): void => undefined,
        dispose: (): void => undefined,
      }),
    }).create();
    try {
      assert.equal(plainSubject.placedSteps, undefined);
    } finally {
      plainSubject.dispose();
    }

    // Scene with visible planar mirror, offscreen planar mirror, curved reflective window,
    // chair behind the camera, and pipe behind the mirror.
    const scene: THREE.Scene = new THREE.Scene();
    const cam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    cam.position.set(0, 1.5, 5);
    cam.lookAt(0, 1.5, 0);

    const visibleMirror: THREE.Mesh = makeMirrorMesh("dressing-mirror", [0, 1.5, 0]);
    const offscreenMirror: THREE.Mesh = makeMirrorMesh("hall-mirror", [100, 1.5, 0]);
    const curvedMat: THREE.MeshPhysicalMaterial = buildRenderMaterial({
      id: "curved-glass",
      name: "curved-glass",
      baseColor: { r: 0.9, g: 0.95, b: 1, a: 1, hex: null },
      metallic: 0.1,
      roughness: 0.02,
      emissive: null,
      opacity: 1,
      baseColorTexture: null,
      reflection: { reflectance: 0.85, maxRoughness: 0.1 },
    });
    const curvedWindow: THREE.Mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(3, 3, 2, 16, 1, true),
      curvedMat,
    );
    curvedWindow.name = "curved-shop-window";

    const propGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.8, 1.0, 0.8);
    const propMat: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial();
    const chairBehindCam: THREE.Mesh = new THREE.Mesh(propGeo, propMat);
    chairBehindCam.name = "chair-behind-camera";
    chairBehindCam.position.set(0, 1.5, 9);
    const pipeBehindMirror: THREE.Mesh = new THREE.Mesh(propGeo, propMat);
    pipeBehindMirror.name = "pipe-behind-mirror";
    pipeBehindMirror.position.set(0, 1.5, -5);
    scene.add(visibleMirror, offscreenMirror, curvedWindow, chairBehindCam, pipeBehindMirror);

    let productionDisposed: number = 0;
    const subject = await AutoMovieRenderFilm.subject("mirror-room", {
      durationSeconds: 2,
      fps: 24,
      create: async () => ({
        scene,
        camera: cam,
        seek: (): void => {
          scene.updateMatrixWorld(true);
        },
        dispose: (): void => {
          ++productionDisposed;
        },
      }),
    }).create();

    try {
      assert.ok(subject.placedSteps?.some((step) => step.id === "planar-mirrors"));

      // Observe placed inspection: curved shop window reports reflection-non-planar draw fault!
      await subject.seek(0);
      const diagnostics = AutoMovieRenderDraw.observeAutoMoviePlacedInspection(subject, 0, "capture");
      assert.ok(
        diagnostics?.findings.some((f) => f.code === "reflection-non-planar"),
        "curved reflective window must surface reflection-non-planar finding via public inspection",
      );

      // Run public preparePlacedScene: renders exactly 1 view (visible mirror only), draws
      // chair-behind-camera, excludes pipe-behind-mirror, binds reflection target & shader patch.
      const seenInMirror: Set<string> = new Set();
      let renderCalls: number = 0;
      let clipPlanesDuringPass: number = 0;
      const baseRenderer = makeMirrorRenderer((s, _c, clips) => {
        ++renderCalls;
        clipPlanesDuringPass = clips.length;
        s.traverseVisible((obj: THREE.Object3D): void => {
          if (obj instanceof THREE.Mesh) seenInMirror.add(obj.name);
        });
      });
      const renderer = Object.assign(baseRenderer, {
        getViewport: (v: THREE.Vector4) => v,
        setViewport: (): void => undefined,
        getScissor: (v: THREE.Vector4) => v,
        setScissor: (): void => undefined,
        getScissorTest: (): boolean => false,
        setScissorTest: (): void => undefined,
      });

      const skipped = AutoMovieRenderDraw.preparePlacedScene(
        subject,
        renderer as unknown as THREE.WebGLRenderer,
        0,
      );
      assert.deepEqual(skipped, []);
      assert.equal(renderCalls, 1);
      assert.equal(clipPlanesDuringPass, 1);
      assert.equal(seenInMirror.has("chair-behind-camera"), true);
      assert.equal(seenInMirror.has("pipe-behind-mirror"), false);
      assert.equal(seenInMirror.has("dressing-mirror"), false);
      assert.equal(renderer.getRenderTarget(), null);
      assert.equal(renderer.clippingPlanes.length, 0);

      const mirrorMat = visibleMirror.material as THREE.MeshPhysicalMaterial;
      assert.ok(mirrorMat.userData.automovieReflectionTarget instanceof THREE.Texture);
      assert.match(mirrorMat.customProgramCacheKey(), /automovie-planar-reflection/u);

      // Work count (N = 8 vs 2N = 16): hidden visible mirror produces 0 reflection draws!
      visibleMirror.visible = false;
      for (const frames of [8, 16]) {
        renderCalls = 0;
        for (let f: number = 0; f < frames; ++f) {
          AutoMovieRenderDraw.preparePlacedScene(
            subject,
            renderer as unknown as THREE.WebGLRenderer,
            f / 24,
          );
        }
        assert.equal(renderCalls, 0);
      }
    } finally {
      subject.dispose();
      for (const m of [visibleMirror, offscreenMirror, curvedWindow]) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
      propGeo.dispose();
      propMat.dispose();
    }
    assert.equal(productionDisposed, 1);
    assert.equal(
      (visibleMirror.material as THREE.MeshPhysicalMaterial).userData.automovieReflectionTarget,
      undefined,
    );

    // Declared IAutoMovieMaterial.reflection flowing through Film view draws ->
    // prepareFilmEnvironmentDrawGroups -> buildRenderMaterial -> AutoMovieRenderFilm.subject!
    const mirrorPlaneModel = {
      ...createModel(),
      id: "declared-wall-mirror",
      materials: [
        {
          id: "mirror-silver",
          name: "mirror-silver",
          baseColor: { r: 0.95, g: 0.95, b: 0.95, a: 1, hex: null },
          metallic: 0.95,
          roughness: 0.04,
          emissive: null,
          opacity: 1,
          baseColorTexture: null,
          reflection: { reflectance: 0.92, maxRoughness: 0.1 },
        },
      ],
      parts: [
        {
          id: "glass",
          name: "glass",
          material: "mirror-silver",
          attachedBone: null,
          transform: null,
          geometry: {
            type: "mesh" as const,
            mesh: {
              positions: [-2, 0, 0, 2, 0, 0, 2, 3, 0, -2, 3, 0],
              normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
              uvs: [0, 0, 1, 0, 1, 1, 0, 1],
              indices: [0, 1, 2, 0, 2, 3],
              skin: null,
            },
          },
        },
      ],
    };
    const envBase = createTestProduction([{ shot: "dressing", duration: 2 }]);
    const envProd = Object.assign(Object.create(envBase), {
      layer: () => ({
        success: true as const,
        value: {
          view: {
            draws: [{ placement: "wall-mirror", model: mirrorPlaneModel }],
          },
        },
      }),
    });
    const envScene: THREE.Scene = new THREE.Scene();
    const envCam: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100);
    envCam.position.set(0, 1.5, 5);
    envCam.lookAt(0, 1.5, 0);
    const envSubject = await AutoMovieRenderFilm.subject("declared-mirror-film", {
      durationSeconds: 2,
      fps: 24,
      create: async () => ({
        scene: envScene,
        camera: envCam,
        playback: { production: envProd },
        seek: (): void => undefined,
        dispose: (): void => undefined,
      }),
    }).create();
    try {
      await envSubject.seek(0);
      let envMirrorRenders: number = 0;
      const envRenderer = Object.assign(
        makeMirrorRenderer(() => {
          ++envMirrorRenders;
        }),
        {
          getViewport: (v: THREE.Vector4) => v,
          setViewport: (): void => undefined,
          getScissor: (v: THREE.Vector4) => v,
          setScissor: (): void => undefined,
          getScissorTest: (): boolean => false,
          setScissorTest: (): void => undefined,
        },
      );
      AutoMovieRenderDraw.preparePlacedScene(
        envSubject,
        envRenderer as unknown as THREE.WebGLRenderer,
        0,
      );
      assert.equal(envMirrorRenders, 1);
    } finally {
      envSubject.dispose();
    }

    // Derived overflow guard: huge finite transformed mirror vertices (1e200 * 1e200 -> Infinity)
    // must be rejected cleanly with a reflection-non-planar finding and 0 renders (never NaN normal).
    const hugeScene = new THREE.Scene();
    const hugeGeo = new THREE.PlaneGeometry(2, 2);
    const hugeMat = new THREE.MeshStandardMaterial({ roughness: 0.05 });
    hugeMat.userData.automovieReflection = { reflectance: 0.9, maxRoughness: 0.1 };
    const hugeMirror = new THREE.Mesh(hugeGeo, hugeMat);
    hugeMirror.name = "huge-mirror";
    hugeMirror.scale.set(Number.MAX_VALUE, Number.MAX_VALUE, 1);
    hugeScene.add(hugeMirror);
    const hugeCam = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    hugeCam.position.set(0, 0, 5);
    hugeCam.lookAt(0, 0, 0);
    const hugeSteps = preparePlanarMirrorSteps({
      scene: hugeScene,
      camera: () => hugeCam,
    });
    try {
      let hugeRenders: number = 0;
      hugeSteps.step.run(makeMirrorRenderer(() => void ++hugeRenders), 0);
      assert.equal(hugeRenders, 0);
      assert.ok(hugeSteps.findings.some((f) => f.mirrorId === "huge-mirror"));
    } finally {
      hugeSteps.dispose();
      hugeGeo.dispose();
      hugeMat.dispose();
    }
  });
});

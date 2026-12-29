import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { isMesh } from "../three-kinds/isMesh";
import type { ICameraOcclusionLease } from "./ICameraOcclusionLease";
import { measureCameraOcclusionPixels } from "./measureCameraOcclusionPixels";
import { measureDrawnNearSurface } from "./measureDrawnNearSurface";
import { observeRequirements } from "./observeRequirements";
import { withCameraOcclusionScratch } from "./withCameraOcclusionScratch";

/**
 * Software rasterizer for outline body-picture passes on box-like test meshes,
 * recording render counts and target reuse without requiring a WebGL context.
 */
function createFakeOutlineRenderer(maxTextureSize: number = 4096): {
  readonly renderer: THREE.WebGLRenderer;
  readonly stats: {
    renderCalls: number;
    wholeDraws: number;
    isolatedDraws: number;
    readbacks: number;
    targetsSeen: Set<THREE.WebGLRenderTarget>;
  };
} {
  let currentTarget: THREE.WebGLRenderTarget | null = null;
  const viewport: THREE.Vector4 = new THREE.Vector4(0, 0, 100, 100);
  const scissor: THREE.Vector4 = new THREE.Vector4(0, 0, 100, 100);
  let scissorTest: boolean = false;
  const clearColor: THREE.Color = new THREE.Color(0x000000);
  let clearAlpha: number = 0;
  let lastPixels: Float32Array = new Float32Array(0);
  let lastWidth: number = 0;
  let lastHeight: number = 0;
  const stats = {
    renderCalls: 0,
    wholeDraws: 0,
    isolatedDraws: 0,
    readbacks: 0,
    targetsSeen: new Set<THREE.WebGLRenderTarget>(),
  };

  const gl = {
    MAX_VIEWPORT_DIMS: 0x0d3a,
    SCISSOR_BOX: 0x0c10,
    SCISSOR_TEST: 0x0c11,
    isContextLost: (): boolean => false,
    getExtension: (name: string): object | null =>
      name === "EXT_color_buffer_float" ? {} : null,
    getParameter: (param: number): number[] =>
      param === 0x0d3a ? [4096, 4096] : [0, 0, 100, 100],
    isEnabled: (): boolean => false,
  };

  const renderer = {
    capabilities: { maxTextureSize },
    shadowMap: { autoUpdate: true },
    autoClear: true,
    toneMapping: THREE.NoToneMapping,
    getContext: () => gl,
    getRenderTarget: (): THREE.WebGLRenderTarget | null => currentTarget,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null): void => {
      currentTarget = target;
      if (target !== null) stats.targetsSeen.add(target);
    },
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    getViewport: (target: THREE.Vector4): THREE.Vector4 => target.copy(viewport),
    getCurrentViewport: (target: THREE.Vector4): THREE.Vector4 => target.copy(viewport),
    setViewport: (v: THREE.Vector4): void => void viewport.copy(v),
    getScissor: (target: THREE.Vector4): THREE.Vector4 => target.copy(scissor),
    setScissor: (v: THREE.Vector4): void => void scissor.copy(v),
    getScissorTest: (): boolean => scissorTest,
    setScissorTest: (value: boolean): void => {
      scissorTest = value;
    },
    getClearColor: (target: THREE.Color): THREE.Color => target.copy(clearColor),
    getClearAlpha: (): number => clearAlpha,
    setClearColor: (color: THREE.ColorRepresentation, alpha?: number): void => {
      clearColor.set(color);
      if (alpha !== undefined) clearAlpha = alpha;
    },
    render: (scene: THREE.Scene, camera: THREE.Camera): void => {
      assert.ok(currentTarget !== null);
      ++stats.renderCalls;
      const w: number = currentTarget.width;
      const h: number = currentTarget.height;
      const vp: THREE.Vector4 = currentTarget.viewport;
      const ox: number = Math.round(-vp.x);
      const oy: number = Math.round(-vp.y);
      const rw: number = Math.round(vp.z);
      const rh: number = Math.round(vp.w);
      lastWidth = w;
      lastHeight = h;
      lastPixels = new Float32Array(w * h * 4);

      const drawnMeshes: {
        readonly mesh: THREE.Mesh;
        readonly body: number;
        readonly depth: number;
        readonly x0: number;
        readonly x1: number;
        readonly y0: number;
        readonly y1: number;
      }[] = [];
      let visibleCount: number = 0;
      const box: THREE.Box3 = new THREE.Box3();
      const corner: THREE.Vector3 = new THREE.Vector3();
      scene.traverseVisible((obj: THREE.Object3D): void => {
        if (!isMesh(obj)) return;
        if (!obj.layers.test(camera.layers)) return;
        ++visibleCount;
        const mat = (Array.isArray(obj.material) ? obj.material[0] : obj.material) as THREE.ShaderMaterial;
        const body: number = mat.uniforms?.uBody?.value ?? 0;
        if (body <= 0) return;
        box.setFromObject(obj);
        let minX: number = Infinity;
        let maxX: number = -Infinity;
        let minY: number = Infinity;
        let maxY: number = -Infinity;
        let minDepth: number = Infinity;
        for (const bx of [box.min.x, box.max.x])
          for (const by of [box.min.y, box.max.y])
            for (const bz of [box.min.z, box.max.z]) {
              corner.set(bx, by, bz);
              const depth: number = -corner.clone().applyMatrix4(camera.matrixWorldInverse).z;
              if (depth < minDepth) minDepth = depth;
              corner.project(camera);
              const px: number = (corner.x * 0.5 + 0.5) * rw;
              const py: number = (corner.y * 0.5 + 0.5) * rh;
              if (px < minX) minX = px;
              if (px > maxX) maxX = px;
              if (py < minY) minY = py;
              if (py > maxY) maxY = py;
            }
        drawnMeshes.push({
          mesh: obj,
          body,
          depth: Math.max(0.01, minDepth),
          x0: Math.max(0, Math.floor(minX) - ox),
          x1: Math.min(w, Math.ceil(maxX) - ox),
          y0: Math.max(0, Math.floor(minY) - oy),
          y1: Math.min(h, Math.ceil(maxY) - oy),
        });
      });
      if (visibleCount === 1) ++stats.isolatedDraws;
      else ++stats.wholeDraws;

      // Painter's order: farthest first so nearer bodies overwrite.
      drawnMeshes.sort((a, b): number => b.depth - a.depth);
      for (const item of drawnMeshes) {
        for (let py: number = item.y0; py < item.y1; ++py) {
          for (let px: number = item.x0; px < item.x1; ++px) {
            const idx: number = (py * w + px) * 4;
            lastPixels[idx] = item.depth;
            lastPixels[idx + 1] = item.body;
            lastPixels[idx + 2] = 0;
            lastPixels[idx + 3] = 1;
          }
        }
      }
    },
    readRenderTargetPixels: (
      _target: THREE.WebGLRenderTarget,
      x: number,
      y: number,
      width: number,
      height: number,
      buffer: Float32Array,
    ): void => {
      assert.equal(x, 0);
      assert.equal(y, 0);
      assert.equal(width, lastWidth);
      assert.equal(height, lastHeight);
      ++stats.readbacks;
      buffer.set(lastPixels);
    },
  } as unknown as THREE.WebGLRenderer;

  return { renderer, stats };
}

describe("RN2 camera-inspection reuse", (): void => {
  test("lifts withBodyPictures once across multiple occlusion subjects and nearSurface, sharing the whole-scene outline render and lease targets", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(2.0, 2.0, 0.2);
    const mat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();

    const subjects: THREE.Mesh[] = [-2.5, 0, 2.5].map((x: number, i: number): THREE.Mesh => {
      const m: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
      m.name = `subject-${i}`;
      m.position.set(x, 0, -5);
      scene.add(m);
      return m;
    });
    // A blocker partially covering subject-1 and close enough to register as near surface.
    const blocker: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.1), mat);
    blocker.name = "blocker";
    blocker.position.set(0, 0, -1.5);
    scene.add(blocker);

    // Count how many times the scene's meshes swap into outline materials.
    let materialWrites: number = 0;
    let currentMat: THREE.Material | THREE.Material[] = mat;
    Object.defineProperty(subjects[0]!, "material", {
      configurable: true,
      get(): THREE.Material | THREE.Material[] {
        return currentMat;
      },
      set(next: THREE.Material | THREE.Material[]): void {
        if (next !== currentMat) ++materialWrites;
        currentMat = next;
      },
    });

    const { renderer, stats } = createFakeOutlineRenderer();
    try {
      withCameraOcclusionScratch((scratch): void => {
        const lease: ICameraOcclusionLease = { renderer, scratch };
        const observed = observeRequirements(
          {
            sample: {
              scene,
              camera,
              width: 600,
              height: 600,
              mode: "delivery",
              time: { filmTime: 0 },
              auditRaster: { renderer, factor: 1 },
            },
            targets: subjects.map((target: THREE.Mesh, i: number) => ({
              path: `subject-${i}`,
              target,
              maxOcclusionRatio: 0.9,
            })),
            nearSurface: { distance: 2, maxCoverage: 0.9 },
          },
          lease,
        );

        // Exactly ONE outline enter + ONE restore on subjects[0] across all 3 subjects + nearSurface!
        assert.equal(materialWrites, 2);
        // Only the 2 leased targets were ever bound (0 extra WebGLRenderTarget allocations).
        assert.equal(stats.targetsSeen.size, 2);
        assert.ok(stats.targetsSeen.has(scratch.isolated));
        assert.ok(stats.targetsSeen.has(scratch.whole));
        // Whole-scene draws: 1 shared whole-scene render for all 3 subjects + 1 for nearSurface = 2 (not 3 + 1 = 4).
        assert.equal(stats.wholeDraws, 2);
        assert.equal(
          observed.coverage.filter((row) => row.check === "camera-occlusion" && row.success).length,
          3,
        );
        assert.equal(
          observed.coverage.filter((row) => row.check === "camera-near-surface" && row.success).length,
          1,
        );

        // Parity check: measureDrawnNearSurface with lease reuses the exact same targets.
        const targetsBefore: number = stats.targetsSeen.size;
        const nearResult = measureDrawnNearSurface(
          { renderer, scene, camera, subjects, distance: 2, width: 600, height: 600 },
          lease,
        );
        assert.equal(stats.targetsSeen.size, targetsBefore);
        assert.ok(nearResult.fraction > 0);

        // Parity check: individual measureCameraOcclusionPixels agrees on visible/isolated counts.
        const single = measureCameraOcclusionPixels(
          { renderer, scene, camera, target: subjects[1]!, width: 600, height: 600, factor: 1 },
          lease,
        );
        assert.ok(single.success && single.value !== null);
        assert.ok(single.value.pixels.isolated > 0);
        assert.ok(single.value.pixels.visible < single.value.pixels.isolated);
        assert.equal(single.value.hiders[0]?.path, "blocker");
      });
    } finally {
      boxGeo.dispose();
      blocker.geometry.dispose();
      mat.dispose();
    }
  });

  test("restores scene materials and layer masks before running sparse fallback for a failed pixel audit", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(2.0, 2.0, 0.2);
    const mat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();

    // Subject 0 draws normally and triggers lifted `withBodyPictures`.
    const drawnSubject: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    drawnSubject.name = "drawn-subject";
    drawnSubject.position.set(-2, 0, -5);
    scene.add(drawnSubject);

    // An uncullable subject requires the full 600px raster, beyond the
    // renderer's texture limit. Its stock mesh still supports sparse rays.
    const target: THREE.Mesh = new THREE.Mesh(boxGeo, mat);
    target.name = "sparse-target";
    target.position.set(2, 0, -5.75);
    target.scale.setScalar(0.5);
    target.frustumCulled = false;
    scene.add(target);

    // Bounds alone can give framing but cannot supply a ray hit.
    const emptyTarget: THREE.Group = new THREE.Group();
    emptyTarget.name = "empty-target";
    scene.add(emptyTarget);

    // Observe ray admission without replacing Three's stock raycast.
    const blocker: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 0.2), mat);
    blocker.name = "sparse-blocker";
    blocker.position.set(2, 0, -3);
    scene.add(blocker);

    const observedDuringSparse: { readonly materialIsOriginal: boolean; readonly layerMask: number }[] = [];
    Object.defineProperty(blocker, "raycast", {
      get(): THREE.Mesh["raycast"] {
        observedDuringSparse.push({
          materialIsOriginal: blocker.material === mat,
          layerMask: blocker.layers.mask,
        });
        return THREE.Mesh.prototype.raycast;
      },
    });

    const { renderer, stats } = createFakeOutlineRenderer(512);
    try {
      withCameraOcclusionScratch((scratch): void => {
        const observed = observeRequirements(
          {
            sample: {
              scene,
              camera,
              width: 600,
              height: 600,
              mode: "delivery",
              time: { filmTime: 0 },
              auditRaster: { renderer, factor: 1 },
            },
            targets: [
              { path: "drawn-subject", target: drawnSubject, maxOcclusionRatio: 0.9 },
              { path: "sparse-target", target, maxOcclusionRatio: 0.5 },
              {
                path: "empty-target",
                target: emptyTarget,
                targetBounds: { min: { x: 1.5, y: -0.5, z: -6 }, max: { x: 2.5, y: 0.5, z: -5.5 } },
                maxOcclusionRatio: 0.5,
              },
            ],
          },
          { renderer, scratch },
        );
        assert.ok(stats.isolatedDraws > 0);
        assert.ok(observed.coverage.some(
          (row) => row.key === "drawn-subject" && row.check === "camera-occlusion" && row.success,
        ));
        for (const key of ["empty-target", "sparse-target"])
          assert.ok(observed.coverage.some(
            (row) => row.key === key && row.check === "camera-occlusion" &&
              !row.success && row.type === "unsupported",
          ));
        assert.ok(observedDuringSparse.length > 0);
        for (const snap of observedDuringSparse) {
          assert.equal(snap.materialIsOriginal, true);
          assert.equal(snap.layerMask, 1);
        }
        assert.deepEqual(
          observed.findings.filter((f) => f.code === "camera-subject-occluded")
            .map((f) => [f.key, f.confidence]),
          [["sparse-target", "candidate"]],
        );
      });
    } finally {
      boxGeo.dispose();
      blocker.geometry.dispose();
      mat.dispose();
    }
  });

  test("bypasses shared whole-scene cache when any mesh in the scene is translucent so stipple coordinates stay exact", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(2.0, 2.0, 0.2);
    const opaqueMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const glassMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.5,
    });

    const subjects: THREE.Mesh[] = [-2.5, 2.5].map((x: number, i: number): THREE.Mesh => {
      const m: THREE.Mesh = new THREE.Mesh(boxGeo, opaqueMat);
      m.name = `opaque-${i}`;
      m.position.set(x, 0, -5);
      scene.add(m);
      return m;
    });
    const glass: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1), glassMat);
    glass.name = "glass-pane";
    glass.position.set(0, 0, -2);
    scene.add(glass);

    const { renderer, stats } = createFakeOutlineRenderer();
    try {
      withCameraOcclusionScratch((scratch): void => {
        observeRequirements(
          {
            sample: {
              scene,
              camera,
              width: 600,
              height: 600,
              mode: "delivery",
              time: { filmTime: 0 },
              auditRaster: { renderer, factor: 1 },
            },
            targets: subjects.map((target: THREE.Mesh, i: number) => ({
              path: `opaque-${i}`,
              target,
              maxOcclusionRatio: 0.9,
            })),
          },
          { renderer, scratch },
        );
        // Each of the 2 subjects must render its own whole-scene window when a translucent mesh exists.
        assert.equal(stats.wholeDraws, 2);
      });
    } finally {
      boxGeo.dispose();
      glass.geometry.dispose();
      opaqueMat.dispose();
      glassMat.dispose();
    }
  });

  test("counts actual whole draws and readbacks through observePlaced for equal final windows, refined windows and translucent scenes", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 1, 0.1, 100);
    const largeGeo: THREE.BoxGeometry = new THREE.BoxGeometry(2.0, 2.0, 0.2);
    const smallGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.5, 0.5, 0.2);
    const opaqueMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const glassMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.5,
    });
    try {
      // 1. Equal final opaque windows: 2 subjects share 1 whole draw + 1 whole readback (3 total readbacks).
      {
        const scene: THREE.Scene = new THREE.Scene();
        const left: THREE.Mesh = new THREE.Mesh(largeGeo, opaqueMat);
        left.name = "left";
        left.position.set(-2.5, 0, -5);
        const right: THREE.Mesh = new THREE.Mesh(largeGeo, opaqueMat);
        right.name = "right";
        right.position.set(2.5, 0, -5);
        scene.add(left, right);
        scene.updateMatrixWorld(true);
        const { renderer, stats } = createFakeOutlineRenderer();
        const observed = AutoMovieRenderInspectionCamera.observePlaced({
          sample: {
            scene,
            camera,
            width: 600,
            height: 600,
            mode: "delivery",
            time: { filmTime: 0 },
            auditRaster: { renderer, factor: 1 },
          },
          targets: [
            { path: "left", target: left, maxOcclusionRatio: 0.9 },
            { path: "right", target: right, maxOcclusionRatio: 0.9 },
          ],
        });
        assert.equal(
          observed.coverage.filter((row) => row.check === "camera-occlusion" && row.success).length,
          2,
        );
        assert.equal(stats.isolatedDraws, 2);
        assert.equal(stats.wholeDraws, 1);
        assert.equal(stats.readbacks, 3);
      }

      // 2. One refined window beside an unrefined window: refined subject draws its own whole pass and readback.
      {
        const scene: THREE.Scene = new THREE.Scene();
        const large: THREE.Mesh = new THREE.Mesh(largeGeo, opaqueMat);
        large.name = "large";
        large.position.set(-2.5, 0, -5);
        const small: THREE.Mesh = new THREE.Mesh(smallGeo, opaqueMat);
        small.name = "small";
        small.position.set(2.5, 0, -5);
        scene.add(large, small);
        scene.updateMatrixWorld(true);
        const { renderer, stats } = createFakeOutlineRenderer();
        const observed = AutoMovieRenderInspectionCamera.observePlaced({
          sample: {
            scene,
            camera,
            width: 600,
            height: 600,
            mode: "delivery",
            time: { filmTime: 0 },
            auditRaster: { renderer, factor: 1 },
          },
          targets: [
            { path: "large", target: large, maxOcclusionRatio: 0.9 },
            { path: "small", target: small, maxOcclusionRatio: 0.9 },
          ],
        });
        assert.equal(
          observed.coverage.filter((row) => row.check === "camera-occlusion" && row.success).length,
          2,
        );
        assert.equal(stats.isolatedDraws, 3);
        assert.equal(stats.wholeDraws, 2);
        assert.equal(stats.readbacks, 5);
      }

      // 3. Translucent scene: bypasses shared whole union (2 whole draws, 4 total readbacks).
      {
        const scene: THREE.Scene = new THREE.Scene();
        const left: THREE.Mesh = new THREE.Mesh(largeGeo, opaqueMat);
        left.name = "left";
        left.position.set(-2.5, 0, -5);
        const right: THREE.Mesh = new THREE.Mesh(largeGeo, opaqueMat);
        right.name = "right";
        right.position.set(2.5, 0, -5);
        const glass: THREE.Mesh = new THREE.Mesh(smallGeo, glassMat);
        glass.name = "glass";
        glass.position.set(0, 0, -2);
        scene.add(left, right, glass);
        scene.updateMatrixWorld(true);
        const { renderer, stats } = createFakeOutlineRenderer();
        AutoMovieRenderInspectionCamera.observePlaced({
          sample: {
            scene,
            camera,
            width: 600,
            height: 600,
            mode: "delivery",
            time: { filmTime: 0 },
            auditRaster: { renderer, factor: 1 },
          },
          targets: [
            { path: "left", target: left, maxOcclusionRatio: 0.9 },
            { path: "right", target: right, maxOcclusionRatio: 0.9 },
          ],
        });
        assert.equal(stats.isolatedDraws, 2);
        assert.equal(stats.wholeDraws, 2);
        assert.equal(stats.readbacks, 4);
      }
    } finally {
      largeGeo.dispose();
      smallGeo.dispose();
      opaqueMat.dispose();
      glassMat.dispose();
    }
  });
});

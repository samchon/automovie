import {
  AutoMovieGeometryMath,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import * as THREE from "three";

import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IImageProxy } from "./IImageProxy";
import { planImageProxy } from "./planImageProxy";

const CANONICAL_MAX_ROTATION_DEGREES: number =
  AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;

/**
 * Prepare a cost-bounded baked image proxy owner for an existing scene object
 * (#8764).
 *
 * - Runs `planImageProxy` first; unprofitable or one-use sources allocate zero
 *   atlas bytes and perform zero bakes.
 * - Requires a genuine source-derived RGBA bake (`bakePixels`) with exact
 *   expected byte length (`width * height * 4`); never substitutes synthetic
 *   fill pixels. Missing or malformed bake output retains the exact original.
 * - Tracks `original.parent` dynamically on every admitted draw so later
 *   mounting or reparenting preserves parent transforms and effective
 *   visibility, and never hides `original` unless `proxyMesh` is mounted in
 *   the same parent and visible.
 * - Immediately releases atlas bytes on source, material or lighting edits via
 *   `invalidate(digests)` and on `dispose()`.
 */
export function prepareImageProxy(
  props: IImageProxy.IPrepareProps,
): IImageProxy {
  const { source, atlas, original, bakePixels } = props;
  const plan: IImageProxy.IPlan = planImageProxy(props);
  let valid: boolean = plan.admitted;
  let disposed: boolean = false;
  let bakeCount: number = 0;
  let proxyDraws: number = 0;
  let fallbackDraws: number = 0;
  let retainedBytes: number = 0;
  let peakBytes: number = 0;
  let uploadBytes: number = 0;
  let bakedDigests: IImageProxy.IDigests = {
    sourceDigest: source.sourceDigest,
    materialDigest: source.materialDigest,
    lightingDigest: source.lightingDigest,
  };
  const referenceQuat: THREE.Quaternion | null =
    plan.referenceDirection !== null && plan.referenceUp !== null
      ? frameQuaternion(plan.referenceDirection, plan.referenceUp)
      : null;
  let lastViewQuat: THREE.Quaternion | null = referenceQuat;

  let proxyGeometry: THREE.PlaneGeometry | null = null;
  let proxyMaterial: THREE.MeshBasicMaterial | null = null;
  let atlasTexture: THREE.DataTexture | null = null;
  let proxyMesh: THREE.Mesh | null = null;

  if (plan.admitted) {
    const diameter: number = Math.max(0.01, source.bounds.radius * 2);
    proxyGeometry = new THREE.PlaneGeometry(diameter, diameter);
    proxyMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.5,
      depthWrite: true,
    });
    proxyMesh = new THREE.Mesh(proxyGeometry, proxyMaterial);
    proxyMesh.name = `${source.id}:image-proxy`;
    proxyMesh.visible = false;
    proxyMesh.castShadow = false;
    proxyMesh.receiveShadow = false;
  }

  function releaseAtlas(): void {
    if (atlasTexture !== null) {
      atlasTexture.dispose();
      atlasTexture = null;
    }
    if (proxyMaterial !== null) {
      proxyMaterial.map = null;
      proxyMaterial.needsUpdate = true;
    }
    retainedBytes = 0;
  }

  function ensureBaked(): boolean {
    if (atlasTexture !== null) return true;
    if (proxyMaterial === null || bakePixels === undefined) return false;
    const bytesPerPixel: number = atlas.bytesPerPixel ?? 4;
    if (bytesPerPixel !== 4) return false;
    const expectedBytes: number = atlas.width * atlas.height * bytesPerPixel;
    if (!(expectedBytes > 0) || !Number.isFinite(expectedBytes)) return false;

    let pixels: Uint8Array;
    try {
      pixels = bakePixels(atlas.width, atlas.height);
    } catch {
      return false;
    }
    if (!(pixels instanceof Uint8Array) || pixels.byteLength !== expectedBytes)
      return false;

    atlasTexture = new THREE.DataTexture(
      pixels,
      atlas.width,
      atlas.height,
      THREE.RGBAFormat,
    );
    atlasTexture.needsUpdate = true;
    proxyMaterial.map = atlasTexture;
    proxyMaterial.needsUpdate = true;
    ++bakeCount;
    retainedBytes = pixels.byteLength;
    uploadBytes += pixels.byteLength;
    if (retainedBytes > peakBytes) peakBytes = retainedBytes;
    return true;
  }

  function isEffectivelyVisible(node: THREE.Object3D): boolean {
    let cursor: THREE.Object3D | null = node;
    while (cursor !== null) {
      if (!cursor.visible) return false;
      cursor = cursor.parent;
    }
    return true;
  }

  function syncProxyMount(
    centerWorld: THREE.Vector3,
    dirWorld: { readonly x: number; readonly y: number; readonly z: number },
    upWorld: { readonly x: number; readonly y: number; readonly z: number },
  ): boolean {
    if (proxyMesh === null) return false;
    const parent: THREE.Object3D | null = original.parent;
    if (parent === null) return false;
    if (proxyMesh.parent !== parent) {
      proxyMesh.removeFromParent();
      parent.add(proxyMesh);
    }
    // Preserve manual original.matrix (never overwrite matrixAutoUpdate=false),
    // preserve layer membership, and orient the billboard quad normal (+Z)
    // directly toward the view direction with reference up so side views (+X)
    // are never edge-on.
    proxyMesh.layers.mask = original.layers.mask;
    updateWorldPlacement(parent);
    const parentInverse: THREE.Matrix4 = new THREE.Matrix4()
      .copy(parent.matrixWorld)
      .invert();

    const zAxis: THREE.Vector3 = new THREE.Vector3(
      dirWorld.x,
      dirWorld.y,
      dirWorld.z,
    ).normalize();
    const yAxis: THREE.Vector3 = new THREE.Vector3(
      upWorld.x,
      upWorld.y,
      upWorld.z,
    ).normalize();
    const xAxis: THREE.Vector3 = new THREE.Vector3()
      .crossVectors(yAxis, zAxis)
      .normalize();
    yAxis.crossVectors(zAxis, xAxis).normalize();

    const worldScale: number = conservativeLinearScale(original.matrixWorld);
    const basisWorld: THREE.Matrix4 = new THREE.Matrix4().makeBasis(
      xAxis.multiplyScalar(worldScale),
      yAxis.multiplyScalar(worldScale),
      zAxis.multiplyScalar(worldScale),
    );
    basisWorld.setPosition(centerWorld);

    const localMatrix: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
      parentInverse,
      basisWorld,
    );
    localMatrix.decompose(
      proxyMesh.position,
      proxyMesh.quaternion,
      proxyMesh.scale,
    );
    return true;
  }

  const handle: IImageProxy = {
    id: source.id,
    original,
    get proxyMesh(): THREE.Mesh | null {
      return proxyMesh;
    },
    plan,
    admitted: plan.admitted,
    get valid(): boolean {
      return valid && !disposed;
    },
    get bakeCount(): number {
      return bakeCount;
    },
    get proxyDraws(): number {
      return proxyDraws;
    },
    get fallbackDraws(): number {
      return fallbackDraws;
    },
    get retainedBytes(): number {
      return retainedBytes;
    },
    get peakBytes(): number {
      return peakBytes;
    },
    get uploadBytes(): number {
      return uploadBytes;
    },
    evaluateForView(
      camera: THREE.Camera,
      pass: IImageProxy.PassKind,
    ): IImageProxy.IRuntimeDecision {
      if (disposed || !plan.admitted || !valid || proxyMesh === null) {
        ++fallbackDraws;
        return { useProxy: false, reason: "proxy-unavailable" };
      }
      if (pass !== "beauty") {
        ++fallbackDraws;
        return { useProxy: false, reason: `exact-pass:${pass}` };
      }
      if (camera instanceof PanoramaCamera) {
        ++fallbackDraws;
        return { useProxy: false, reason: "unsupported-panorama" };
      }
      if (
        plan.referenceDirection === null ||
        plan.referenceDistance === null ||
        plan.referenceUp === null ||
        plan.referenceProjection === null ||
        referenceQuat === null
      ) {
        ++fallbackDraws;
        return { useProxy: false, reason: "missing-reference" };
      }
      const liveProjection: "perspective" | "orthographic" | null =
        detectProjectionKind(camera);
      if (
        liveProjection === null ||
        liveProjection !== plan.referenceProjection
      ) {
        ++fallbackDraws;
        return { useProxy: false, reason: "projection-mismatch" };
      }
      if (original.parent === null || !isEffectivelyVisible(original)) {
        ++fallbackDraws;
        return { useProxy: false, reason: "original-unmounted-or-hidden" };
      }

      updateWorldPlacement(original);
      updateWorldPlacement(camera);
      const centerWorld: THREE.Vector3 = source.bounds.center
        .clone()
        .applyMatrix4(original.matrixWorld);
      const cameraWorld: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
        camera.matrixWorld,
      );
      const offset: THREE.Vector3 = cameraWorld.sub(centerWorld);
      const distance: number = AutoMovieGeometryMath.hypot(
        offset.x,
        offset.y,
        offset.z,
      );
      if (!(distance > source.bounds.radius) || !Number.isFinite(distance)) {
        ++fallbackDraws;
        return { useProxy: false, reason: "camera-inside-bounds" };
      }
      const dir = {
        x: offset.x / distance,
        y: offset.y / distance,
        z: offset.z / distance,
      };

      const camUpVec: THREE.Vector3 = new THREE.Vector3(0, 1, 0).applyQuaternion(
        new THREE.Quaternion().setFromRotationMatrix(camera.matrixWorld),
      );
      const upDot: number =
        camUpVec.x * dir.x + camUpVec.y * dir.y + camUpVec.z * dir.z;
      const projUpX: number = camUpVec.x - upDot * dir.x;
      const projUpY: number = camUpVec.y - upDot * dir.y;
      const projUpZ: number = camUpVec.z - upDot * dir.z;
      const projUpLen: number = AutoMovieGeometryMath.hypot(
        projUpX,
        projUpY,
        projUpZ,
      );
      if (!(projUpLen > 0) || !Number.isFinite(projUpLen)) {
        ++fallbackDraws;
        return { useProxy: false, reason: "degenerate-roll-frame" };
      }
      const projectedUp = {
        x: projUpX / projUpLen,
        y: projUpY / projUpLen,
        z: projUpZ / projUpLen,
      };
      const effectiveMaxRotDeg: number = Math.min(
        CANONICAL_MAX_ROTATION_DEGREES,
        atlas.maxParallaxAngleDegrees,
        atlas.maxRollDegrees ?? CANONICAL_MAX_ROTATION_DEGREES,
      );
      const liveQuat: THREE.Quaternion = frameQuaternion(dir, projectedUp);
      if (
        !AutoMovieGeometryTolerance.withinRotation(
          liveQuat,
          referenceQuat,
          effectiveMaxRotDeg,
        )
      ) {
        ++fallbackDraws;
        return { useProxy: false, reason: "orientation-or-parallax-exceeded" };
      }

      const scaleRatio: number = Math.max(
        distance / plan.referenceDistance,
        plan.referenceDistance / distance,
      );
      const radius: number = Math.max(0, source.bounds.radius);
      const d0Front: number = plan.referenceDistance - radius;
      const dFront: number = distance - radius;
      const radialParallax: number =
        radius <= 0
          ? 0
          : d0Front <= 0 || dFront <= 0
            ? Infinity
            : Math.max(
                Math.abs(
                  (plan.referenceDistance / distance) * (dFront / d0Front) - 1,
                ),
                Math.abs(
                  (plan.referenceDistance / distance) *
                    ((distance + radius) / (plan.referenceDistance + radius)) -
                    1,
                ),
              );
      const maxRadialParallaxRatio: number =
        atlas.maxRadialParallaxRatio ?? 0.005;
      if (
        scaleRatio > atlas.maxScaleRatio ||
        radialParallax > maxRadialParallaxRatio
      ) {
        ++fallbackDraws;
        return {
          useProxy: false,
          reason: "depth-scale-or-radial-parallax-exceeded",
        };
      }

      const maxStepDeg: number = Math.min(
        effectiveMaxRotDeg,
        atlas.maxTemporalAngleStepDegrees ?? effectiveMaxRotDeg,
      );
      if (
        lastViewQuat !== null &&
        !(
          AutoMovieGeometryTolerance.rotationErrorDegrees(
            lastViewQuat,
            liveQuat,
          ) <= maxStepDeg
        )
      ) {
        ++fallbackDraws;
        return { useProxy: false, reason: "temporal-continuity-exceeded" };
      }

      if (!ensureBaked()) {
        ++fallbackDraws;
        return { useProxy: false, reason: "missing-or-invalid-bake" };
      }
      if (!syncProxyMount(centerWorld, dir, projectedUp)) {
        ++fallbackDraws;
        return { useProxy: false, reason: "proxy-mount-unavailable" };
      }

      lastViewQuat = liveQuat;
      ++proxyDraws;
      return { useProxy: true, reason: "admitted" };
    },
    invalidate(digests: IImageProxy.IDigests): boolean {
      const changed: boolean =
        digests.sourceDigest !== bakedDigests.sourceDigest ||
        digests.materialDigest !== bakedDigests.materialDigest ||
        digests.lightingDigest !== bakedDigests.lightingDigest;
      if (changed) {
        valid = false;
        bakedDigests = { ...digests };
        releaseAtlas();
      }
      return changed;
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      valid = false;
      if (original.userData.automovieImageProxy === handle)
        delete original.userData.automovieImageProxy;
      releaseAtlas();
      if (proxyMesh !== null) {
        proxyMesh.removeFromParent();
        proxyMesh = null;
      }
      if (proxyGeometry !== null) {
        proxyGeometry.dispose();
        proxyGeometry = null;
      }
      if (proxyMaterial !== null) {
        proxyMaterial.dispose();
        proxyMaterial = null;
      }
    },
  };

  if (plan.admitted) original.userData.automovieImageProxy = handle;
  return handle;
}

function conservativeLinearScale(matrix: THREE.Matrix4): number {
  const e = matrix.elements;
  const sx: number = AutoMovieGeometryMath.hypot(e[0]!, e[1]!, e[2]!);
  const sy: number = AutoMovieGeometryMath.hypot(e[4]!, e[5]!, e[6]!);
  const sz: number = AutoMovieGeometryMath.hypot(e[8]!, e[9]!, e[10]!);
  const max: number = Math.max(sx, sy, sz);
  return Number.isFinite(max) && max > 0 ? max : 1;
}

function detectProjectionKind(
  camera: THREE.Camera,
): "perspective" | "orthographic" | null {
  const m = camera.projectionMatrix.elements;
  if (m[11] === -1 && m[15] === 0) return "perspective";
  if (m[11] === 0 && m[15] === 1) return "orthographic";
  return null;
}

function frameQuaternion(
  dir: { readonly x: number; readonly y: number; readonly z: number },
  up: { readonly x: number; readonly y: number; readonly z: number },
): THREE.Quaternion {
  const zAxis: THREE.Vector3 = new THREE.Vector3(dir.x, dir.y, dir.z).normalize();
  const yAxis: THREE.Vector3 = new THREE.Vector3(up.x, up.y, up.z).normalize();
  const xAxis: THREE.Vector3 = new THREE.Vector3()
    .crossVectors(yAxis, zAxis)
    .normalize();
  yAxis.crossVectors(zAxis, xAxis).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis),
  );
}

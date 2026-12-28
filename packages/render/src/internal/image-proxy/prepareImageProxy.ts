import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IImageProxy } from "./IImageProxy";
import { planImageProxy } from "./planImageProxy";

const RAD_TO_DEG: number = 180 / Math.PI;
const CANONICAL_MAX_ROLL_DEGREES: number = 0.5;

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
  let lastViewDir: { readonly x: number; readonly y: number; readonly z: number } | null =
    plan.referenceDirection;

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

  function syncProxyMount(): boolean {
    if (proxyMesh === null) return false;
    const parent: THREE.Object3D | null = original.parent;
    if (parent === null) return false;
    if (proxyMesh.parent !== parent) {
      proxyMesh.removeFromParent();
      parent.add(proxyMesh);
    }
    // Place proxy in original.parent's local space so reparenting and moving
    // parent transforms apply identically to the proxy quad.
    original.updateMatrix();
    proxyMesh.position.copy(source.bounds.center).applyMatrix4(original.matrix);
    proxyMesh.quaternion.copy(original.quaternion);
    proxyMesh.scale.copy(original.scale);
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
        plan.referenceUp === null
      ) {
        ++fallbackDraws;
        return { useProxy: false, reason: "missing-reference" };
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

      const angleDeg: number = angleBetweenDegrees(plan.referenceDirection, dir);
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
      const rollDeg: number = angleBetweenDegrees(plan.referenceUp, {
        x: projUpX / projUpLen,
        y: projUpY / projUpLen,
        z: projUpZ / projUpLen,
      });
      const maxRollDeg: number = Math.min(
        CANONICAL_MAX_ROLL_DEGREES,
        atlas.maxRollDegrees ?? CANONICAL_MAX_ROLL_DEGREES,
      );
      if (angleDeg > atlas.maxParallaxAngleDegrees || rollDeg > maxRollDeg) {
        ++fallbackDraws;
        return { useProxy: false, reason: "parallax-or-roll-exceeded" };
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

      const maxStepDeg: number =
        atlas.maxTemporalAngleStepDegrees ?? atlas.maxParallaxAngleDegrees;
      if (
        lastViewDir !== null &&
        angleBetweenDegrees(lastViewDir, dir) > maxStepDeg
      ) {
        ++fallbackDraws;
        return { useProxy: false, reason: "temporal-continuity-exceeded" };
      }

      if (!ensureBaked()) {
        ++fallbackDraws;
        return { useProxy: false, reason: "missing-or-invalid-bake" };
      }
      if (!syncProxyMount()) {
        ++fallbackDraws;
        return { useProxy: false, reason: "proxy-mount-unavailable" };
      }

      lastViewDir = dir;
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

function angleBetweenDegrees(
  a: { readonly x: number; readonly y: number; readonly z: number },
  b: { readonly x: number; readonly y: number; readonly z: number },
): number {
  const dot: number = Math.max(
    -1,
    Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z),
  );
  return AutoMovieGeometryMath.acos(dot) * RAD_TO_DEG;
}

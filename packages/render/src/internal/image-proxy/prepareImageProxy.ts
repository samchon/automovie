import {
  AutoMovieGeometryMath,
  AutoMovieGeometryProxySource,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import * as THREE from "three";

import type { ICertifiedModelLod } from "../model-lod/ICertifiedModelLod";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IImageProxy } from "./IImageProxy";
import { planImageProxy } from "./planImageProxy";

const CANONICAL_MAX_ROTATION_DEGREES: number =
  AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;
const TRANSFORM_UNIFORM_TOLERANCE: number = 1e-4;
/** Half a pixel, as for the detail tiers of `selectCertifiedModelLod`. */
const MAX_PIXEL_ERROR: number = 0.5;

/**
 * Prepare a cost-bounded baked image proxy owner for an existing scene object
 * (#8764).
 *
 * - Runs `planImageProxy` first; unprofitable or one-use sources allocate zero
 *   atlas bytes and perform zero bakes.
 * - Requires a genuine source-derived RGBA bake (`bakePixels`) with exact
 *   expected byte length (`width * height * 4`); never substitutes synthetic
 *   fill pixels. Missing or malformed bake output retains the exact original.
 * - Evaluates view direction, camera up and scaled bounds in `original`'s local
 *   frame (using the orthographic optical axis for orthographic cameras and the
 *   eye-to-center ray for perspective cameras), rejecting object rotation,
 *   world-scaled radius entry, anisotropic scale/shear/mirrors, orthographic
 *   in-place yaw, projection switches, active shadow-caster passes and panorama
 *   face draws.
 * - Holds every point to half a pixel of the drawn picture through
 *   `AutoMovieGeometryProxySource.certifyView`, and refuses an atlas whose texel
 *   would cover more than a pixel. Without a viewport a texel counts as a pixel.
 * - Refuses a view in which another surface may reach into the ball that holds the
 *   object and its picture, because the picture has the depth of one plane.
 * - Tracks `original.parent` dynamically on every admitted draw without
 *   mutating `original.matrix` when `matrixAutoUpdate === false`, preserves
 *   `original.layers`, and orients the billboard quad normal toward the view.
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
  let bakedSceneLightingDigest: string | null = null;
  const referenceQuat: THREE.Quaternion | null =
    plan.referenceDirection !== null && plan.referenceUp !== null
      ? frameQuaternion(plan.referenceDirection, plan.referenceUp)
      : null;
  let lastViewQuat: THREE.Quaternion | null = referenceQuat;

  let proxyGeometry: THREE.PlaneGeometry | null = null;
  let proxyMaterial: THREE.MeshBasicMaterial | null = null;
  let atlasTexture: THREE.DataTexture | null = null;
  let proxyMesh: THREE.Mesh | null = null;

  if (plan.admitted && source.bounds.radius > 0) {
    // Match the exact positive 2 * R bounds diameter (never clamp small bounds up to a larger quad).
    const diameter: number = source.bounds.radius * 2;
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
    bakedSceneLightingDigest = null;
  }

  function ensureBaked(): boolean {
    if (atlasTexture !== null) return true;
    if (proxyMaterial === null || bakePixels === undefined) return false;
    const bytesPerPixel: number = atlas.bytesPerPixel ?? 4;
    if (bytesPerPixel !== 4) return false;
    const expectedBytes: number = atlas.width * atlas.height * bytesPerPixel;
    // Guard against non-positive or overflowed atlas byte count before allocation.
    if (expectedBytes <= 0 || expectedBytes === Infinity) return false;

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
    if (atlas.colorSpace === THREE.SRGBColorSpace)
      atlasTexture.colorSpace = THREE.SRGBColorSpace;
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

  function castsShadowInSubtree(node: THREE.Object3D): boolean {
    let casts: boolean = false;
    node.traverseVisible((child: THREE.Object3D): void => {
      if (child.castShadow) casts = true;
    });
    return casts;
  }

  function syncProxyMount(
    centerWorld: THREE.Vector3,
    dirWorld: { readonly x: number; readonly y: number; readonly z: number },
    upWorld: { readonly x: number; readonly y: number; readonly z: number },
    uniformScale: number,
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
    // toward the view direction with camera up so side views (+X) are never edge-on.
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

    const basisWorld: THREE.Matrix4 = new THREE.Matrix4().makeBasis(
      xAxis.multiplyScalar(uniformScale),
      yAxis.multiplyScalar(uniformScale),
      zAxis.multiplyScalar(uniformScale),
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
    // A frame whose matrices are already frozen does not place the quad again.
    updateWorldPlacement(proxyMesh);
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
      options?: {
        readonly shadowsActive?: boolean;
        readonly panorama?: boolean;
        readonly sceneLightingDigest?: string;
        readonly viewport?: ICertifiedModelLod.IViewport | null;
        readonly reached?: (
          original: THREE.Object3D,
          center: THREE.Vector3,
          radius: number,
        ) => boolean;
      },
    ): IImageProxy.IRuntimeDecision {
      if (disposed || !plan.admitted || !valid || proxyMesh === null) {
        ++fallbackDraws;
        return { useProxy: false, reason: "proxy-unavailable" };
      }
      if (
        options?.sceneLightingDigest !== undefined &&
        bakedSceneLightingDigest !== null &&
        options.sceneLightingDigest !== bakedSceneLightingDigest
      ) {
        handle.invalidate({
          ...bakedDigests,
          lightingDigest: `${bakedDigests.lightingDigest}|scene:${options.sceneLightingDigest}`,
        });
        ++fallbackDraws;
        return { useProxy: false, reason: "scene-lighting-changed" };
      }
      if (pass !== "beauty") {
        ++fallbackDraws;
        return { useProxy: false, reason: `exact-pass:${pass}` };
      }
      if (options?.panorama === true || camera instanceof PanoramaCamera) {
        ++fallbackDraws;
        return { useProxy: false, reason: "unsupported-panorama" };
      }
      // WebGLRenderer renders shadow maps inside the beauty render call while
      // original is hidden; retain exact original whenever it casts shadows.
      if (options?.shadowsActive === true && castsShadowInSubtree(original)) {
        ++fallbackDraws;
        return { useProxy: false, reason: "exact-pass:shadow-caster" };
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

      // Extract rigid similarity transform (uniform positive scale + orthonormal
      // rotation) of original.matrixWorld; reject anisotropic scale, shear or mirrors.
      const similarity = extractUniformSimilarity(original.matrixWorld);
      if (similarity === null) {
        ++fallbackDraws;
        return { useProxy: false, reason: "unsupported-object-transform" };
      }

      const centerWorld: THREE.Vector3 = source.bounds.center
        .clone()
        .applyMatrix4(original.matrixWorld);
      const cameraWorld: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
        camera.matrixWorld,
      );
      const offset: THREE.Vector3 = cameraWorld.sub(centerWorld);
      const worldDistance: number = AutoMovieGeometryMath.hypot(
        offset.x,
        offset.y,
        offset.z,
      );
      const worldRadius: number = source.bounds.radius * similarity.scale;
      // Guard against overflow in hypot distance before normalizing view ray.
      if (worldDistance <= worldRadius || worldDistance === Infinity) {
        ++fallbackDraws;
        return { useProxy: false, reason: "camera-inside-world-bounds" };
      }

      const camQuat: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(
        camera.matrixWorld,
      );
      // Orthographic rays follow the camera's own optical axis (+Z camera column),
      // so an in-place orthographic yaw rotates rays even when eye-to-center stays fixed.
      let worldDirVec: THREE.Vector3;
      if (liveProjection === "orthographic") {
        worldDirVec = new THREE.Vector3(0, 0, 1).applyQuaternion(camQuat).normalize();
      } else {
        worldDirVec = new THREE.Vector3(
          offset.x / worldDistance,
          offset.y / worldDistance,
          offset.z / worldDistance,
        );
      }

      const camUpVec: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
        .applyQuaternion(camQuat)
        .normalize();
      const upDot: number = camUpVec.dot(worldDirVec);
      const worldUpVec: THREE.Vector3 = camUpVec
        .clone()
        .addScaledVector(worldDirVec, -upDot);
      const worldUpLen: number = worldUpVec.length();
      // Guard against zero or overflowed projected up length before normalization.
      if (worldUpLen <= 0 || worldUpLen === Infinity) {
        ++fallbackDraws;
        return { useProxy: false, reason: "degenerate-roll-frame" };
      }
      worldUpVec.divideScalar(worldUpLen);

      // Transform view direction and up vector into original's local object frame
      // so rotating original about its bounds center is detected immediately.
      const invObjQuat: THREE.Quaternion = similarity.rotation.clone().invert();
      const localDirVec: THREE.Vector3 = worldDirVec
        .clone()
        .applyQuaternion(invObjQuat)
        .normalize();
      const localUpVec: THREE.Vector3 = worldUpVec
        .clone()
        .applyQuaternion(invObjQuat)
        .normalize();

      const effectiveMaxRotDeg: number = Math.min(
        CANONICAL_MAX_ROTATION_DEGREES,
        atlas.maxParallaxAngleDegrees,
        atlas.maxRollDegrees ?? CANONICAL_MAX_ROTATION_DEGREES,
      );
      // Scale-aware effective distance catches object scaling (e.g. 10x) even at
      // fixed camera distance.
      const effectiveDistance: number = worldDistance / similarity.scale;
      const focal: IFocal | null = measureFocal({
        camera,
        camQuat,
        viewport: options?.viewport ?? null,
        atlas,
        radius: source.bounds.radius,
        referenceDistance: plan.referenceDistance,
        distance: effectiveDistance,
        scale: similarity.scale,
        direction: worldDirVec,
        projection: liveProjection,
      });
      if (focal === null) {
        ++fallbackDraws;
        return { useProxy: false, reason: "unsupported-view" };
      }
      const spread: number =
        (2 * source.bounds.radius) /
        (liveProjection === "perspective" ? effectiveDistance : 1);
      const resolved: boolean =
        focal.viewport === null ||
        (focal.x * spread <= atlas.width && focal.y * spread <= atlas.height);
      if (!resolved) {
        ++fallbackDraws;
        return { useProxy: false, reason: "atlas-resolution-exceeded" };
      }
      // The plane of the picture leaves the sphere where a ray only grazes it. This ball
      // holds the plane there as well as every point of the sphere.
      const ratio: number = worldRadius / worldDistance;
      const depthRadius: number =
        liveProjection === "perspective"
          ? worldRadius / Math.sqrt(1 - ratio * ratio)
          : worldRadius;
      // An edit or another light has already released the atlas above.
      const certification: AutoMovieGeometryProxySource.ICertification =
        AutoMovieGeometryProxySource.certifyView(
          {
            eligible: plan.admitted,
            digest: source.sourceDigest,
            bounds: { sphere: source.bounds },
          },
          {
            pass,
            bakedProjection: plan.referenceProjection,
            projection: liveProjection,
            focalLengthX: focal.x,
            focalLengthY: focal.y,
            bakedDepth: plan.referenceDistance - source.bounds.radius,
            minDepth: effectiveDistance - source.bounds.radius,
            bakedDirection: plan.referenceDirection,
            bakedUp: plan.referenceUp,
            viewDirection: localDirVec,
            viewUp: localUpVec,
            bakedSourceDigest: bakedDigests.sourceDigest,
            bakedLightingDigest: bakedDigests.lightingDigest,
            lightingDigest: bakedDigests.lightingDigest,
            maxAngleDegrees: effectiveMaxRotDeg,
            maxParallaxPixels: MAX_PIXEL_ERROR,
            alphaUncertain:
              options?.reached?.(original, centerWorld, depthRadius) ?? false,
          },
        );
      if (!certification.certified) {
        ++fallbackDraws;
        return {
          useProxy: false,
          reason:
            certification.reason === "alpha_uncertain"
              ? "depth-shared-with-another-surface"
              : "orientation-or-parallax-exceeded",
        };
      }

      const scaleRatio: number = Math.max(
        effectiveDistance / plan.referenceDistance,
        plan.referenceDistance / effectiveDistance,
      );
      const localRadius: number = Math.max(0, source.bounds.radius);
      const d0Front: number = plan.referenceDistance - localRadius;
      const dFront: number = effectiveDistance - localRadius;
      const radialParallax: number =
        localRadius <= 0
          ? 0
          : d0Front <= 0 || dFront <= 0
            ? Infinity
            : Math.max(
                Math.abs(
                  (plan.referenceDistance / effectiveDistance) *
                    (dFront / d0Front) -
                    1,
                ),
                Math.abs(
                  (plan.referenceDistance / effectiveDistance) *
                    ((effectiveDistance + localRadius) /
                      (plan.referenceDistance + localRadius)) -
                    1,
                ),
              );
      const maxRadialParallaxRatio: number =
        atlas.maxRadialParallaxRatio ??
        AutoMovieGeometryTolerance.POLICY.maxRelativeSize;
      const withinDepthAndParallax: boolean =
        scaleRatio <= atlas.maxScaleRatio &&
        radialParallax <= maxRadialParallaxRatio;
      if (!withinDepthAndParallax) {
        ++fallbackDraws;
        return {
          useProxy: false,
          reason: "depth-scale-or-radial-parallax-exceeded",
        };
      }

      const liveQuat: THREE.Quaternion = frameQuaternion(
        localDirVec,
        localUpVec,
      );
      const maxStepDeg: number = Math.min(
        effectiveMaxRotDeg,
        atlas.maxTemporalAngleStepDegrees ?? effectiveMaxRotDeg,
      );
      const stepWithinLimit: boolean =
        lastViewQuat === null ||
        AutoMovieGeometryTolerance.rotationErrorDegrees(
          lastViewQuat,
          liveQuat,
        ) <= maxStepDeg;
      if (!stepWithinLimit) {
        ++fallbackDraws;
        return { useProxy: false, reason: "temporal-continuity-exceeded" };
      }

      if (!ensureBaked()) {
        ++fallbackDraws;
        return { useProxy: false, reason: "missing-or-invalid-bake" };
      }
      if (!syncProxyMount(centerWorld, worldDirVec, worldUpVec, similarity.scale)) {
        ++fallbackDraws;
        return { useProxy: false, reason: "proxy-mount-unavailable" };
      }

      if (
        options?.sceneLightingDigest !== undefined &&
        bakedSceneLightingDigest === null
      ) {
        bakedSceneLightingDigest = options.sceneLightingDigest;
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

function detectProjectionKind(
  camera: THREE.Camera,
): "perspective" | "orthographic" | null {
  const m = camera.projectionMatrix.elements;
  if (m[11] === -1 && m[15] === 0) return "perspective";
  if (m[11] === 0 && m[15] === 1) return "orthographic";
  return null;
}

/** Focal lengths in pixels, for coordinates of the object. */
interface IFocal {
  readonly x: number;
  readonly y: number;
  /** Null where a texel of the atlas stands for the unknown pixel. */
  readonly viewport: ICertifiedModelLod.IViewport | null;
}

/**
 * Measure how many pixels one unit across the line of sight covers at unit depth.
 *
 * A perspective picture stretches toward its border by at most the inverse square of the
 * cosine between its axis and the farthest ray to the bounds. Null where such a ray does
 * not reach the picture plane.
 */
function measureFocal(props: {
  readonly camera: THREE.Camera;
  readonly camQuat: THREE.Quaternion;
  readonly viewport: ICertifiedModelLod.IViewport | null;
  readonly atlas: IImageProxy.IAtlasSpec;
  readonly radius: number;
  readonly referenceDistance: number;
  readonly distance: number;
  readonly scale: number;
  readonly direction: THREE.Vector3;
  readonly projection: "perspective" | "orthographic";
}): IFocal | null {
  const { atlas, radius, viewport } = props;
  const perspective: boolean = props.projection === "perspective";
  if (viewport === null) {
    const depth: number = perspective ? props.referenceDistance : 1;
    return {
      x: (atlas.width * depth) / (2 * radius),
      y: (atlas.height * depth) / (2 * radius),
      viewport,
    };
  }
  let stretch: number = props.scale;
  if (perspective) {
    const cosine: number = Math.max(
      -1,
      Math.min(
        1,
        new THREE.Vector3(0, 0, 1)
          .applyQuaternion(props.camQuat)
          .dot(props.direction),
      ),
    );
    const sine: number = Math.sqrt(1 - cosine * cosine);
    const half: number = Math.min(1, radius / props.distance);
    const farthest: number = cosine * Math.sqrt(1 - half * half) - sine * half;
    if (farthest <= 0) return null;
    stretch = 1 / (farthest * farthest);
  }
  const m = props.camera.projectionMatrix.elements;
  return {
    x: 0.5 * viewport.width * Math.abs(m[0]!) * stretch,
    y: 0.5 * viewport.height * Math.abs(m[5]!) * stretch,
    viewport,
  };
}

function extractUniformSimilarity(
  matrix: THREE.Matrix4,
): { readonly scale: number; readonly rotation: THREE.Quaternion } | null {
  const e = matrix.elements;
  const c0: THREE.Vector3 = new THREE.Vector3(e[0]!, e[1]!, e[2]!);
  const c1: THREE.Vector3 = new THREE.Vector3(e[4]!, e[5]!, e[6]!);
  const c2: THREE.Vector3 = new THREE.Vector3(e[8]!, e[9]!, e[10]!);
  const s0: number = AutoMovieGeometryMath.hypot(c0.x, c0.y, c0.z);
  const s1: number = AutoMovieGeometryMath.hypot(c1.x, c1.y, c1.z);
  const s2: number = AutoMovieGeometryMath.hypot(c2.x, c2.y, c2.z);
  // Guard against zero or overflowed column norms before normalizing basis columns.
  const validNorms: boolean =
    s0 > 0 &&
    s0 < Infinity &&
    s1 > 0 &&
    s1 < Infinity &&
    s2 > 0 &&
    s2 < Infinity;
  if (!validNorms) return null;

  const sMin: number = Math.min(s0, s1, s2);
  const sMax: number = Math.max(s0, s1, s2);
  if (sMax / sMin <= 1 + TRANSFORM_UNIFORM_TOLERANCE) {
    // Divide component-wise instead of multiplying by 1/s so tiny norms never overflow reciprocal.
    c0.set(c0.x / s0, c0.y / s0, c0.z / s0);
    c1.set(c1.x / s1, c1.y / s1, c1.z / s1);
    c2.set(c2.x / s2, c2.y / s2, c2.z / s2);
    const det: number = c0.clone().cross(c1).dot(c2);
    // Positive acceptance rejects reflections, shear and any overflowed/NaN basis products.
    if (
      Math.abs(c0.dot(c1)) <= TRANSFORM_UNIFORM_TOLERANCE &&
      Math.abs(c0.dot(c2)) <= TRANSFORM_UNIFORM_TOLERANCE &&
      Math.abs(c1.dot(c2)) <= TRANSFORM_UNIFORM_TOLERANCE &&
      det > 1 - TRANSFORM_UNIFORM_TOLERANCE
    ) {
      // Average via pre-divided terms so equal large scales cannot overflow (s0 + s1 + s2).
      const scale: number = s0 / 3 + s1 / 3 + s2 / 3;
      if (scale > 0 && scale < Infinity) {
        const rotMatrix: THREE.Matrix4 = new THREE.Matrix4().makeBasis(
          c0,
          c1,
          c2,
        );
        return {
          scale,
          rotation: new THREE.Quaternion().setFromRotationMatrix(rotMatrix),
        };
      }
    }
  }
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

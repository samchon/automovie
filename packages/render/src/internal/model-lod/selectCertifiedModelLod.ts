import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshReduction,
} from "@automovie/geometry";
import * as THREE from "three";

import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { ICertifiedModelLod } from "./ICertifiedModelLod";

const DEFAULT_MAX_PIXEL_ERROR: number = 0.5;
const DEFAULT_MAX_NORMAL_ANGLE_DEGREES: number = 0.5;

/**
 * Select and certify the coarsest model LOD tier proven within the requested
 * picture error bound for one camera view and pass (#8763).
 *
 * - Never calls `camera.updateProjectionMatrix()`, preserving custom cropped
 *   and shifted projections bit-for-bit.
 * - Honors moved parents via `updateWorldPlacement`, non-unit meters-to-world
 *   scaling of lengths and of normal angles, zoom-between-choices via
 *   optional `nextCamera`, shading normal limits, motion deformation margins,
 *   silhouette ownership, alpha holes, adjacent tiers and promotion budgets.
 * - Always falls back to full resolution (tier 0) whenever certification fails
 *   or a pass requires exact geometry (`structural`, `shadow`, `probe`,
 *   `reflection`, `PanoramaCamera`, or unproved viewport/depth).
 */
export function selectCertifiedModelLod(
  props: ICertifiedModelLod.ISelectProps,
): ICertifiedModelLod.ISelection {
  const {
    lod,
    mesh,
    camera,
    viewport,
    pass,
    shadowsActive,
    panorama,
    options,
    promotionBudget,
  } = props;
  const fullTier: ICertifiedModelLod.ITier = lod.tiers[0]!;
  const meshName: string = mesh.name || "unnamed-mesh";

  const fullFallback = (
    code: ICertifiedModelLod.IFinding["code"],
    reason: string,
    projectedCertificate: AutoMovieGeometryMeshReduction.IProjectedErrorCertificate | null = null,
  ): ICertifiedModelLod.ISelection => ({
    tierIndex: 0,
    geometry: fullTier.geometry,
    triangles: fullTier.triangles,
    fallbackToFull: true,
    reason,
    projectedCertificate,
    findings: [{ code, mesh: meshName, reason }],
  });

  if (lod.tiers.length <= 1) {
    return {
      tierIndex: 0,
      geometry: fullTier.geometry,
      triangles: fullTier.triangles,
      fallbackToFull: false,
      reason: "no-reduced-tiers",
      projectedCertificate: null,
      findings: [],
    };
  }

  if (
    mesh.geometry !== lod.sourceGeometry ||
    mesh instanceof THREE.SkinnedMesh ||
    (mesh.morphTargetInfluences !== undefined &&
      mesh.morphTargetInfluences.length > 0) ||
    !isSupportedLodMaterial(mesh.material)
  ) {
    return fullFallback("lod-unproved-view", "unsupported-mesh-or-material");
  }

  // WebGLRenderer renders shadow maps inside the beauty render call while scene
  // geometry is swapped; preserve exact full geometry for active shadow casters
  // and for all cube faces of a PanoramaCamera pass.
  if (
    pass !== "beauty" ||
    panorama === true ||
    camera instanceof PanoramaCamera ||
    (shadowsActive === true && mesh.castShadow) ||
    options?.requireExact === true
  ) {
    return fullFallback(
      "lod-exact-pass",
      panorama === true
        ? "exact-pass:panorama"
        : shadowsActive === true && mesh.castShadow
          ? "exact-pass:shadow-caster"
          : `exact-pass:${pass}`,
    );
  }

  if (options?.hasAlphaHoles === true) {
    return fullFallback("lod-unproved-view", "uncertified-alpha-holes");
  }

  if (
    viewport === null ||
    viewport.width <= 0 ||
    viewport.height <= 0 ||
    viewport.width === Infinity ||
    viewport.height === Infinity
  ) {
    return fullFallback("lod-unproved-view", "invalid-viewport");
  }

  updateWorldPlacement(mesh);
  const primaryView: ICameraProjectionMetrics | null = extractCameraMetrics(
    camera,
    viewport,
  );
  if (primaryView === null) {
    return fullFallback("lod-unproved-view", "unsupported-projection");
  }

  let nextView: ICameraProjectionMetrics | null = null;
  if (options?.nextCamera !== undefined) {
    if (options.nextCamera instanceof PanoramaCamera) {
      return fullFallback("lod-unproved-view", "next-camera-panorama");
    }
    nextView = extractCameraMetrics(options.nextCamera, viewport);
    if (nextView === null || nextView.projection !== primaryView.projection) {
      return fullFallback("lod-unproved-view", "next-camera-unproved");
    }
  }

  const maxPixelError: number =
    options?.maxPixelError ?? DEFAULT_MAX_PIXEL_ERROR;

  function certifyTier(
    tier: ICertifiedModelLod.ITier,
  ): AutoMovieGeometryMeshReduction.IProjectedErrorCertificate | null {
    const cert = tier.certificate;
    if (cert === null) return null;
    const toCamera1: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
      primaryView!.inverseWorld,
      mesh.matrixWorld,
    );
    const stretch1: number = upperBoundOperatorNorm(toCamera1);
    // Guard against overflow when scaling local error by matrix operator norm.
    if (stretch1 <= 0 || stretch1 === Infinity) return null;
    const bounds1: ICameraSpaceBounds = computeCameraSpaceBounds(
      cert.bounds,
      toCamera1,
    );

    let minDepth: number = bounds1.minDepth;
    let maxExtentX: number = bounds1.maxExtentX;
    let maxExtentY: number = bounds1.maxExtentY;
    let focalLengthX: number = primaryView!.focalLengthX;
    let focalLengthY: number = primaryView!.focalLengthY;
    let maxStretch: number = stretch1;
    let maxTurn: number = upperBoundConditionNumber(toCamera1);

    if (nextView !== null) {
      const toCamera2: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
        nextView.inverseWorld,
        mesh.matrixWorld,
      );
      const stretch2: number = upperBoundOperatorNorm(toCamera2);
      // Guard against overflow when scaling local error by matrix operator norm.
      if (stretch2 <= 0 || stretch2 === Infinity) return null;
      const bounds2: ICameraSpaceBounds = computeCameraSpaceBounds(
        cert.bounds,
        toCamera2,
      );
      minDepth = Math.min(minDepth, bounds2.minDepth);
      maxExtentX = Math.max(maxExtentX, bounds2.maxExtentX);
      maxExtentY = Math.max(maxExtentY, bounds2.maxExtentY);
      focalLengthX = Math.max(focalLengthX, nextView.focalLengthX);
      focalLengthY = Math.max(focalLengthY, nextView.focalLengthY);
      maxStretch = Math.max(maxStretch, stretch2);
      maxTurn = Math.max(maxTurn, upperBoundConditionNumber(toCamera2));
    }

    // Scale local-space geometric error by the conservative operator-norm upper
    // bound of cameraInverseWorld * meshWorld (honoring parent non-uniform scale
    // composed with child rotation/shear and camera scale). The inverse transpose
    // that carries the normals stretches an arc by at most the condition number.
    // The tier bounds the turn between the vertices too, the certificate does not.
    const scaledCert: AutoMovieGeometryMeshReduction.ICertificate = {
      ...cert,
      forwardError: cert.forwardError * maxStretch,
      reverseError: cert.reverseError * maxStretch,
      twoSidedError: cert.twoSidedError * maxStretch,
      maxNormalAngleDegrees:
        tier.maxNormalAngleDegrees === 0
          ? 0
          : Math.min(180, tier.maxNormalAngleDegrees * maxTurn),
    };

    const view: AutoMovieGeometryMeshReduction.IProjectedErrorView = {
      projection: primaryView!.projection,
      focalLengthX,
      focalLengthY,
      ...(primaryView!.projection === "perspective"
        ? { minDepth, maxExtentX, maxExtentY }
        : {}),
      maxPixelError,
      maxNormalAngleDegrees:
        options?.maxNormalAngleDegrees ?? DEFAULT_MAX_NORMAL_ANGLE_DEGREES,
      ...(options?.deformationMargin === undefined
        ? {}
        : { deformationMargin: options.deformationMargin }),
      ...(options?.lensErrorPixels === undefined
        ? {}
        : { lensErrorPixels: options.lensErrorPixels }),
      ...(options?.silhouetteOwnershipChanged === undefined
        ? {}
        : { silhouetteOwnershipChanged: options.silhouetteOwnershipChanged }),
    };

    return AutoMovieGeometryMeshReduction.certifyProjectedError(
      scaledCert,
      view,
    );
  }

  let bestTierIndex: number = 0;
  let bestCert: AutoMovieGeometryMeshReduction.IProjectedErrorCertificate | null =
    null;
  let lastRejection: AutoMovieGeometryMeshReduction.IProjectedErrorCertificate | null =
    null;

  for (let i: number = lod.tiers.length - 1; i >= 1; --i) {
    const certResult = certifyTier(lod.tiers[i]!);
    if (certResult !== null && certResult.certified) {
      bestTierIndex = i;
      bestCert = certResult;
      break;
    }
    if (certResult !== null) lastRejection = certResult;
  }

  // Enforce adjacent-tier transitions and promotion budgets when previousTier is supplied.
  const previousTier: number | undefined = options?.previousTier;
  if (
    previousTier !== undefined &&
    previousTier >= 0 &&
    previousTier < lod.tiers.length
  ) {
    if (bestTierIndex > previousTier + 1) {
      const adjacentIndex: number = previousTier + 1;
      const adjacentCert = certifyTier(lod.tiers[adjacentIndex]!);
      if (adjacentCert !== null && adjacentCert.certified) {
        bestTierIndex = adjacentIndex;
        bestCert = adjacentCert;
      } else if (previousTier === 0) {
        bestTierIndex = 0;
        bestCert = null;
      } else {
        const heldCert = certifyTier(lod.tiers[previousTier]!);
        if (heldCert !== null && heldCert.certified) {
          bestTierIndex = previousTier;
          bestCert = heldCert;
        } else {
          bestTierIndex = 0;
          bestCert = null;
        }
      }
    } else if (bestTierIndex < previousTier && promotionBudget !== undefined) {
      if (promotionBudget.remaining > 0) {
        --promotionBudget.remaining;
      } else {
        // Promotion budget exhausted: hold previousTier ONLY if it is STILL
        // certified for the current view; otherwise fall back safely to full.
        const heldCert =
          previousTier === 0 ? null : certifyTier(lod.tiers[previousTier]!);
        if (heldCert !== null && heldCert.certified) {
          bestTierIndex = previousTier;
          bestCert = heldCert;
        } else {
          return fullFallback(
            "lod-promotion-budget-fallback-full",
            "promotion-budget-exhausted-uncertified-hold",
            heldCert,
          );
        }
      }
    }
  }

  if (bestTierIndex === 0) {
    return fullFallback(
      "lod-certification-rejected",
      lastRejection?.reason ?? "uncertified",
      lastRejection,
    );
  }

  const chosen: ICertifiedModelLod.ITier = lod.tiers[bestTierIndex]!;
  return {
    tierIndex: bestTierIndex,
    geometry: chosen.geometry,
    triangles: chosen.triangles,
    fallbackToFull: false,
    reason: "certified",
    projectedCertificate: bestCert,
    findings: [],
  };
}

interface ICameraProjectionMetrics {
  readonly projection: "perspective" | "orthographic";
  readonly focalLengthX: number;
  readonly focalLengthY: number;
  readonly inverseWorld: THREE.Matrix4;
}

interface ICameraSpaceBounds {
  readonly minDepth: number;
  readonly maxExtentX: number;
  readonly maxExtentY: number;
}

function isSupportedLodMaterial(
  material: THREE.Material | readonly THREE.Material[],
): boolean {
  if (Array.isArray(material)) return false;
  const mat: THREE.Material = material as THREE.Material;
  if (mat.transparent || mat.alphaTest > 0) return false;
  if (mat instanceof THREE.ShaderMaterial) return false;
  if (
    mat instanceof THREE.MeshPhysicalMaterial &&
    mat.transmission > 0
  )
    return false;
  if (
    mat.userData?.automovieWear !== undefined ||
    mat.userData?.automovieDeformation !== undefined
  )
    return false;
  return true;
}

/**
 * Conservative upper bound on the spectral norm `||L||_2` of the 3x3 linear
 * part of `matrix`: `min(||L||_F, sqrt(||L||_1 * ||L||_inf))`, always `>= ||L||_2`
 * even under parent non-uniform scale composed with child rotation/shear.
 */
function upperBoundOperatorNorm(matrix: THREE.Matrix4): number {
  const e = matrix.elements;
  const a00: number = Math.abs(e[0]!);
  const a10: number = Math.abs(e[1]!);
  const a20: number = Math.abs(e[2]!);
  const a01: number = Math.abs(e[4]!);
  const a11: number = Math.abs(e[5]!);
  const a21: number = Math.abs(e[6]!);
  const a02: number = Math.abs(e[8]!);
  const a12: number = Math.abs(e[9]!);
  const a22: number = Math.abs(e[10]!);
  const col0: number = AutoMovieGeometryMath.hypot(a00, a10, a20);
  const col1: number = AutoMovieGeometryMath.hypot(a01, a11, a21);
  const col2: number = AutoMovieGeometryMath.hypot(a02, a12, a22);
  const frob: number = AutoMovieGeometryMath.hypot(col0, col1, col2);
  const norm1: number = Math.max(a00 + a10 + a20, a01 + a11 + a21, a02 + a12 + a22);
  const normInf: number = Math.max(a00 + a01 + a02, a10 + a11 + a12, a20 + a21 + a22);
  const holder: number = Math.sqrt(norm1 * normInf);
  return Math.min(frob, holder);
}

/**
 * Upper bound of the greatest singular value of the 3x3 linear part over its
 * least, or `Infinity` when the part is too close to singular to tell.
 *
 * Gershgorin discs bound the eigenvalues of the Gram matrix `G`. They are exact
 * where the scale follows the axes, and one for a rotation. Elsewhere the least
 * eigenvalue is also at least `4 * det(G) / trace(G)^2`, because the product of
 * the other two is at most the square of their mean.
 */
function upperBoundConditionNumber(matrix: THREE.Matrix4): number {
  const e = matrix.elements;
  const linear: readonly number[] = [
    e[0]!, e[1]!, e[2]!, e[4]!, e[5]!, e[6]!, e[8]!, e[9]!, e[10]!,
  ];
  // Unit entries keep the products below within range.
  const largest: number = linear.reduce(
    (most: number, entry: number): number => Math.max(most, Math.abs(entry)),
    0,
  );
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = linear.map(
    (entry: number): number => entry / largest,
  ) as [number, number, number, number, number, number, number, number, number];
  const aa: number = ax * ax + ay * ay + az * az;
  const bb: number = bx * bx + by * by + bz * bz;
  const cc: number = cx * cx + cy * cy + cz * cz;
  const ab: number = Math.abs(ax * bx + ay * by + az * bz);
  const bc: number = Math.abs(bx * cx + by * cy + bz * cz);
  const ca: number = Math.abs(cx * ax + cy * ay + cz * az);
  const trace: number = aa + bb + cc;
  // Each sum above takes fewer than sixteen roundings of at most the trace.
  const rounding: number = 16 * Number.EPSILON * trace;
  const volume: number = Math.max(
    0,
    Math.abs(
      ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx),
    ) - rounding * Math.sqrt(trace),
  );
  const greatest: number =
    Math.min(trace, Math.max(aa + ab + ca, bb + ab + bc, cc + bc + ca)) + rounding;
  const least: number = Math.max(
    Math.min(aa - ab - ca, bb - ab - bc, cc - bc - ca) - rounding,
    (4 * volume * volume) / (trace * trace) * (1 - 16 * Number.EPSILON),
  );
  return least > 0 ? Math.sqrt(greatest / least) : Infinity;
}

function extractCameraMetrics(
  camera: THREE.Camera,
  viewport: ICertifiedModelLod.IViewport,
): ICameraProjectionMetrics | null {
  updateWorldPlacement(camera);
  const m = camera.projectionMatrix.elements;
  const p00: number = m[0]!;
  const p11: number = m[5]!;
  const p32: number = m[11]!;
  const p33: number = m[15]!;
  // Guard against zero or overflowed focal scale entries before computing pixel focal length.
  if (
    p00 === 0 ||
    p11 === 0 ||
    Math.abs(p00) === Infinity ||
    Math.abs(p11) === Infinity
  )
    return null;

  // Require canonical perspective or orthographic projection structure (no XY
  // skew or non-canonical homogeneous rows).
  const zeroSkew: boolean =
    m[1] === 0 &&
    m[2] === 0 &&
    m[3] === 0 &&
    m[4] === 0 &&
    m[6] === 0 &&
    m[7] === 0;
  if (!zeroSkew) return null;

  let projection: "perspective" | "orthographic";
  if (p32 === -1 && p33 === 0 && m[12] === 0 && m[13] === 0) {
    projection = "perspective";
  } else if (p32 === 0 && p33 === 1 && m[8] === 0 && m[9] === 0) {
    projection = "orthographic";
  } else {
    return null;
  }

  const inverseWorld: THREE.Matrix4 = new THREE.Matrix4()
    .copy(camera.matrixWorld)
    .invert();
  return {
    projection,
    focalLengthX: 0.5 * viewport.width * Math.abs(p00),
    focalLengthY: 0.5 * viewport.height * Math.abs(p11),
    inverseWorld,
  };
}

function computeCameraSpaceBounds(
  bounds: AutoMovieGeometryMeshReduction.ICertificate["bounds"],
  toCamera: THREE.Matrix4,
): ICameraSpaceBounds {
  const { min, max } = bounds;
  const xs: readonly number[] = [min.x, max.x];
  const ys: readonly number[] = [min.y, max.y];
  const zs: readonly number[] = [min.z, max.z];
  const corner: THREE.Vector3 = new THREE.Vector3();
  let minDepth: number = Infinity;
  let maxExtentX: number = 0;
  let maxExtentY: number = 0;
  for (const x of xs) {
    for (const y of ys) {
      for (const z of zs) {
        corner.set(x, y, z).applyMatrix4(toCamera);
        const depth: number = -corner.z;
        if (depth < minDepth) minDepth = depth;
        const ax: number = Math.abs(corner.x);
        const ay: number = Math.abs(corner.y);
        if (ax > maxExtentX) maxExtentX = ax;
        if (ay > maxExtentY) maxExtentY = ay;
      }
    }
  }
  return { minDepth, maxExtentX, maxExtentY };
}

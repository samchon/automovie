import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";

const RECIPROCAL_PI: number = 1 / Math.PI;

/**
 * Rasterize an object's visible opaque triangle meshes from `(viewDir, viewUp)`
 * into an RGBA pixel buffer with depth testing, perspective-correct normals,
 * billboard-plane perspective or orthographic projection matching the `2 * R`
 * displayed quad, pixel-center DataTexture (`flipY = false`, `v = 0` at row 0,
 * `v = 1` at row `height - 1`) UV mapping, and real static scene lighting
 * (never synthetic headlight shading) (#8764).
 *
 * - Fails closed (returns `null`) if zero pixels are covered, if any visible
 *   vertex projects outside the `2 * R` billboard quad, if any mesh carries
 *   unsupported vertex colors or textured/metallic/specular/non-stock
 *   materials, if a sample gives more light than a byte holds, or if the scene
 *   contains IBL/point/spot/shadowed lights that this software rasterizer does
 *   not evaluate.
 */
export function bakeObjectProxyRgba(
  original: THREE.Object3D,
  bounds: THREE.Sphere,
  viewDir: { readonly x: number; readonly y: number; readonly z: number },
  viewUp: { readonly x: number; readonly y: number; readonly z: number },
  width: number,
  height: number,
  perspectiveDistance?: number,
  scene?: THREE.Object3D,
  colorSpace: "srgb" | "srgb-linear" = THREE.LinearSRGBColorSpace,
): Uint8Array | null {
  if (width <= 0 || height <= 0 || width === Infinity || height === Infinity)
    return null;

  updateWorldPlacement(original);
  const centerWorld: THREE.Vector3 = bounds.center
    .clone()
    .applyMatrix4(original.matrixWorld);
  const scale: number = AutoMovieGeometryMath.hypot(
    original.matrixWorld.elements[0]!,
    original.matrixWorld.elements[1]!,
    original.matrixWorld.elements[2]!,
  );
  // Match exact positive world half-extent bounds.radius * scale (never clamp small features).
  const halfExtent: number = bounds.radius * scale;
  if (scale <= 0 || halfExtent <= 0 || halfExtent === Infinity) return null;
  // Guard against infinite distance sentinel before perspective division.
  const usePerspective: boolean =
    perspectiveDistance !== undefined &&
    perspectiveDistance > halfExtent &&
    perspectiveDistance < Infinity;

  const zAxis: THREE.Vector3 = new THREE.Vector3(
    viewDir.x,
    viewDir.y,
    viewDir.z,
  ).normalize();
  const yAxis: THREE.Vector3 = new THREE.Vector3(
    viewUp.x,
    viewUp.y,
    viewUp.z,
  ).normalize();
  const xAxis: THREE.Vector3 = new THREE.Vector3()
    .crossVectors(yAxis, zAxis)
    .normalize();
  yAxis.crossVectors(zAxis, xAxis).normalize();

  const lightRoot: THREE.Object3D = scene ?? findRootObject(original);
  const staticLights: IStaticSceneLights | null = collectStaticSceneLights(
    lightRoot,
  );

  const pixels: Uint8Array = new Uint8Array(width * height * 4);
  const depthBuf: Float32Array = new Float32Array(width * height).fill(-Infinity);
  const v0: THREE.Vector3 = new THREE.Vector3();
  const v1: THREE.Vector3 = new THREE.Vector3();
  const v2: THREE.Vector3 = new THREE.Vector3();
  const e1: THREE.Vector3 = new THREE.Vector3();
  const e2: THREE.Vector3 = new THREE.Vector3();
  const faceNormal: THREE.Vector3 = new THREE.Vector3();
  const normalMatrix: THREE.Matrix3 = new THREE.Matrix3();
  const n0: THREE.Vector3 = new THREE.Vector3();
  const n1: THREE.Vector3 = new THREE.Vector3();
  const n2: THREE.Vector3 = new THREE.Vector3();
  const sampleNormal: THREE.Vector3 = new THREE.Vector3();
  const light: THREE.Color = new THREE.Color();
  const rel: THREE.Vector3 = new THREE.Vector3();
  const p0: THREE.Vector3 = new THREE.Vector3();
  const p1: THREE.Vector3 = new THREE.Vector3();
  const p2: THREE.Vector3 = new THREE.Vector3();

  let coveredPixels: number = 0;
  let unsupported: boolean = false;

  // Perspective slope matching the displayed 2 * halfExtent billboard quad at rz = 0.
  const perspHalfSlope: number = usePerspective
    ? halfExtent / perspectiveDistance!
    : 1;

  function projectVertex(worldPos: THREE.Vector3, out: THREE.Vector3): boolean {
    rel.subVectors(worldPos, centerWorld);
    const rx: number = rel.dot(xAxis);
    const ry: number = rel.dot(yAxis);
    const rz: number = rel.dot(zAxis);
    let nx: number;
    let ny: number;
    if (usePerspective) {
      const depth: number = perspectiveDistance! - rz;
      if (depth <= 1e-6) return false;
      nx = rx / (depth * perspHalfSlope);
      ny = ry / (depth * perspHalfSlope);
    } else {
      nx = rx / halfExtent;
      ny = ry / halfExtent;
    }
    // Fail closed if any projected vertex overflows the displayed 2R billboard quad.
    if (Math.abs(nx) > 1 + 1e-4 || Math.abs(ny) > 1 + 1e-4) {
      unsupported = true;
      return false;
    }
    // Three DataTexture has flipY = false and texel centers at ((x + 0.5) / width, (y + 0.5) / height):
    // u = nx * 0.5 + 0.5 maps directly to [0, width], v = ny * 0.5 + 0.5 maps directly to [0, height].
    const px: number = (nx * 0.5 + 0.5) * width;
    const py: number = (ny * 0.5 + 0.5) * height;
    out.set(px, py, rz);
    return true;
  }

  original.traverseVisible((node: THREE.Object3D): void => {
    if (unsupported) return;
    if (!(node instanceof THREE.Mesh)) return;
    if (node.name.endsWith(":image-proxy")) return;
    if (node.geometry.hasAttribute("color")) {
      unsupported = true;
      return;
    }
    const pos = node.geometry.getAttribute("position");
    if (!(pos instanceof THREE.BufferAttribute) || pos.count < 3) return;
    if (Array.isArray(node.material)) {
      unsupported = true;
      return;
    }
    const mat: THREE.Material = node.material;
    if (!mat.visible) return;
    if (!isSupportedBakeMaterial(mat)) {
      unsupported = true;
      return;
    }

    const unlit: boolean = mat instanceof THREE.MeshBasicMaterial;
    const isLambert: boolean = mat instanceof THREE.MeshLambertMaterial;
    const isStandard: boolean = mat instanceof THREE.MeshStandardMaterial;
    let pureEmissiveStandard: boolean = false;
    if (!unlit) {
      if (staticLights === null) {
        unsupported = true;
        return;
      }
      if (isStandard) {
        const stdMat: THREE.MeshStandardMaterial = mat as THREE.MeshStandardMaterial;
        const hasEmissive: boolean =
          stdMat.emissiveIntensity > 0 &&
          (stdMat.emissive.r > 0 || stdMat.emissive.g > 0 || stdMat.emissive.b > 0);
        // Three.js MeshStandardMaterial/MeshPhysicalMaterial evaluates GPU dfgLUT,
        // Fresnel (1 - F) and GGX specular under any scene light; only pure
        // self-illuminated emissive with zero scene lights matches software output exactly.
        if (staticLights.hasAnyLight || !hasEmissive) {
          unsupported = true;
          return;
        }
        pureEmissiveStandard = true;
      } else if (isLambert) {
        const lambertMat: THREE.MeshLambertMaterial = mat as THREE.MeshLambertMaterial;
        const hasEmissive: boolean =
          lambertMat.emissiveIntensity > 0 &&
          (lambertMat.emissive.r > 0 ||
            lambertMat.emissive.g > 0 ||
            lambertMat.emissive.b > 0);
        if (!hasEmissive && !staticLights.hasAnyLight) {
          unsupported = true;
          return;
        }
      }
    }

    updateWorldPlacement(node);
    const reflected: boolean = node.matrixWorld.determinant() < 0;
    const directional: boolean =
      mat instanceof THREE.MeshLambertMaterial &&
      (staticLights!.hemisphere.length > 0 || staticLights!.directional.length > 0);
    const smooth: boolean =
      directional && mat instanceof THREE.MeshLambertMaterial && !mat.flatShading;
    const normals = smooth ? node.geometry.getAttribute("normal") : undefined;
    if (smooth && (!normals || normals.count !== pos.count)) {
      unsupported = true;
      return;
    }
    if (smooth) normalMatrix.getNormalMatrix(node.matrixWorld);
    const color: THREE.Color =
      mat instanceof THREE.MeshStandardMaterial ||
      mat instanceof THREE.MeshLambertMaterial ||
      mat instanceof THREE.MeshBasicMaterial
        ? mat.color
        : new THREE.Color(0xffffff);
    const emissiveR: number =
      mat instanceof THREE.MeshStandardMaterial ||
      mat instanceof THREE.MeshLambertMaterial
        ? mat.emissive.r * mat.emissiveIntensity
        : 0;
    const emissiveG: number =
      mat instanceof THREE.MeshStandardMaterial ||
      mat instanceof THREE.MeshLambertMaterial
        ? mat.emissive.g * mat.emissiveIntensity
        : 0;
    const emissiveB: number =
      mat instanceof THREE.MeshStandardMaterial ||
      mat instanceof THREE.MeshLambertMaterial
        ? mat.emissive.b * mat.emissiveIntensity
        : 0;

    function shade(normal: THREE.Vector3): boolean {
      let litR: number;
      let litG: number;
      let litB: number;
      if (unlit) {
        litR = color.r;
        litG = color.g;
        litB = color.b;
      } else if (pureEmissiveStandard) {
        litR = emissiveR;
        litG = emissiveG;
        litB = emissiveB;
      } else {
        // Three.js MeshLambertMaterial shader formula:
        // BRDF_Lambert(diffuseColor) = RECIPROCAL_PI * diffuseColor multiplied by
        // direct (dotNL * lightColor * intensity) + indirect (ambient + hemisphere) irradiance.
        let irrR: number = staticLights!.ambientR;
        let irrG: number = staticLights!.ambientG;
        let irrB: number = staticLights!.ambientB;
        for (const hemi of staticLights!.hemisphere) {
          const factor: number = 0.5 * normal.dot(hemi.up) + 0.5;
          irrR += hemi.groundR + (hemi.skyR - hemi.groundR) * factor;
          irrG += hemi.groundG + (hemi.skyG - hemi.groundG) * factor;
          irrB += hemi.groundB + (hemi.skyB - hemi.groundB) * factor;
        }
        for (const dir of staticLights!.directional) {
          const ndotl: number = Math.max(0, normal.dot(dir.toLight));
          irrR += dir.r * ndotl;
          irrG += dir.g * ndotl;
          irrB += dir.b * ndotl;
        }
        litR = color.r * RECIPROCAL_PI * irrR + emissiveR;
        litG = color.g * RECIPROCAL_PI * irrG + emissiveG;
        litB = color.b * RECIPROCAL_PI * irrB + emissiveB;
      }
      if (Math.min(litR, litG, litB) >= 0 && Math.max(litR, litG, litB) <= 1) {
        light.setRGB(litR, litG, litB);
        if (colorSpace === THREE.SRGBColorSpace) light.convertLinearToSRGB();
        light.r = Math.round(light.r * 255);
        light.g = Math.round(light.g * 255);
        light.b = Math.round(light.b * 255);
        return true;
      }
      return false;
    }

    const index = node.geometry.getIndex();
    const { start, count } = node.geometry.drawRange;
    const end: number = Math.min(index?.count ?? pos.count, start + count);
    for (let at: number = start; at + 2 < end; at += 3) {
      if (unsupported) return;
      const i0: number = index !== null ? index.getX(at) : at;
      const i1: number = index !== null ? index.getX(at + 1) : at + 1;
      const i2: number = index !== null ? index.getX(at + 2) : at + 2;

      v0.fromBufferAttribute(pos, i0).applyMatrix4(node.matrixWorld);
      v1.fromBufferAttribute(pos, i1).applyMatrix4(node.matrixWorld);
      v2.fromBufferAttribute(pos, i2).applyMatrix4(node.matrixWorld);

      e1.subVectors(v1, v0);
      e2.subVectors(v2, v0);
      faceNormal.crossVectors(e1, e2);
      const nLen: number = faceNormal.length();
      if (nLen <= 0) continue;
      faceNormal.divideScalar(nLen);

      if (!projectVertex(v0, p0) || !projectVertex(v1, p1) || !projectVertex(v2, p2))
        continue;

      const minX: number = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x)));
      const maxX: number = Math.min(width - 1, Math.ceil(Math.max(p0.x, p1.x, p2.x)) - 1);
      const minY: number = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y)));
      const maxY: number = Math.min(height - 1, Math.ceil(Math.max(p0.y, p1.y, p2.y)) - 1);
      const area: number =
        (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y);
      if (Math.abs(area) < 1e-8) continue;
      const front: boolean = (area > 0) !== reflected;
      if (mat.side !== THREE.DoubleSide && front !== (mat.side === THREE.FrontSide))
        continue;
      let varying: boolean = false;
      if (normals !== undefined) {
        n0.fromBufferAttribute(normals, i0).applyNormalMatrix(normalMatrix);
        n1.fromBufferAttribute(normals, i1).applyNormalMatrix(normalMatrix);
        n2.fromBufferAttribute(normals, i2).applyNormalMatrix(normalMatrix);
        varying = !n0.equals(n1) || !n0.equals(n2);
        if (!varying) {
          faceNormal.copy(n0);
          if (!front) faceNormal.negate();
        }
      } else if (area < 0) faceNormal.negate();
      if (
        !varying &&
        ((directional && faceNormal.lengthSq() === 0) || !shade(faceNormal))
      ) {
        unsupported = true;
        return;
      }
      const q0: number = usePerspective ? 1 / (perspectiveDistance! - p0.z) : 1;
      const q1: number = usePerspective ? 1 / (perspectiveDistance! - p1.z) : 1;
      const q2: number = usePerspective ? 1 / (perspectiveDistance! - p2.z) : 1;
      const invArea: number = 1 / area;

      for (let y: number = minY; y <= maxY; ++y) {
        const py: number = y + 0.5;
        for (let x: number = minX; x <= maxX; ++x) {
          const px: number = x + 0.5;
          const w0: number =
            ((p1.x - px) * (p2.y - py) - (p2.x - px) * (p1.y - py)) * invArea;
          const w1: number =
            ((p2.x - px) * (p0.y - py) - (p0.x - px) * (p2.y - py)) * invArea;
          const w2: number = 1 - w0 - w1;
          if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
          // Screen weights divided by eye distance give surface weights up
          // to one common factor. Normalizing the normal removes it too.
          const a: number = w0 * q0;
          const b: number = w1 * q1;
          const c: number = w2 * q2;
          const z: number =
            (a * p0.z + b * p1.z + c * p2.z) / (usePerspective ? a + b + c : 1);
          const cell: number = y * width + x;
          if (z > depthBuf[cell]!) {
            if (varying) {
              sampleNormal
                .copy(n0)
                .multiplyScalar(a)
                .addScaledVector(n1, b)
                .addScaledVector(n2, c);
              if (!front) sampleNormal.negate();
              if (sampleNormal.lengthSq() === 0 || !shade(sampleNormal.normalize())) {
                unsupported = true;
                return;
              }
            }
            if (depthBuf[cell] === -Infinity) ++coveredPixels;
            depthBuf[cell] = z;
            const offset: number = cell * 4;
            pixels[offset] = light.r;
            pixels[offset + 1] = light.g;
            pixels[offset + 2] = light.b;
            pixels[offset + 3] = 255;
          }
        }
      }
    }
  });

  if (unsupported || coveredPixels === 0) return null;
  return pixels;
}

interface IStaticSceneLights {
  readonly hasAnyLight: boolean;
  readonly ambientR: number;
  readonly ambientG: number;
  readonly ambientB: number;
  readonly hemisphere: readonly {
    readonly up: THREE.Vector3;
    readonly skyR: number;
    readonly skyG: number;
    readonly skyB: number;
    readonly groundR: number;
    readonly groundG: number;
    readonly groundB: number;
  }[];
  readonly directional: readonly {
    readonly toLight: THREE.Vector3;
    readonly r: number;
    readonly g: number;
    readonly b: number;
  }[];
}

function findRootObject(object: THREE.Object3D): THREE.Object3D {
  let cursor: THREE.Object3D = object;
  while (cursor.parent !== null) cursor = cursor.parent;
  return cursor;
}

function collectStaticSceneLights(
  root: THREE.Object3D,
): IStaticSceneLights | null {
  if (root instanceof THREE.Scene && root.environment !== null) return null;
  let ambientR: number = 0;
  let ambientG: number = 0;
  let ambientB: number = 0;
  const hemisphere: {
    readonly up: THREE.Vector3;
    readonly skyR: number;
    readonly skyG: number;
    readonly skyB: number;
    readonly groundR: number;
    readonly groundG: number;
    readonly groundB: number;
  }[] = [];
  const directional: {
    readonly toLight: THREE.Vector3;
    readonly r: number;
    readonly g: number;
    readonly b: number;
  }[] = [];
  let hasAnyLight: boolean = false;
  let unsupportedLight: boolean = false;
  const lightPos: THREE.Vector3 = new THREE.Vector3();
  const targetPos: THREE.Vector3 = new THREE.Vector3();

  root.traverseVisible((node: THREE.Object3D): void => {
    if (unsupportedLight || !(node instanceof THREE.Light)) return;
    if (node instanceof THREE.AmbientLight) {
      hasAnyLight = true;
      ambientR += node.color.r * node.intensity;
      ambientG += node.color.g * node.intensity;
      ambientB += node.color.b * node.intensity;
      return;
    }
    if (node instanceof THREE.HemisphereLight) {
      hasAnyLight = true;
      updateWorldPlacement(node);
      const up: THREE.Vector3 = new THREE.Vector3()
        .setFromMatrixPosition(node.matrixWorld)
        .normalize();
      if (up.lengthSq() === 0) up.set(0, 1, 0);
      hemisphere.push({
        up,
        skyR: node.color.r * node.intensity,
        skyG: node.color.g * node.intensity,
        skyB: node.color.b * node.intensity,
        groundR: node.groundColor.r * node.intensity,
        groundG: node.groundColor.g * node.intensity,
        groundB: node.groundColor.b * node.intensity,
      });
      return;
    }
    if (node instanceof THREE.DirectionalLight) {
      if (node.castShadow) {
        unsupportedLight = true;
        return;
      }
      hasAnyLight = true;
      updateWorldPlacement(node);
      updateWorldPlacement(node.target);
      lightPos.setFromMatrixPosition(node.matrixWorld);
      targetPos.setFromMatrixPosition(node.target.matrixWorld);
      const toLight: THREE.Vector3 = lightPos.clone().sub(targetPos).normalize();
      if (toLight.lengthSq() === 0) toLight.set(0, 1, 0);
      directional.push({
        toLight,
        r: node.color.r * node.intensity,
        g: node.color.g * node.intensity,
        b: node.color.b * node.intensity,
      });
      return;
    }
    // PointLight, SpotLight, RectAreaLight or custom lights require GPU shading.
    unsupportedLight = true;
  });

  if (unsupportedLight) return null;
  return {
    hasAnyLight,
    ambientR,
    ambientG,
    ambientB,
    hemisphere,
    directional,
  };
}

function isSupportedBakeMaterial(mat: THREE.Material): boolean {
  if (mat.transparent || mat.alphaTest > 0) return false;
  if (mat instanceof THREE.MeshBasicMaterial) {
    return (
      !mat.wireframe &&
      mat.map === null &&
      mat.alphaMap === null &&
      mat.lightMap === null &&
      mat.aoMap === null &&
      mat.envMap === null
    );
  }
  if (mat instanceof THREE.MeshLambertMaterial) {
    return (
      !mat.wireframe &&
      mat.normalMap === null &&
      mat.bumpMap === null &&
      mat.displacementMap === null &&
      mat.lightMap === null &&
      mat.map === null &&
      mat.alphaMap === null &&
      mat.emissiveMap === null &&
      mat.aoMap === null &&
      mat.envMap === null &&
      mat.specularMap === null
    );
  }
  if (mat instanceof THREE.MeshStandardMaterial) {
    if (mat.wireframe || mat.lightMap !== null || mat.envMap !== null || mat.metalness > 0)
      return false;
    if (
      mat instanceof THREE.MeshPhysicalMaterial &&
      (mat.transmission > 0 ||
        mat.clearcoat > 0 ||
        mat.sheen > 0 ||
        mat.iridescence > 0)
    )
      return false;
    return (
      mat.map === null &&
      mat.normalMap === null &&
      mat.roughnessMap === null &&
      mat.metalnessMap === null &&
      mat.emissiveMap === null &&
      mat.aoMap === null &&
      mat.displacementMap === null &&
      mat.alphaMap === null
    );
  }
  return false;
}

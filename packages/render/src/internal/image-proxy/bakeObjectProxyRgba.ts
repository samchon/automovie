import * as THREE from "three";

import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";

/**
 * Rasterize an object's visible opaque triangle meshes from `(viewDir, viewUp)`
 * into a genuine source-derived RGBA pixel buffer with depth testing,
 * DataTexture (`flipY = false`, `v = 0` at row 0, `v = 1` at row `height - 1`)
 * UV orientation, and non-uniform silhouette alpha coverage (#8764).
 *
 * - Supports perspective projection (when `perspectiveDistance` is supplied) as
 *   well as orthographic projection.
 * - Fails closed (returns `null`) if zero pixels are covered or if any mesh
 *   carries unsupported vertex colors or textured/non-stock materials that this
 *   rasterizer does not sample.
 */
export function bakeObjectProxyRgba(
  original: THREE.Object3D,
  bounds: THREE.Sphere,
  viewDir: { readonly x: number; readonly y: number; readonly z: number },
  viewUp: { readonly x: number; readonly y: number; readonly z: number },
  width: number,
  height: number,
  perspectiveDistance?: number,
): Uint8Array | null {
  if (
    !(width > 0 && height > 0) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height)
  )
    return null;

  updateWorldPlacement(original);
  const centerWorld: THREE.Vector3 = bounds.center
    .clone()
    .applyMatrix4(original.matrixWorld);
  const scale: number = Math.max(
    1e-6,
    new THREE.Vector3(
      original.matrixWorld.elements[0]!,
      original.matrixWorld.elements[1]!,
      original.matrixWorld.elements[2]!,
    ).length(),
  );
  const halfExtent: number = Math.max(1e-4, bounds.radius * scale);
  const usePerspective: boolean =
    perspectiveDistance !== undefined &&
    Number.isFinite(perspectiveDistance) &&
    perspectiveDistance > halfExtent;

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

  const pixels: Uint8Array = new Uint8Array(width * height * 4);
  const depthBuf: Float32Array = new Float32Array(width * height).fill(-Infinity);
  const v0: THREE.Vector3 = new THREE.Vector3();
  const v1: THREE.Vector3 = new THREE.Vector3();
  const v2: THREE.Vector3 = new THREE.Vector3();
  const e1: THREE.Vector3 = new THREE.Vector3();
  const e2: THREE.Vector3 = new THREE.Vector3();
  const faceNormal: THREE.Vector3 = new THREE.Vector3();
  const rel: THREE.Vector3 = new THREE.Vector3();
  const p0: THREE.Vector3 = new THREE.Vector3();
  const p1: THREE.Vector3 = new THREE.Vector3();
  const p2: THREE.Vector3 = new THREE.Vector3();

  let coveredPixels: number = 0;
  let unsupported: boolean = false;

  // Perspective angular half-span covering the bounding sphere at perspectiveDistance.
  const perspHalfSlope: number = usePerspective
    ? halfExtent / Math.sqrt(
        perspectiveDistance! * perspectiveDistance! - halfExtent * halfExtent,
      )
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
      if (!(depth > 1e-6)) return false;
      nx = rx / (depth * perspHalfSlope);
      ny = ry / (depth * perspHalfSlope);
    } else {
      nx = rx / halfExtent;
      ny = ry / halfExtent;
    }
    // Three DataTexture has flipY = false: row 0 corresponds to PlaneGeometry v = 0 (bottom, -Y)
    // and row (height - 1) corresponds to PlaneGeometry v = 1 (top, +Y).
    const px: number = (nx * 0.5 + 0.5) * (width - 1);
    const py: number = (ny * 0.5 + 0.5) * (height - 1);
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
    if (!isSupportedBakeMaterial(mat)) {
      unsupported = true;
      return;
    }

    updateWorldPlacement(node);
    const color: THREE.Color =
      mat instanceof THREE.MeshStandardMaterial ||
      mat instanceof THREE.MeshBasicMaterial
        ? mat.color
        : new THREE.Color(0xffffff);
    const baseR: number = Math.max(0, Math.min(255, Math.round(color.r * 255)));
    const baseG: number = Math.max(0, Math.min(255, Math.round(color.g * 255)));
    const baseB: number = Math.max(0, Math.min(255, Math.round(color.b * 255)));
    const unlit: boolean = mat instanceof THREE.MeshBasicMaterial;

    const index = node.geometry.getIndex();
    const triCount: number =
      index !== null ? Math.floor(index.count / 3) : Math.floor(pos.count / 3);

    for (let t: number = 0; t < triCount; ++t) {
      const i0: number = index !== null ? index.getX(t * 3) : t * 3;
      const i1: number = index !== null ? index.getX(t * 3 + 1) : t * 3 + 1;
      const i2: number = index !== null ? index.getX(t * 3 + 2) : t * 3 + 2;

      v0.fromBufferAttribute(pos, i0).applyMatrix4(node.matrixWorld);
      v1.fromBufferAttribute(pos, i1).applyMatrix4(node.matrixWorld);
      v2.fromBufferAttribute(pos, i2).applyMatrix4(node.matrixWorld);

      e1.subVectors(v1, v0);
      e2.subVectors(v2, v0);
      faceNormal.crossVectors(e1, e2);
      const nLen: number = faceNormal.length();
      if (!(nLen > 0)) continue;
      faceNormal.divideScalar(nLen);
      const shade: number = unlit
        ? 1
        : 0.35 + 0.65 * Math.abs(faceNormal.dot(zAxis));
      const r: number = Math.min(255, Math.round(baseR * shade));
      const g: number = Math.min(255, Math.round(baseG * shade));
      const b: number = Math.min(255, Math.round(baseB * shade));

      if (!projectVertex(v0, p0) || !projectVertex(v1, p1) || !projectVertex(v2, p2))
        continue;

      const minX: number = Math.max(0, Math.floor(Math.min(p0.x, p1.x, p2.x)));
      const maxX: number = Math.min(width - 1, Math.ceil(Math.max(p0.x, p1.x, p2.x)));
      const minY: number = Math.max(0, Math.floor(Math.min(p0.y, p1.y, p2.y)));
      const maxY: number = Math.min(height - 1, Math.ceil(Math.max(p0.y, p1.y, p2.y)));
      const area: number =
        (p1.x - p0.x) * (p2.y - p0.y) - (p2.x - p0.x) * (p1.y - p0.y);
      if (Math.abs(area) < 1e-8) continue;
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
          const z: number = w0 * p0.z + w1 * p1.z + w2 * p2.z;
          const cell: number = y * width + x;
          if (z > depthBuf[cell]!) {
            if (depthBuf[cell] === -Infinity) ++coveredPixels;
            depthBuf[cell] = z;
            const offset: number = cell * 4;
            pixels[offset] = r;
            pixels[offset + 1] = g;
            pixels[offset + 2] = b;
            pixels[offset + 3] = 255;
          }
        }
      }
    }
  });

  if (unsupported || coveredPixels === 0) return null;
  return pixels;
}

function isSupportedBakeMaterial(mat: THREE.Material): boolean {
  if (mat.transparent || mat.alphaTest > 0) return false;
  if (mat instanceof THREE.MeshBasicMaterial) {
    return mat.map === null && mat.alphaMap === null;
  }
  if (mat instanceof THREE.MeshStandardMaterial) {
    if (mat instanceof THREE.MeshPhysicalMaterial && mat.transmission > 0)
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

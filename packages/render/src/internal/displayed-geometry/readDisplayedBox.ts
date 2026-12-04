import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import { AutoMovieRenderThreeKind } from "../../scene/AutoMovieRenderThreeKind";
import type { IAutoMovieRenderMaterialShaderPatch } from "../../scene/IAutoMovieRenderMaterialShaderPatch";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { readMaterialShaderPatches } from "../material-textures/readMaterialShaderPatches";
import { ReadAutoMovieDisplayedBoxData } from "./ReadAutoMovieDisplayedBoxData";
import { hasMaterialDisplacement } from "./hasMaterialDisplacement";
import { readCollisionTopology } from "../collision-inspection/readCollisionTopology";

/*
 * Prove the twelve drawn triangles form one closed local box.
 */
export function readDisplayedBox(
  geometry: THREE.BufferGeometry,
): THREE.Box3 | null {
  const points = geometry.getAttribute("position");
  const indices: THREE.BufferAttribute | null = geometry.getIndex();
  if (
    !AutoMovieRenderThreeKind.isBufferAttribute(points) ||
    !AutoMovieRenderThreeKind.isFloat32Array(points.array) ||
    points.itemSize !== 3 ||
    points.normalized ||
    indices?.normalized ||
    ![8, 24, 36].includes(points.count) ||
    (indices?.count ?? points.count) !== 36 ||
    geometry.drawRange.start !== 0 ||
    geometry.drawRange.count < 36 ||
    geometry.morphAttributes.position?.length
  )
    return null;
  const box: THREE.Box3 = new THREE.Box3().setFromBufferAttribute(points);
  if (
    ReadAutoMovieDisplayedBoxData.AXES.some(
      (axis) => box.min[axis] >= box.max[axis],
    )
  )
    return null;
  const codes: number[] = [];
  for (let i: number = 0; i < points.count; ++i) {
    const point: number[] = [points.getX(i), points.getY(i), points.getZ(i)];
    let code: number = 0;
    for (const [j, axis] of ReadAutoMovieDisplayedBoxData.AXES.entries()) {
      if (point[j] === box.max[axis]) code |= 1 << j;
      else if (point[j] !== box.min[axis]) return null;
    }
    codes.push(code);
  }
  const faces: number[][] = Array.from({ length: 6 }, () => []);
  for (let i: number = 0; i < 36; i += 3) {
    const a: number = codes[indices?.getX(i) ?? i] ?? -1;
    const b: number = codes[indices?.getX(i + 1) ?? i + 1] ?? -1;
    const c: number = codes[indices?.getX(i + 2) ?? i + 2] ?? -1;
    if (a < 0 || b < 0 || c < 0 || a === b || a === c || b === c) return null;
    const fixed: number = ~((a ^ b) | (a ^ c)) & 7;
    const axis: number =
      fixed === 1 ? 0 : fixed === 2 ? 1 : fixed === 4 ? 2 : -1;
    if (axis < 0) return null;
    const u: number = (axis + 1) % 3;
    const v: number = (axis + 2) % 3;
    function delta(p: number, j: number): number {
      return ((p >> j) & 1) - ((a >> j) & 1);
    }
    const winding: number =
      delta(b, u) * delta(c, v) - delta(b, v) * delta(c, u);
    const side: number = (a >> axis) & 1;
    if (winding !== side * 2 - 1) return null;
    faces[axis * 2 + side]!.push((1 << a) | (1 << b) | (1 << c));
  }
  for (const [face, triangles] of faces.entries()) {
    if (triangles.length !== 2) return null;
    const common: number = triangles[0]! & triangles[1]!;
    const diagonal: number = 7 ^ (1 << Math.floor(face / 2));
    const start: number = 31 - Math.clz32(common);
    if (common !== ((1 << start) | (1 << (start ^ diagonal)))) return null;
  }
  return box;
}

/*
 * Stock display admission shared with the posed vertex reader.
 */
export namespace readDisplayedBox {
  /**
   * Read the rigid geometry's local box proof and drawn topology together.
   * A stock box's small buffers can be compared with the geometry's last
   * reading before repeating either proof, including edits to raw attributes
   * that did not increment a Three buffer version. The placement and appearance
   * still belong to each sampled mesh.
   */
  export function readRigidGeometry(geometry: IStockBoxGeometry): IRigidGeometry {
    const stock: IStockBoxReading | undefined = readStockBox(geometry);
    if (stock === undefined)
      return {
        topology: readCollisionTopology(geometry),
        localBox: readDisplayedBox(geometry),
      };
    return (stock.geometry ??= {
      topology: readCollisionTopology(geometry),
      localBox: stock.localBox,
    });
  }

  /** Read the local box proof without preparing its drawn topology. */
  export function readRigidBox(geometry: IStockBoxGeometry): THREE.Box3 | null {
    const stock: IStockBoxReading | undefined = readStockBox(geometry);
    return stock === undefined ? readDisplayedBox(geometry) : stock.localBox;
  }

  /*
   * Admit original opaque stock vertex paths with unchanged geometric output.
   */
  export function supportsStockMaterial(mesh: THREE.Mesh): boolean {
    const material: THREE.Material | THREE.Material[] = mesh.material;
    return (
      AutoMovieRenderThreeKind.isMaterial(material) &&
      supportsStockSurface(material) &&
      matchesStockShader(mesh, material) &&
      mesh.onBeforeRender === THREE.Object3D.prototype.onBeforeRender
    );
  }

  /*
   * Admit one opaque stock surface material, leaving its vertex program to the
   * caller.
   */
  export function supportsStockSurface(material: THREE.Material): boolean {
    return (
      (AutoMovieRenderThreeKind.isMeshStandardMaterial(material) ||
        AutoMovieRenderThreeKind.isMeshBasicMaterial(material) ||
        AutoMovieRenderThreeKind.isMeshLambertMaterial(material) ||
        AutoMovieRenderThreeKind.isMeshPhongMaterial(material)) &&
      material.visible &&
      !material.transparent &&
      !material.wireframe &&
      !material.alphaHash &&
      material.alphaTest === 0 &&
      !material.clippingPlanes?.length &&
      !hasMaterialDisplacement(material) &&
      material.side !== THREE.BackSide &&
      material.onBeforeRender === THREE.Material.prototype.onBeforeRender
    );
  }

  /*
   * Project the stock skin's owned conservative sphere by each world affine
   * row.
   */
  export function skinEnvelope(
    mesh: AutoMovieRenderSkinnedMesh,
    admitExact: () => boolean,
  ): IAutoMovieSubjectBox | "budget" | null {
    if (!finiteAffine(mesh.matrixWorld)) return null;
    try {
      const sphere: THREE.Sphere | null = mesh.readBoundingSphere(admitExact);
      if (sphere === null) return "budget";
      const center = sphere.center.clone().applyMatrix4(mesh.matrixWorld);
      const e = mesh.matrixWorld.elements;
      const r: number = sphere.radius;
      const extent = new THREE.Vector3(
        r * Math.hypot(e[0], e[4], e[8]),
        r * Math.hypot(e[1], e[5], e[9]),
        r * Math.hypot(e[2], e[6], e[10]),
      );
      return r >= 0
        ? { min: center.clone().sub(extent), max: center.add(extent) }
        : null;
    } catch (_error) {
      return null;
    }
  }

  /*
   * Represent the actual affine box corners even under a sheared parent.
   */
  export function place(
    id: string,
    box: THREE.Box3,
    matrix: THREE.Matrix4,
  ): IAutoMoviePreparePhysicalGeometry.ICollider | null {
    const e: readonly number[] = matrix.elements;
    if (!finiteAffine(matrix)) return null;
    const center: THREE.Vector3 = box
      .getCenter(new THREE.Vector3())
      .applyMatrix4(matrix);
    const shapeBase = {
      id,
      material: "displayed",
      transform: ReadAutoMovieDisplayedBoxData.IDENTITY,
    };
    let shape: IAutoMoviePhysicalShape;
    if ([e[1], e[2], e[4], e[6], e[8], e[9]].every((x) => x === 0)) {
      const halfExtents: THREE.Vector3 = box
        .getSize(new THREE.Vector3())
        .multiplyScalar(0.5);
      halfExtents.multiply(
        new THREE.Vector3(Math.abs(e[0]!), Math.abs(e[5]!), Math.abs(e[10]!)),
      );
      if (
        ReadAutoMovieDisplayedBoxData.AXES.some(
          (key) => Math.fround(halfExtents[key]) <= 0,
        )
      )
        return null;
      shape = { ...shapeBase, kind: "box", halfExtents };
    } else {
      const points: THREE.Vector3[] = [];
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z])
            points.push(
              new THREE.Vector3(x, y, z).applyMatrix4(matrix).sub(center),
            );
      shape = { ...shapeBase, kind: "hull", points };
    }
    return {
      body: id,
      bone: "root",
      pose: { ...ReadAutoMovieDisplayedBoxData.IDENTITY, position: center },
      shape,
    };
  }

  function readStockBox(geometry: IStockBoxGeometry): IStockBoxReading | undefined {
    if (
      !Object.is(geometry.constructor, THREE.BoxGeometry) ||
      geometry.getAttribute !== THREE.BufferGeometry.prototype.getAttribute ||
      geometry.getIndex !== THREE.BufferGeometry.prototype.getIndex ||
      geometry.drawRange.start !== 0 ||
      !(geometry.drawRange.count >= 36) ||
      geometry.morphAttributes.position?.length
    )
      return undefined;
    const positions = geometry.getAttribute("position");
    const index: THREE.BufferAttribute | null = geometry.getIndex();
    if (
      !AutoMovieRenderThreeKind.isBufferAttribute(positions) ||
      !(positions.array instanceof Float32Array) ||
      positions.array.length !== 72 ||
      positions.count !== 24 ||
      positions.itemSize !== 3 ||
      positions.normalized ||
      positions.getX !== THREE.BufferAttribute.prototype.getX ||
      positions.getY !== THREE.BufferAttribute.prototype.getY ||
      positions.getZ !== THREE.BufferAttribute.prototype.getZ ||
      index === null ||
      !(index.array instanceof Uint16Array) ||
      index.array.length !== 36 ||
      index.count !== 36 ||
      index.itemSize !== 1 ||
      index.normalized ||
      index.getX !== THREE.BufferAttribute.prototype.getX
    )
      return undefined;
    const positionValues: Float32Array = positions.array;
    const indexValues: Uint16Array = index.array;
    let slot: IStockBoxSlot | undefined = geometry[STOCK_BOX];
    if (slot === undefined) {
      if (!Object.isExtensible(geometry)) return undefined;
      slot = {};
      Object.defineProperty(geometry, STOCK_BOX, { value: slot });
    }
    const previous: IStockBoxReading | undefined = slot.current;
    if (
      previous?.positions === positions &&
      sameValues(previous.positionValues, positionValues) &&
      sameValues(previous.indexValues, indexValues)
    )
      return previous;
    return (slot.current = {
      positions,
      positionValues: new Float32Array(positionValues),
      indexValues: new Uint16Array(indexValues),
      localBox: readDisplayedBox(geometry),
    });
  }

  /*
   * A skinned surface must use the same admitted method in its draw path and
   * pose owner.
   */
  function matchesStockShader(
    mesh: THREE.Mesh,
    material: THREE.Material,
  ): boolean {
    if (
      !AutoMovieRenderThreeKind.isAutoMovieSkinnedMesh(mesh) ||
      mesh.method === "linear"
    )
      return (
        material.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
      );
    // The skinned material's own shader patches, each named by its key.
    const patches: readonly IAutoMovieRenderMaterialShaderPatch[] =
      readMaterialShaderPatches(material);
    return (
      patches.length === 1 &&
      patches[0]!.key === ReadAutoMovieDisplayedBoxData.DUAL_QUATERNION_KEY &&
      material.customProgramCacheKey() ===
        ReadAutoMovieDisplayedBoxData.DUAL_QUATERNION_KEY
    );
  }
}

const STOCK_BOX: unique symbol = Symbol("automovieCollisionStockBox");

interface IStockBoxGeometry extends THREE.BufferGeometry {
  readonly [STOCK_BOX]?: IStockBoxSlot;
}

interface IStockBoxSlot {
  current?: IStockBoxReading;
}

interface IStockBoxReading {
  readonly positions: THREE.BufferAttribute;
  readonly positionValues: Float32Array;
  readonly indexValues: Uint16Array;
  readonly localBox: THREE.Box3 | null;
  geometry?: IRigidGeometry;
}

interface IRigidGeometry {
  readonly localBox: THREE.Box3 | null;
  readonly topology: readCollisionTopology.ITopology | null;
}

function sameValues(
  before: ArrayLike<number>,
  after: ArrayLike<number>,
): boolean {
  for (let i: number = 0; i < before.length; ++i)
    if (!Object.is(before[i], after[i])) return false;
  return true;
}

/*
 * Only a finite, nonsingular affine world matrix preserves these
 * representations.
 */
function finiteAffine(matrix: THREE.Matrix4): boolean {
  const e = matrix.elements;
  const determinant: number = matrix.determinant();
  return (
    e[3] === 0 && e[7] === 0 && e[11] === 0 && e[15] === 1 && determinant !== 0
  );
}

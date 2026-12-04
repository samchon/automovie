import type { IAutoMovieMeshSkin } from "@automovie/interface";
import * as THREE from "three";

import { readBufferAttribute } from "../../scene/internal/readBufferAttribute";
import {
  SKIN_GPU_RELATIVE_ERROR,
  SKIN_JOINT_STRIDE,
  blendDualSkinVertex,
  blendLinearSkinVertex,
  readPackedSkinAttribute,
  readSkinAttributeVersion,
  readUsedSkinJoints,
} from "./skinVertexBlend";

/*
 * The CPU pose of one skinned mesh: posed positions under a complete dependency
 * key, the exact extent, and the joint-only safe sphere. Owned by
 * AutoMovieRenderSkinnedMesh, which documents the operator order, the key and
 * the sphere's derivation; this class holds the state and the passes.
 */
export class AutoMovieSkinPose {
  /*
   * Posed local positions under the key, three per vertex.
   */
  public posed: Float32Array = new Float32Array(0);

  /*
   * Unpadded posed box of the cache.
   */
  public readonly extent: THREE.Box3 = new THREE.Box3();

  /*
   * Largest distance of a cached vertex from the centre of extent.
   */
  public radius: number = 0;

  /*
   * Padding for GPU float32 rounding at the largest cached coordinate.
   */
  public padding: number = 0;

  private skin: ISkin | null = null;
  private restPosition: IPosition | null = null;
  private readonly rest: THREE.Sphere = new THREE.Sphere();
  private paletteMethod: AutoMovieSkinPose.IMesh["method"] | null = null;
  private paletteSkeleton: THREE.Skeleton | null = null;
  private palettePending: boolean = true;
  private palette: Float64Array = new Float64Array(0);
  private matrices: Float64Array = new Float64Array(0);
  private posePosition: IPosition | null = null;
  private poseMorphs: IMorph[] = [];
  private poseMorphsRelative: boolean = false;
  private enclosure: boolean | undefined;
  private readonly envelope: THREE.Sphere = new THREE.Sphere();

  /*
   * Parameter mesh: The skinned mesh this pose belongs to.
   */
  public constructor(private readonly mesh: AutoMovieSkinPose.IMesh) {}

  /*
   * Mark the key for checking at the next query.
   */
  public invalidate(): void {
    this.palettePending = true;
  }

  /*
   * Forget the cache entirely, as a copied mesh must.
   */
  public reset(): void {
    this.skin = null;
    this.restPosition = null;
    this.posePosition = null;
    this.poseMorphs = [];
    this.paletteSkeleton = null;
    this.palettePending = true;
  }

  /*
   * Bring the vertices to the current key. Bulk queries can check the live
   * matrices explicitly. Repeated point queries follow the writer's revision.
   */
  public evaluate(checkMatrices: boolean = false): void {
    const mesh: AutoMovieSkinPose.IMesh = this.mesh;
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const { indices, weights, used }: ISkin = this.prepareSkin();
    if (
      checkMatrices ||
      this.palettePending ||
      this.paletteMethod !== mesh.method ||
      this.paletteSkeleton !== mesh.skeleton
    )
      this.refreshPalette(used);

    const position: Attribute = geometry.attributes.position!;
    const version: number = readSkinAttributeVersion(position);
    const targets: Attribute[] =
      geometry.morphAttributes.position ?? EMPTY_TARGETS;
    const influences: number[] =
      mesh.morphTargetInfluences ?? EMPTY_INFLUENCES;
    const morphing: boolean = targets.length !== 0 && influences.some(nonzero);
    const relative: boolean = geometry.morphTargetsRelative;
    if (
      this.posePosition?.attribute === position &&
      this.posePosition.version === version &&
      (morphing
        ? this.poseMorphsRelative === relative &&
          sameMorphs(this.poseMorphs, targets, influences)
        : this.poseMorphs.length === 0)
    )
      return;

    this.posePosition = { attribute: position, version };
    this.poseMorphsRelative = relative;
    this.poseMorphs = morphing
      ? targets.map(
          (attribute: Attribute, i: number): IMorph => ({
            attribute,
            version: readSkinAttributeVersion(attribute),
            weight: influences[i]!,
          }),
        )
      : [];
    const count: number = position.count;
    const t: Float64Array = this.palette;

    // Morph through Three's own query when any influence is live; otherwise
    // read the buffers directly.
    if (this.posed.length !== count * 3)
      this.posed = new Float32Array(count * 3);
    const morph: (index: number, target: THREE.Vector3) => THREE.Vector3 =
      THREE.Mesh.prototype.getVertexPosition;
    const dual: boolean = mesh.method === "dual-quaternion";
    const posed: Float32Array = this.posed;
    const p: THREE.TypedArray | null = readPackedSkinAttribute(position, 3);
    const s: THREE.TypedArray | null = readPackedSkinAttribute(indices, 4);
    const w: THREE.TypedArray | null = readPackedSkinAttribute(weights, 4);
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    for (let v: number = 0; v < count; ++v) {
      let px: number;
      let py: number;
      let pz: number;
      if (morphing) {
        morph.call(mesh, v, _point);
        px = _point.x;
        py = _point.y;
        pz = _point.z;
      } else if (p !== null) {
        px = p[v * 3]!;
        py = p[v * 3 + 1]!;
        pz = p[v * 3 + 2]!;
      } else {
        px = position.getX(v);
        py = position.getY(v);
        pz = position.getZ(v);
      }
      const a: number =
        (s !== null ? s[v * 4]! : indices.getX(v)) * SKIN_JOINT_STRIDE;
      const b: number =
        (s !== null ? s[v * 4 + 1]! : indices.getY(v)) *
        SKIN_JOINT_STRIDE;
      const c: number =
        (s !== null ? s[v * 4 + 2]! : indices.getZ(v)) *
        SKIN_JOINT_STRIDE;
      const d: number =
        (s !== null ? s[v * 4 + 3]! : indices.getW(v)) *
        SKIN_JOINT_STRIDE;
      const wa: number = w !== null ? w[v * 4]! : weights.getX(v);
      const wb: number = w !== null ? w[v * 4 + 1]! : weights.getY(v);
      const wc: number = w !== null ? w[v * 4 + 2]! : weights.getZ(v);
      const wd: number = w !== null ? w[v * 4 + 3]! : weights.getW(v);
      if (dual)
        blendDualSkinVertex(
          t,
          a,
          b,
          c,
          d,
          wa,
          wb,
          wc,
          wd,
          px,
          py,
          pz,
          true,
          posed,
          v * 3,
        );
      else
        blendLinearSkinVertex(
          t,
          a,
          b,
          c,
          d,
          wa,
          wb,
          wc,
          wd,
          px,
          py,
          pz,
          posed,
          v * 3,
        );
      const x: number = posed[v * 3]!;
      const y: number = posed[v * 3 + 1]!;
      const z: number = posed[v * 3 + 2]!;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
    if (count === 0) this.extent.makeEmpty();
    else {
      this.extent.min.set(minX, minY, minZ);
      this.extent.max.set(maxX, maxY, maxZ);
    }

    // Radius about the box centre and the error scale, from the cache.
    const cx: number = (minX + maxX) / 2;
    const cy: number = (minY + maxY) / 2;
    const cz: number = (minZ + maxZ) / 2;
    let farthest: number = 0;
    for (let i: number = 0; i < posed.length; i += 3) {
      const dx: number = posed[i]! - cx;
      const dy: number = posed[i + 1]! - cy;
      const dz: number = posed[i + 2]! - cz;
      const squared: number = dx * dx + dy * dy + dz * dz;
      if (squared > farthest) farthest = squared;
    }
    this.radius = count === 0 ? 0 : Math.sqrt(farthest);
    this.padding =
      count === 0
        ? 0
        : Math.max(-minX, maxX, -minY, maxY, -minZ, maxZ, 0) *
          SKIN_GPU_RELATIVE_ERROR;
  }

  /*
   * Write a safe posed sphere from the joints alone, without the vertices;
   * false when no useful finite bound follows (a live morph, or weighted
   * rotations too far apart), and the caller takes the exact sphere.
   */
  public enclose(sphere: THREE.Sphere): boolean {
    const mesh: AutoMovieSkinPose.IMesh = this.mesh;
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const position: Attribute = geometry.attributes.position!;
    if (position.count === 0) {
      sphere.makeEmpty();
      return true;
    }
    if (
      geometry.morphAttributes.position?.length &&
      mesh.morphTargetInfluences?.some(nonzero)
    ) {
      // A live morph needs admission before we prepare its exact pose.
      this.palettePending = true;
      return false;
    }

    const { used }: ISkin = this.prepareSkin();
    this.refreshPalette(used);
    if (this.enclosure === false) return false;
    const version: number = readSkinAttributeVersion(position);
    if (
      this.restPosition?.attribute !== position ||
      this.restPosition.version !== version
    )
      this.enclosure = undefined;
    this.enclosure ??= this.computeEnvelope(used, position, version);
    if (this.enclosure) sphere.copy(this.envelope);
    return this.enclosure;
  }

  /*
   * Refuse a loose dual blend before solving for the envelope's anchor.
   */
  private computeEnvelope(
    used: Int32Array,
    position: Attribute,
    version: number,
  ): boolean {
    if (used.length === 0) return false;
    const t: Float64Array = this.palette;
    let least: number = 1;
    if (this.paletteMethod === "dual-quaternion") {
      // Include the diagonal, preserving the same bound for rounded rotations.
      for (let i: number = 0; i < used.length; ++i) {
        const a: number = used[i]! * SKIN_JOINT_STRIDE + 16;
        for (let j: number = i; j < used.length; ++j) {
          const b: number = used[j]! * SKIN_JOINT_STRIDE + 16;
          const dot: number = Math.abs(
            t[a]! * t[b]! +
            t[a + 1]! * t[b + 1]! +
            t[a + 2]! * t[b + 2]! +
            t[a + 3]! * t[b + 3]!,
          );
          if (dot < least) least = dot;
        }
      }
      if (least <= MINIMUM_ALIGNMENT) return false;
    }
    if (
      this.restPosition?.attribute !== position ||
      this.restPosition.version !== version
    ) {
      _box.makeEmpty();
      for (let v: number = 0; v < position.count; ++v)
        _box.expandByPoint(_point.fromBufferAttribute(position, v));
      _box.getCenter(this.rest.center);
      let farthest: number = 0;
      for (let v: number = 0; v < position.count; ++v)
        farthest = Math.max(
          farthest,
          this.rest.center.distanceToSquared(
            _point.fromBufferAttribute(position, v),
          ),
        );
      this.rest.radius = Math.sqrt(farthest);
      this.restPosition = { attribute: position, version };
    }
    // Each weighted joint's image of the rest centre; the anchor is the one
    // whose farthest other image is nearest, lowest slot on a tie.
    const images: THREE.Vector3[] = [];
    for (const slot of used) {
      _matrix.fromArray(t, slot * SKIN_JOINT_STRIDE);
      images.push(this.rest.center.clone().applyMatrix4(_matrix));
    }
    const reaches: Float64Array = new Float64Array(images.length);
    for (let i: number = 0; i < images.length; ++i) {
      const image: THREE.Vector3 = images[i]!;
      for (let j: number = i + 1; j < images.length; ++j) {
        const distance: number = image.distanceTo(images[j]!);
        reaches[i] = Math.max(reaches[i]!, distance);
        reaches[j] = Math.max(reaches[j]!, distance);
      }
    }
    let anchor: number = 0;
    let spread: number = Infinity;
    for (const [k, reach] of reaches.entries()) {
      if (reach < spread) {
        spread = reach;
        anchor = k;
      }
    }
    this.envelope.center.copy(images[anchor]!);
    const radius: number = this.rest.radius + spread / least;
    this.envelope.radius =
      radius +
      (this.envelope.center.length() + radius) *
        SKIN_GPU_RELATIVE_ERROR;
    return true;
  }

  /*
   * Discover weighted slots only when either skin attribute changes.
   */
  private prepareSkin(): ISkin {
    const geometry: THREE.BufferGeometry = this.mesh.geometry;
    const indices: THREE.BufferAttribute = readBufferAttribute(
      geometry,
      "skinIndex",
    );
    const weights: THREE.BufferAttribute = readBufferAttribute(
      geometry,
      "skinWeight",
    );
    if (
      this.skin?.indices !== indices ||
      this.skin.weights !== weights ||
      this.skin.indicesVersion !== indices.version ||
      this.skin.weightsVersion !== weights.version
    ) {
      const previous: Int32Array | undefined = this.skin?.used;
      const used: Int32Array = readUsedSkinJoints(indices, weights);
      this.skin = {
        indices,
        weights,
        indicesVersion: indices.version,
        weightsVersion: weights.version,
        used,
      };
      this.posePosition = null;
      this.palettePending = true;
      if (
        previous === undefined ||
        previous.length !== used.length ||
        used.some((slot: number, i: number): boolean => slot !== previous[i])
      )
        this.paletteMethod = null;
    }
    return this.skin;
  }

  /*
   * Compare actual bind and bone matrices. Use Three's stored bind inverse
   * for both modes, since skin and skeleton may move in different frames.
   */
  private refreshPalette(used: Int32Array): void {
    const mesh: AutoMovieSkinPose.IMesh = this.mesh;
    const skeleton: THREE.Skeleton = mesh.skeleton;
    const size: number = skeleton.bones.length * SKIN_JOINT_STRIDE;
    const reset: boolean =
      this.paletteMethod !== mesh.method ||
      this.paletteSkeleton !== skeleton ||
      this.palette.length !== size;
    if (this.palette.length !== size) this.palette = new Float64Array(size);
    const matricesSize: number = (2 + 2 * used.length) * 16;
    if (this.matrices.length !== matricesSize)
      this.matrices = new Float64Array(matricesSize);
    const bind: boolean = this.rememberMatrix(mesh.bindMatrix, 0);
    const inverse: boolean = this.rememberMatrix(mesh.bindMatrixInverse, 16);
    let changed: boolean = reset;
    for (const [i, slot] of used.entries()) {
      const at: number = 32 + i * 32;
      const world: boolean = this.rememberMatrix(
        skeleton.bones[slot]?.matrixWorld ?? IDENTITY,
        at,
      );
      const rest: boolean = this.rememberMatrix(
        skeleton.boneInverses[slot] ?? IDENTITY,
        at + 16,
      );
      if (reset || bind || inverse || world || rest)
        changed =
          AutoMovieSkinPose.joint(
            mesh,
            slot,
            this.palette,
            slot * SKIN_JOINT_STRIDE,
          ) || changed;
    }
    if (changed) {
      this.posePosition = null;
      this.enclosure = undefined;
    }
    this.paletteMethod = mesh.method;
    this.paletteSkeleton = skeleton;
    this.palettePending = false;
  }

  private rememberMatrix(matrix: THREE.Matrix4, at: number): boolean {
    const elements: number[] = matrix.elements;
    let changed: boolean = false;
    for (let i: number = 0; i < 16; ++i)
      if (this.matrices[at + i] !== elements[i]) {
        this.matrices[at + i] = elements[i]!;
        changed = true;
      }
    return changed;
  }

  /*
   * Write joint `j`'s `K_j`, rotation and dual part into `out` at `offset`.
   * Return whether the matrix changed.
   * Parameter mesh: The mesh whose bind matrices conjugate the bone transform.
   * Parameter j: Skeleton slot.
   * Parameter out: Joint table.
   * Parameter offset: Start of the joint's entry.
   */
  public static joint(
    mesh: AutoMovieSkinPose.IMesh,
    j: number,
    out: Float64Array,
    offset: number,
  ): boolean {
    const bone: THREE.Bone | undefined = mesh.skeleton.bones[j];
    _matrix.multiplyMatrices(
      bone === undefined ? IDENTITY : bone.matrixWorld,
      mesh.skeleton.boneInverses[j] ?? IDENTITY,
    );
    _matrix.premultiply(mesh.bindMatrixInverse).multiply(mesh.bindMatrix);
    const e: number[] = _matrix.elements;
    let changed: boolean = false;
    for (let i: number = 0; i < 16; ++i)
      if (out[offset + i] !== e[i]) {
        out[offset + i] = e[i]!;
        changed = true;
      }
    if (mesh.method !== "dual-quaternion") return changed;
    _rotation.setFromRotationMatrix(_matrix);
    const tx: number = e[12]!;
    const ty: number = e[13]!;
    const tz: number = e[14]!;
    out[offset + 16] = _rotation.x;
    out[offset + 17] = _rotation.y;
    out[offset + 18] = _rotation.z;
    out[offset + 19] = _rotation.w;
    out[offset + 20] =
      0.5 * (tx * _rotation.w + ty * _rotation.z - tz * _rotation.y);
    out[offset + 21] =
      0.5 * (-tx * _rotation.z + ty * _rotation.w + tz * _rotation.x);
    out[offset + 22] =
      0.5 * (tx * _rotation.y - ty * _rotation.x + tz * _rotation.w);
    out[offset + 23] =
      0.5 * (-tx * _rotation.x - ty * _rotation.y - tz * _rotation.z);
    return changed;
  }
}

export namespace AutoMovieSkinPose {
  /*
   * What a pose reads from its mesh.
   */
  export interface IMesh extends Pick<
    THREE.SkinnedMesh,
    | "geometry"
    | "skeleton"
    | "morphTargetInfluences"
    | "bindMatrix"
    | "bindMatrixInverse"
  > {
    /*
     * Blend the shader draws this skin with.
     */
    method: NonNullable<IAutoMovieMeshSkin["method"]>;
  }
}

/*
 * Least pairwise |q_k . q_l| the joint-only sphere accepts; below it the bound
 * is too loose and the vertices decide.
 */
const MINIMUM_ALIGNMENT: number = 0.25;

const IDENTITY: THREE.Matrix4 = new THREE.Matrix4();
const _matrix: THREE.Matrix4 = new THREE.Matrix4();
const _rotation: THREE.Quaternion = new THREE.Quaternion();
const _point: THREE.Vector3 = new THREE.Vector3();
const _box: THREE.Box3 = new THREE.Box3();
const EMPTY_TARGETS: Attribute[] = [];
const EMPTY_INFLUENCES: number[] = [];

type Attribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

interface ISkin {
  indices: THREE.BufferAttribute;
  indicesVersion: number;
  weights: THREE.BufferAttribute;
  weightsVersion: number;
  used: Int32Array;
}

interface IPosition {
  attribute: Attribute;
  version: number;
}

interface IMorph extends IPosition {
  weight: number;
}

function nonzero(value: number): boolean {
  return value !== 0;
}

function sameMorphs(
  cached: IMorph[],
  targets: Attribute[],
  influences: number[],
): boolean {
  if (cached.length !== targets.length) return false;
  for (let i: number = 0; i < cached.length; ++i) {
    const { attribute, version, weight }: IMorph = cached[i]!;
    if (
      weight !== influences[i] ||
      (weight !== 0 &&
        (attribute !== targets[i] ||
          version !== readSkinAttributeVersion(attribute)))
    )
      return false;
  }
  return true;
}

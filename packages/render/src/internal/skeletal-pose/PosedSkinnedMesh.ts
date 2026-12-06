import type { IAutoMovieMeshSkin } from "@automovie/interface";
import * as THREE from "three";

import { blendDualSkinVertex } from "./blendDualSkinVertex";
import { createSkinPose } from "./createSkinPose";
import { encloseSkinPose } from "./encloseSkinPose";
import { evaluateSkinPose } from "./evaluateSkinPose";
import type { ISkinPose } from "./ISkinPose";
import { resetSkinPose } from "./resetSkinPose";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { writeSkinJoint } from "./writeSkinJoint";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { isVector4 } from "../three-kinds/isVector4";

/**
 * A skinned mesh whose CPU queries read the deformation its shaders draw.
 *
 * Three's {@link THREE.SkinnedMesh} evaluates `applyBoneTransform` by linear
 * blending, and its bounds, `getVertexPosition` and raycast all go through it,
 * while a dual-quaternion skin draws with the patched vertex shader. This mesh
 * keeps one selected result for every CPU consumer: morph targets first
 * (Three's `Mesh.getVertexPosition`, relative or absolute as the geometry
 * declares), then the skin's own method over the joint transforms `K_j =
 * bindMatrixInverse * boneWorld_j * boneInverse_j * bindMatrix` that the shader
 * blends, giving a point in the mesh's own frame. Moving an attached mesh
 * and its bones together cancels the world placement inside `K_j`.
 *
 * Each mesh owns one palette of `K_j` for the joints with a nonzero weight.
 * Bounds and posed positions share it. The posed positions are cached under
 * the position and skin attribute identities and versions, the live morph
 * targets and weights, and the transforms in the palette. A writer that
 * changes bones or morph influences calls
 * {@link PosedSkinnedMesh.invalidatePose} so Three requests fresh
 * bounds. Explicit bounds, ray and tolerance queries compare the current joint
 * inputs. Repeated point queries follow the writer's pose revision.
 *
 * Bounds come in two tiers. The box is the exact CPU extent of the cache. The
 * sphere, which frustum culling, shadow culling and Three's raycast prefilter
 * read every frame, is derived from the joints alone: dual quaternion blending
 * commutes with a rigid change of frame on either side (Kavan et al. 2008), so
 * with the rest sphere `(c, r)` of the vertices, every posed vertex lies within
 * `r + max_k |K_k c - K_a c| / m` of the anchor joint's image `K_a c`, where
 * `m`, the least `|q_k . q_l|` over the weighted joints, bounds the blended
 * rotation's norm from below because the aligned weights sum to one; a linear
 * blend is a convex combination of rigid images and needs no `m`. When `m`
 * falls to 0.25 or below, or a morph is live, the sphere is the exact one
 * instead. Both tiers grow by {@link PosedSkinnedMesh.tolerance}'s
 * float32 bound, so culling and framing never cut a vertex the GPU draws.
 *
 * Precision: the CPU blend runs in double precision and agrees with the
 * engine's `skinMesh` to double rounding; the cache stores float32, which adds
 * at most 2^-24 of a coordinate. The GPU evaluates the same blend in float32
 * over float32 matrices, about sixty roundings per vertex, so its result lies
 * within 2^-18 of the largest local coordinate of the CPU one.
 *
 * It is a class because it subclasses {@link THREE.SkinnedMesh}: three's
 * renderer, culling, raycaster and `Object3D.clone` reach the posed queries
 * only through the overridden prototype methods of the object in the scene.
 * The public `AutoMovieRenderSkinnedMesh` is this class.
 */
export class PosedSkinnedMesh<
  TMaterial extends THREE.Material | THREE.Material[] =
    | THREE.Material
    | THREE.Material[],
> extends THREE.SkinnedMesh<THREE.BufferGeometry, TMaterial> {
  /** This class's literal type flag, as three.js flags its own classes. */
  public readonly isAutoMovieSkinnedMesh = true as const;

  /** Blend the shader draws this skin with; `linear` is Three's own. */
  public method: NonNullable<IAutoMovieMeshSkin["method"]>;

  /**
   * The cached CPU pose: positions, extent and the joint-only sphere.
   */
  private readonly cpu: ISkinPose = createSkinPose(this);

  /**
   * @param geometry Geometry with skin indices and weights.
   * @param material Material, patched for dual quaternions by its builder.
   * @param method The skin's blend; omitted it is linear, as `Object3D.clone`
   *   constructs before `copy`.
   */
  public constructor(
    geometry?: THREE.BufferGeometry,
    material?: TMaterial,
    method: NonNullable<IAutoMovieMeshSkin["method"]> = "linear",
  ) {
    super(geometry, material);
    this.method = method;
  }

  /**
   * Largest distance by which the GPU's float32 skin may differ from this
   * mesh's CPU result, metres in the mesh frame: 2^-18 of the largest absolute
   * posed coordinate, from about sixty float32 roundings per vertex. Zero for
   * an empty mesh.
   */
  public tolerance(): number {
    evaluateSkinPose(this.cpu, true);
    return this.cpu.padding;
  }

  /**
   * Mark the pose possibly changed: the next query checks the key and both
   * bounds recompute. Call it after writing bones or morph influences.
   */
  public invalidatePose(): void {
    this.cpu.palettePending = true;
    PosedSkinnedMesh.clearBounds(this);
  }

  /**
   * Clear a skinned mesh's object-level bounds, so every Three consumer
   * recomputes them on next read. Three's runtime documents both as nullable
   * (`@default null`, recomputed when null by Frustum, Raycaster and Box3),
   * while `@types/three` declares them non-null; the widened write states that
   * runtime contract rather than hiding a type error.
   *
   * @param mesh Any skinned mesh, including a foreign `THREE.SkinnedMesh`.
   */
  public static clearBounds(
    mesh: Pick<THREE.SkinnedMesh, "boundingBox" | "boundingSphere">,
  ): void {
    const nullable: INullableSkinnedBounds = mesh;
    nullable.boundingBox = null;
    nullable.boundingSphere = null;
  }

  /** Posed local vertex position: morphs, then this skin's method. */
  public override getVertexPosition(
    index: number,
    target: THREE.Vector3,
  ): THREE.Vector3 {
    evaluateSkinPose(this.cpu);
    return target.fromArray(this.cpu.posed, index * 3);
  }

  /**
   * Bind the stock local pose for one synchronous, admitted collision read.
   * The vertex reader borrows the current CPU buffer for that read only.
   *
   * @internal
   */
  public static prepareCollisionVertices(
    mesh: PosedSkinnedMesh,
  ): ISkinnedVertexRead | undefined {
    const prototype: PosedSkinnedMesh = PosedSkinnedMesh.prototype;
    if (
      Object.getPrototypeOf(mesh) !== prototype ||
      Object.getOwnPropertyDescriptor(mesh, "getVertexPosition") !== undefined ||
      Object.getOwnPropertyDescriptor(mesh, "tolerance") !== undefined ||
      Object.getOwnPropertyDescriptor(prototype, "getVertexPosition")?.value !==
        STOCK_VERTEX_POSITION ||
      Object.getOwnPropertyDescriptor(prototype, "tolerance")?.value !==
        STOCK_TOLERANCE ||
      Object.getOwnPropertyDescriptor(mesh.geometry, "getAttribute") !==
        undefined ||
      mesh.geometry.getAttribute !== STOCK_ATTRIBUTE
    )
      return undefined;

    evaluateSkinPose(mesh.cpu, true);
    const { posed, padding }: ISkinPose = mesh.cpu;
    return {
      read: (index: number, target: THREE.Vector3): THREE.Vector3 =>
        target.fromArray(posed, index * 3),
      tolerance: padding,
    };
  }

  /** Apply this skin's blend to an already morphed point or direction. */
  public override applyBoneTransform(
    index: number,
    target: THREE.Vector3,
  ): THREE.Vector3;
  public override applyBoneTransform(
    index: number,
    target: THREE.Vector4,
  ): THREE.Vector4;
  public override applyBoneTransform(
    index: number,
    target: THREE.Vector3 | THREE.Vector4,
  ): THREE.Vector3 | THREE.Vector4;
  public override applyBoneTransform(
    index: number,
    target: THREE.Vector3 | THREE.Vector4,
  ): THREE.Vector3 | THREE.Vector4 {
    if (this.method !== "dual-quaternion")
      return super.applyBoneTransform(index, target);
    _index.fromBufferAttribute(
      readBufferAttribute(this.geometry, "skinIndex"),
      index,
    );
    _weight.fromBufferAttribute(
      readBufferAttribute(this.geometry, "skinWeight"),
      index,
    );
    for (let k: number = 0; k < 4; ++k)
      writeSkinJoint(
        this,
        _index.getComponent(k),
        SINGLE,
        k * SKIN_JOINT_STRIDE,
      );
    const point: boolean = !isVector4(target) || target.w !== 0;
    blendDualSkinVertex(
      SINGLE,
      0,
      SKIN_JOINT_STRIDE,
      2 * SKIN_JOINT_STRIDE,
      3 * SKIN_JOINT_STRIDE,
      _weight.x,
      _weight.y,
      _weight.z,
      _weight.w,
      target.x,
      target.y,
      target.z,
      point,
      RESULT,
      0,
    );
    target.x = RESULT[0]!;
    target.y = RESULT[1]!;
    target.z = RESULT[2]!;
    return target;
  }

  /** Exact posed local box of the current key, grown by {@link tolerance}. */
  public override computeBoundingBox(): void {
    evaluateSkinPose(this.cpu, true);
    this.writeBoundingBox();
  }

  private writeBoundingBox(): void {
    const bounds: ISkinnedBox = this;
    const box: THREE.Box3 = (bounds.boundingBox ?? new THREE.Box3()).copy(
      this.cpu.extent,
    );
    if (!box.isEmpty()) box.expandByScalar(this.cpu.padding);
    this.boundingBox = box;
  }

  /**
   * Safe posed local sphere: the joint-only bound of the class comment, or the
   * exact sphere about the posed box's centre when that bound does not hold;
   * either is grown by the float32 rounding bound.
   */
  public override computeBoundingSphere(): void {
    this.readBoundingSphere();
  }

  /**
   * Read the current sphere, asking for vertex work only when the joint
   * bound falls back to the posed buffer. A refusal leaves cached bounds unchanged.
   *
   * @param admitExact Admission for the entire posed buffer, when requested.
   * @returns The current sphere, or null when exact bounds were refused.
   * @internal
   */
  public readBoundingSphere(admitExact?: () => boolean): THREE.Sphere | null {
    const bounds: ISkinnedSphere = this;
    const sphere: THREE.Sphere = bounds.boundingSphere ?? new THREE.Sphere();
    if (!encloseSkinPose(this.cpu, sphere)) {
      if (admitExact !== undefined && !admitExact()) return null;
      evaluateSkinPose(this.cpu);
      if (this.cpu.extent.isEmpty()) sphere.makeEmpty();
      else {
        this.cpu.extent.getCenter(sphere.center);
        sphere.radius = this.cpu.radius + this.cpu.padding;
      }
    }
    this.boundingSphere = sphere;
    return sphere;
  }

  /** Raycast the posed surface of the current key. */
  public override raycast(
    raycaster: THREE.Raycaster,
    intersects: THREE.Intersection[],
  ): void {
    // The culling sphere may be loose; a ray that meets it earns the exact
    // box, which Three tests before any triangle.
    this.computeBoundingSphere();
    _sphere.copy(this.boundingSphere).applyMatrix4(this.matrixWorld);
    if (!raycaster.ray.intersectsSphere(_sphere)) return;
    evaluateSkinPose(this.cpu);
    this.writeBoundingBox();
    super.raycast(raycaster, intersects);
  }

  /** Copy Three's skinned state and the blend method; the cache recomputes. */
  public override copy(source: this, recursive?: boolean): this {
    super.copy(source, recursive);
    this.method = source.method;
    resetSkinPose(this.cpu);
    this.invalidatePose();
    return this;
  }
}

const STOCK_VERTEX_POSITION: PosedSkinnedMesh["getVertexPosition"] =
  PosedSkinnedMesh.prototype.getVertexPosition;
const STOCK_TOLERANCE: PosedSkinnedMesh["tolerance"] =
  PosedSkinnedMesh.prototype.tolerance;
const STOCK_ATTRIBUTE: THREE.BufferGeometry["getAttribute"] =
  THREE.BufferGeometry.prototype.getAttribute;

interface ISkinnedVertexRead {
  read(index: number, target: THREE.Vector3): THREE.Vector3;
  tolerance: number;
}

/**
 * The four joints of one uncached vertex query.
 */
const SINGLE: Float64Array = new Float64Array(4 * SKIN_JOINT_STRIDE);

/**
 * One uncached query's result.
 */
const RESULT: Float64Array = new Float64Array(3);

const _index: THREE.Vector4 = new THREE.Vector4();
const _weight: THREE.Vector4 = new THREE.Vector4();
const _sphere: THREE.Sphere = new THREE.Sphere();

interface INullableSkinnedBounds {
  boundingBox: THREE.Box3 | null;
  boundingSphere: THREE.Sphere | null;
}

interface ISkinnedBox {
  boundingBox: THREE.Box3 | null;
}

interface ISkinnedSphere {
  boundingSphere: THREE.Sphere | null;
}

import type { IAutoMovieMeshSkin } from "@automovie/interface";
import * as THREE from "three";

import { normalizeGeometrySkinWeights } from "../scene-assembly/normalizeGeometrySkinWeights";
import { readSkinRest } from "../scene-assembly/readSkinRest";
import { isVector4 } from "../three-kinds/isVector4";
import type { DualQuaternionSkeleton } from "./DualQuaternionSkeleton";
import { FOLLOWED_MORPH_WEIGHTS } from "./FOLLOWED_MORPH_WEIGHTS";
import type { INullableSkinnedBounds } from "./INullableSkinnedBounds";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import type { ISkinQueryWorkspace } from "./ISkinQueryWorkspace";
import type { ISkinnedVertexRead } from "./ISkinnedVertexRead";
import { SKIN_IDENTITY_MATRIX } from "./SKIN_IDENTITY_MATRIX";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { SKIN_STOCK_GEOMETRY_ATTRIBUTE } from "./SKIN_STOCK_GEOMETRY_ATTRIBUTE";
import { blendSkinVertex } from "./blendSkinVertex";
import { createSkinPose } from "./createSkinPose";
import { drawsInHighPrecision } from "./drawsInHighPrecision";
import { encloseSkinPose } from "./encloseSkinPose";
import { evaluateSkinPose } from "./evaluateSkinPose";
import { isDualQuaternionSkeleton } from "./isDualQuaternionSkeleton";
import { prepareSkinPoseSkin } from "./prepareSkinPoseSkin";
import { readPartSkin } from "./readPartSkin";
import { resetSkinPose } from "./resetSkinPose";
import { writeSkinJoint } from "./writeSkinJoint";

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
 * and its bones together cancels the world placement inside `K_j`. Only the
 * rounding of the shader follows that place, so a world update that moves the
 * mesh clears its bounds and keeps its pose.
 *
 * Each mesh owns one palette of `K_j` for the joints with a nonzero weight.
 * Bounds and posed positions share it. The posed positions are cached under
 * the position and skin attribute identities and versions, the live morph
 * targets and weights, and the transforms in the palette. A writer that
 * changes bones or morph influences calls
 * {@link PosedSkinnedMesh.invalidatePose} so Three requests fresh
 * bounds. Explicit bounds, ray and tolerance queries compare the current joint
 * inputs. Repeated point queries follow the writer's pose revision. A part
 * skin's joints are its model's own parts, which writers move as plain
 * objects, so it invalidates itself on every world update instead.
 *
 * Bounds come in two tiers. The box is the exact CPU extent of the cache. The
 * sphere, which frustum culling, shadow culling and Three's raycast prefilter
 * read every frame, is derived from the joints alone: dual quaternion blending
 * commutes with a rigid change of frame on either side (Kavan et al. 2008), so
 * with the rest sphere `(c, r)` of the vertices, every posed vertex lies within
 * `r + max_k |K_k c - K_a c| / |b|` of the anchor joint's image `K_a c`. The
 * blended rotation's norm has `|b|^2 >= m + (1 - m) / n`, where `m` is the least
 * `q_k . q_l` of two joints that one vertex blends and `n` the most joints of a
 * vertex, because the weights sum to one; a linear blend is a convex
 * combination of rigid images and needs neither. Relative and
 * sparse GPU morph targets expand `r` conservatively by `sum_t |w_t| * R_t`
 * from cached per-target maxima `R_t = max_v ||delta_{t,v}||` in `O(T_active)`
 * time, keeping expressive/speech playback free of per-vertex CPU skinning.
 * Where rotations that one vertex blends can cancel, or a material draws below
 * `highp`, the sphere is infinite and the mesh counts as in view. While an absolute stock morph is live, the
 * sphere is the exact one instead. Both tiers grow by {@link PosedSkinnedMesh.tolerance}'s
 * float32 bound, so culling and framing never cut a vertex the GPU draws.
 *
 * Precision: the CPU blend runs in double precision and agrees with the
 * engine's `skinMesh` to double rounding; the cache stores float32, which adds
 * at most 2^-24 of a coordinate. The GPU evaluates the same blend in float32
 * over float32 matrices. `boundSkinRounding` counts its roundings from the
 * precision that GLSL ES 3.00 states for each operation, in any order of work that
 * it allows. An attached skin is blended
 * in the world, so the bound grows with its distance from the origin.
 *
 * Where the rotations of a vertex cancel to the float32 rounding, it follows its
 * heaviest joint, here as in the shader. Near that limit the shader may decide
 * otherwise, and the engine takes the narrower limit of double precision. So
 * {@link PosedSkinnedMesh.decides} tells whether the pose holds for the picture
 * and for the body, and a reader reports a pose that does not as unread.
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

  /** Precision of the materials when the current culling sphere was written. */
  private sphereHighPrecision: boolean = true;

  /** Lazily allocated per-mesh scratch for single-vertex skin queries and raycasts. */
  private queryWorkspace: ISkinQueryWorkspace | undefined;

  private readQueryWorkspace(): ISkinQueryWorkspace {
    return (this.queryWorkspace ??= {
      joints: new Float64Array(0),
      offsets: new Int32Array(0),
      result: new Float64Array(3),
      sphere: new THREE.Sphere(),
    });
  }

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
   * mesh's CPU result, metres in the mesh frame: the worst case of the shader's
   * roundings over the transforms of this pose. Zero for an empty mesh.
   *
   * It grows with the distance of the skin and its joints from the origin of the
   * world. It is no bound where rotations nearly cancel, so ask
   * {@link PosedSkinnedMesh.decides} before reading a place within it.
   *
   * @param of `body` asks for the distance along an axis to the engine's own
   *   blend in double precision, which the shader does not touch.
   */
  public tolerance(of: "picture" | "body" = "picture"): number {
    evaluateSkinPose(this.cpu, true);
    return of === "body" ? this.cpu.bodyError : this.cpu.padding;
  }

  /**
   * Whether the posed vertices are those of the picture, as the shader draws
   * them, or those of the body, as the engine blends them in double precision.
   *
   * It is false where rotations that one vertex blends nearly cancel. The picture
   * is also undecided where the skin stands so far from the origin of the world
   * that the rounding of the shader could be seen on its body, and where a material
   * asks for a shader below `highp`, whose rounding nothing bounds. A reader
   * then reports the skin as unread, because a bound that wide would pass any check.
   */
  public decides(of: "picture" | "body"): boolean {
    if (of === "picture" && !drawsInHighPrecision(this.material)) return false;
    evaluateSkinPose(this.cpu, true);
    return this.cpu.certain[of];
  }

  /**
   * Mark the pose possibly changed: the next query checks the key and both
   * bounds recompute. Call it after writing bones or morph influences. It
   * also takes over the weights that this mesh follows on another piece.
   */
  public invalidatePose(): void {
    for (const { from, at, to } of FOLLOWED_MORPH_WEIGHTS.get(this) ?? [])
      this.morphTargetInfluences![to] = from[at]!;
    this.cpu.palettePending = true;
    PosedSkinnedMesh.clearBounds(this);
  }

  /**
   * Update world matrices as Three does. A part skin then invalidates only if
   * its bind, joint part transforms or followed morph weights actually changed.
   * Any other skin drops its bounds if the mesh moved in the world.
   */
  public override updateMatrixWorld(force?: boolean): void {
    super.updateMatrixWorld(force);
    this.refreshSkinBounds();
  }

  private refreshSkinBounds(): void {
    const bounds: INullableSkinnedBounds = this;
    if (
      bounds.boundingSphere !== null &&
      this.sphereHighPrecision !== drawsInHighPrecision(this.material)
    )
      bounds.boundingSphere = null;
    if (readPartSkin(this)) this.invalidatePartSkinIfChanged();
    else this.clearMovedBounds();
  }

  /**
   * Clear bounds that were padded for another place of the mesh in the world.
   *
   * A mesh that moves together with its bones keeps its pose, so its writer has
   * nothing to invalidate, but the shader rounds by the distance from the origin
   * of the world. The next reader makes the bounds again, the sphere from the
   * joints alone. The comparison is with the matrix that the bounds were made
   * from, because every query that makes bounds first brings it up to date.
   */
  private clearMovedBounds(): void {
    const bounds: INullableSkinnedBounds = this;
    if (bounds.boundingBox === null && bounds.boundingSphere === null) return;
    if (!sameElements(this.cpu.matrices, 16, this.bindMatrixInverse.elements))
      PosedSkinnedMesh.clearBounds(this);
  }

  /**
   * Three updates the inverse bind only in `updateMatrixWorld`. A placement
   * query can use this path alone before asking for the pose or its bounds.
   */
  public override updateWorldMatrix(
    updateParents: boolean,
    updateChildren: boolean,
    force?: boolean,
  ): void {
    super.updateWorldMatrix(updateParents, updateChildren, force);
    if (this.bindMode === THREE.AttachedBindMode)
      this.bindMatrixInverse.copy(this.matrixWorld).invert();
    else if (this.bindMode === THREE.DetachedBindMode)
      this.bindMatrixInverse.copy(this.bindMatrix).invert();
    this.refreshSkinBounds();
  }

  private invalidatePartSkinIfChanged(): void {
    let morphChanged: boolean = false;
    for (const { from, at, to } of FOLLOWED_MORPH_WEIGHTS.get(this) ?? []) {
      const next: number = from[at]!;
      if (!Object.is(this.morphTargetInfluences![to], next)) {
        this.morphTargetInfluences![to] = next;
        morphChanged = true;
      }
    }
    const bounds: INullableSkinnedBounds = this;
    if (
      !morphChanged &&
      this.cpu.palettePending &&
      bounds.boundingBox === null &&
      bounds.boundingSphere === null
    )
      return;
    if (morphChanged || this.partSkinMatricesChanged()) {
      this.cpu.palettePending = true;
      PosedSkinnedMesh.clearBounds(this);
    }
  }

  private partSkinMatricesChanged(): boolean {
    const { cpu } = this;
    if (
      cpu.skin === null ||
      cpu.paletteSkeleton !== this.skeleton ||
      cpu.paletteMethod !== this.method
    )
      return true;
    const used: Int32Array = cpu.skin.used;
    const matrices: Float64Array = cpu.matrices;
    if (matrices.length !== (2 + 2 * used.length) * 16) return true;
    if (!sameElements(matrices, 0, this.bindMatrix.elements)) return true;
    if (!sameElements(matrices, 16, this.bindMatrixInverse.elements))
      return true;
    const skeleton: THREE.Skeleton = this.skeleton;
    for (let i: number = 0; i < used.length; ++i) {
      const slot: number = used[i]!;
      const at: number = 32 + i * 32;
      if (
        !sameElements(
          matrices,
          at,
          (skeleton.bones[slot]?.matrixWorld ?? SKIN_IDENTITY_MATRIX).elements,
        )
      )
        return true;
      if (
        !sameElements(
          matrices,
          at + 16,
          (skeleton.boneInverses[slot] ?? SKIN_IDENTITY_MATRIX).elements,
        )
      )
        return true;
    }
    return false;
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
      mesh.geometry.getAttribute !== SKIN_STOCK_GEOMETRY_ATTRIBUTE
    )
      return undefined;

    evaluateSkinPose(mesh.cpu, true);
    const { posed, bodyError }: ISkinPose = mesh.cpu;
    return {
      read: (index: number, target: THREE.Vector3): THREE.Vector3 =>
        target.fromArray(posed, index * 3),
      tolerance: bodyError,
    };
  }

  /**
   * Scale each vertex's weights to the sum one over all its influences, where
   * three.js counts only the four of the attributes.
   */
  public override normalizeSkinWeights(): void {
    normalizeGeometrySkinWeights(this.geometry);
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
    if (
      this.method !== "dual-quaternion" &&
      readSkinRest(this.geometry) === undefined
    )
      return super.applyBoneTransform(index, target);
    const { firsts, joints, weights }: ISkinPoseSkin = prepareSkinPoseSkin(
      this.cpu,
    );
    const first: number = firsts[index]!;
    const width: number = firsts[index + 1]! - first;
    const query: ISkinQueryWorkspace = this.readQueryWorkspace();
    if (query.offsets.length < width) {
      query.joints = new Float64Array(width * SKIN_JOINT_STRIDE);
      query.offsets = Int32Array.from(
        { length: width },
        (_: unknown, k: number): number => k * SKIN_JOINT_STRIDE,
      );
    }
    const skeleton: DualQuaternionSkeleton | null =
      this.method === "dual-quaternion" && isDualQuaternionSkeleton(this.skeleton)
        ? this.skeleton
        : null;
    skeleton?.prepareJoints(this.bindMatrix, this.bindMatrixInverse);
    for (let k: number = 0; k < width; ++k) {
      const joint: number = joints[first + k]! / SKIN_JOINT_STRIDE;
      writeSkinJoint(
        this,
        joint,
        query.joints,
        k * SKIN_JOINT_STRIDE,
        this.cpu.jointMatrix,
        this.cpu.jointRotation,
      );
      skeleton?.turnJoint(joint, query.joints, k * SKIN_JOINT_STRIDE + 16);
    }
    blendSkinVertex(
      query.joints,
      query.offsets,
      weights.subarray(first, first + width),
      0,
      width,
      this.method === "dual-quaternion",
      target.x,
      target.y,
      target.z,
      !isVector4(target) || target.w !== 0,
      query.result,
      0,
    );
    target.x = query.result[0]!;
    target.y = query.result[1]!;
    target.z = query.result[2]!;
    return target;
  }

  /** Exact posed local box of the current key, grown by {@link tolerance}. */
  public override computeBoundingBox(): void {
    evaluateSkinPose(this.cpu, true);
    this.writeBoundingBox();
  }

  private writeBoundingBox(): void {
    const bounds: Pick<INullableSkinnedBounds, "boundingBox"> = this;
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
    const bounds: Pick<INullableSkinnedBounds, "boundingSphere"> = this;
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
    this.sphereHighPrecision = drawsInHighPrecision(this.material);
    if (!sphere.isEmpty() && !this.sphereHighPrecision)
      sphere.radius = Infinity;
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
    const query: ISkinQueryWorkspace = this.readQueryWorkspace();
    query.sphere.copy(this.boundingSphere).applyMatrix4(this.matrixWorld);
    if (!raycaster.ray.intersectsSphere(query.sphere)) return;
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

function sameElements(
  saved: Float64Array,
  offset: number,
  elements: readonly number[],
): boolean {
  for (let i: number = 0; i < 16; ++i)
    if (!Object.is(saved[offset + i], elements[i])) return false;
  return true;
}

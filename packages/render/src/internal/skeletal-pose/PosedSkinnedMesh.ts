import type { IAutoMovieMeshSkin } from "@automovie/interface";
import * as THREE from "three";

import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";
import { isVector4 } from "../three-kinds/isVector4";
import { FOLLOWED_MORPH_WEIGHTS } from "./FOLLOWED_MORPH_WEIGHTS";
import type { INullableSkinnedBounds } from "./INullableSkinnedBounds";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinQueryWorkspace } from "./ISkinQueryWorkspace";
import type { ISkinnedVertexRead } from "./ISkinnedVertexRead";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { SKIN_STOCK_GEOMETRY_ATTRIBUTE } from "./SKIN_STOCK_GEOMETRY_ATTRIBUTE";
import { SKIN_STRETCH_STRIDE } from "./SKIN_STRETCH_STRIDE";
import { blendDualSkinVertex } from "./blendDualSkinVertex";
import { blendDualSkinVertex8 } from "./blendDualSkinVertex8";
import { blendLinearSkinVertex8 } from "./blendLinearSkinVertex8";
import { createSkinPose } from "./createSkinPose";
import { encloseSkinPose } from "./encloseSkinPose";
import { evaluateSkinPose } from "./evaluateSkinPose";
import { isHelperStretchSkeleton } from "./isHelperStretchSkeleton";
import { readPartSkin } from "./readPartSkin";
import { resetSkinPose } from "./resetSkinPose";
import { writeSkinJoint } from "./writeSkinJoint";
import { writeSkinStretch } from "./writeSkinStretch";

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
 * inputs. Repeated point queries follow the writer's pose revision. A part
 * skin's joints are its model's own parts, which writers move as plain
 * objects, so it invalidates itself on every world update instead.
 *
 * Bounds come in two tiers. The box is the exact CPU extent of the cache. The
 * sphere, which frustum culling, shadow culling and Three's raycast prefilter
 * read every frame, is derived from the joints alone: dual quaternion blending
 * commutes with a rigid change of frame on either side (Kavan et al. 2008), so
 * with the rest sphere `(c, r)` of the vertices, every posed vertex lies within
 * `r + max_k |K_k c - K_a c| / m` of the anchor joint's image `K_a c`, where
 * `m`, the least `|q_k . q_l|` over the weighted joints, bounds the blended
 * rotation's norm from below because the aligned weights sum to one; a linear
 * blend is a convex combination of rigid images and needs no `m`. Relative and
 * sparse GPU morph targets expand `r` conservatively by `sum_t |w_t| * R_t`
 * from cached per-target maxima `R_t = max_v ||delta_{t,v}||` in `O(T_active)`
 * time, keeping expressive/speech playback free of per-vertex CPU skinning.
 * When `m` falls to 0.25 or below, or an absolute stock morph is live, the
 * sphere is the exact one instead. Both tiers grow by {@link PosedSkinnedMesh.tolerance}'s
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

  /** Lazily allocated per-mesh scratch for single-vertex skin queries and raycasts. */
  private queryWorkspace: ISkinQueryWorkspace | undefined;

  private readQueryWorkspace(): ISkinQueryWorkspace {
    return (this.queryWorkspace ??= {
      index: new THREE.Vector4(),
      weight: new THREE.Vector4(),
      inverseBind: new THREE.Matrix4(),
      joints4: new Float64Array(4 * SKIN_JOINT_STRIDE),
      stretch4: new Float64Array(4 * SKIN_STRETCH_STRIDE),
      joints8: new Float64Array(8 * SKIN_JOINT_STRIDE),
      stretch8: new Float64Array(8 * SKIN_STRETCH_STRIDE),
      ids8: new Int32Array(8),
      weights8: new Float64Array(8),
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
   * Update world matrices as Three does. A part skin then marks its pose
   * possibly changed: its joints are sibling parts, which a transform writer
   * moves without knowing the skin.
   */
  public override updateMatrixWorld(force?: boolean): void {
    super.updateMatrixWorld(force);
    if (readPartSkin(this)) this.invalidatePose();
  }

  /** Update world matrices as Three does, marking a part skin as above. */
  public override updateWorldMatrix(
    updateParents: boolean,
    updateChildren: boolean,
  ): void {
    super.updateWorldMatrix(updateParents, updateChildren);
    if (readPartSkin(this)) this.invalidatePose();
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
    const { posed, padding }: ISkinPose = mesh.cpu;
    return {
      read: (index: number, target: THREE.Vector3): THREE.Vector3 =>
        target.fromArray(posed, index * 3),
      tolerance: padding,
    };
  }

  /**
   * Normalize per-vertex skin weights across all active influence slots
   * (4 by default, or 8 when `skinWeight1` is present). Three's stock
   * `SkinnedMesh.normalizeSkinWeights` only visits `skinWeight` (slots 0..3)
   * and would corrupt eight-slot sums.
   */
  public override normalizeSkinWeights(): void {
    if (!this.geometry.hasAttribute("skinWeight1")) {
      super.normalizeSkinWeights();
      return;
    }
    const w0: THREE.BufferAttribute = readBufferAttribute(
      this.geometry,
      "skinWeight",
    );
    const w1: THREE.BufferAttribute = readBufferAttribute(
      this.geometry,
      "skinWeight1",
    );
    for (let i: number = 0; i < w0.count; ++i) {
      const a0: number = w0.getX(i);
      const a1: number = w0.getY(i);
      const a2: number = w0.getZ(i);
      const a3: number = w0.getW(i);
      const b0: number = w1.getX(i);
      const b1: number = w1.getY(i);
      const b2: number = w1.getZ(i);
      const b3: number = w1.getW(i);
      const sum: number =
        Math.abs(a0) +
        Math.abs(a1) +
        Math.abs(a2) +
        Math.abs(a3) +
        Math.abs(b0) +
        Math.abs(b1) +
        Math.abs(b2) +
        Math.abs(b3);
      if (sum === 0) {
        w0.setXYZW(i, 1, 0, 0, 0);
        w1.setXYZW(i, 0, 0, 0, 0);
      } else if (sum !== 1) {
        const inv: number = 1 / sum;
        w0.setXYZW(i, a0 * inv, a1 * inv, a2 * inv, a3 * inv);
        w1.setXYZW(i, b0 * inv, b1 * inv, b2 * inv, b3 * inv);
      }
    }
    w0.needsUpdate = true;
    w1.needsUpdate = true;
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
    const eightSlot: boolean =
      this.geometry.hasAttribute("skinIndex1") &&
      this.geometry.hasAttribute("skinWeight1");
    if (this.method !== "dual-quaternion" && !eightSlot)
      return super.applyBoneTransform(index, target);
    const query: ISkinQueryWorkspace = this.readQueryWorkspace();
    query.index.fromBufferAttribute(
      readBufferAttribute(this.geometry, "skinIndex"),
      index,
    );
    query.weight.fromBufferAttribute(
      readBufferAttribute(this.geometry, "skinWeight"),
      index,
    );
    const point: boolean = !isVector4(target) || target.w !== 0;
    if (eightSlot) {
      const idx1: THREE.BufferAttribute = readBufferAttribute(
        this.geometry,
        "skinIndex1",
      );
      const wgt1: THREE.BufferAttribute = readBufferAttribute(
        this.geometry,
        "skinWeight1",
      );
      const joints: Float64Array = query.joints8;
      const stretched: boolean =
        this.method === "dual-quaternion" &&
        isHelperStretchSkeleton(this.skeleton);
      if (stretched) query.inverseBind.copy(this.bindMatrix).invert();
      const ids: Int32Array = query.ids8;
      ids[0] = query.index.x;
      ids[1] = query.index.y;
      ids[2] = query.index.z;
      ids[3] = query.index.w;
      ids[4] = idx1.getX(index);
      ids[5] = idx1.getY(index);
      ids[6] = idx1.getZ(index);
      ids[7] = idx1.getW(index);
      const wgts: Float64Array = query.weights8;
      wgts[0] = query.weight.x;
      wgts[1] = query.weight.y;
      wgts[2] = query.weight.z;
      wgts[3] = query.weight.w;
      wgts[4] = wgt1.getX(index);
      wgts[5] = wgt1.getY(index);
      wgts[6] = wgt1.getZ(index);
      wgts[7] = wgt1.getW(index);
      for (let k: number = 0; k < 8; ++k) {
        writeSkinJoint(
          this,
          ids[k]!,
          joints,
          k * SKIN_JOINT_STRIDE,
          this.cpu.jointMatrix,
          this.cpu.jointRotation,
        );
        if (stretched)
          writeSkinStretch(
            this,
            query.inverseBind,
            ids[k]!,
            query.stretch8,
            k * SKIN_STRETCH_STRIDE,
            this.cpu.jointMatrix,
          );
      }
      if (this.method === "dual-quaternion")
        blendDualSkinVertex8(
          joints,
          SKIN_QUERY_OFFSETS_8,
          wgts,
          target.x,
          target.y,
          target.z,
          point,
          query.result,
          0,
          stretched ? query.stretch8 : null,
        );
      else
        blendLinearSkinVertex8(
          joints,
          SKIN_QUERY_OFFSETS_8,
          wgts,
          target.x,
          target.y,
          target.z,
          query.result,
          0,
          point,
        );
      target.x = query.result[0]!;
      target.y = query.result[1]!;
      target.z = query.result[2]!;
      return target;
    }
    const stretched: boolean = isHelperStretchSkeleton(this.skeleton);
    if (stretched) query.inverseBind.copy(this.bindMatrix).invert();
    for (let k: number = 0; k < 4; ++k) {
      writeSkinJoint(
        this,
        query.index.getComponent(k),
        query.joints4,
        k * SKIN_JOINT_STRIDE,
        this.cpu.jointMatrix,
        this.cpu.jointRotation,
      );
      if (stretched)
        writeSkinStretch(
          this,
          query.inverseBind,
          query.index.getComponent(k),
          query.stretch4,
          k * SKIN_STRETCH_STRIDE,
          this.cpu.jointMatrix,
        );
    }
    blendDualSkinVertex(
      query.joints4,
      0,
      SKIN_JOINT_STRIDE,
      2 * SKIN_JOINT_STRIDE,
      3 * SKIN_JOINT_STRIDE,
      query.weight.x,
      query.weight.y,
      query.weight.z,
      query.weight.w,
      target.x,
      target.y,
      target.z,
      point,
      query.result,
      0,
      stretched ? query.stretch4 : null,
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
const SKIN_QUERY_OFFSETS_8: Int32Array = Int32Array.from(
  { length: 8 },
  (_: unknown, k: number): number => k * SKIN_JOINT_STRIDE,
);

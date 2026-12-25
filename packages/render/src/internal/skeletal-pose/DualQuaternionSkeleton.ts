import * as THREE from "three";

import type { IBoneTurn } from "./IBoneTurn";
import { listBoneTurns } from "./listBoneTurns";
import { readRigidTurn } from "./readRigidTurn";

/**
 * A skeleton laid out for the dual quaternion shader: each joint's rigid
 * transform and its rotation as a quaternion.
 *
 * With `N` bones the texture holds `N` rigid matrices, as Three's skeleton does,
 * and then `N` quaternions of one texel each. Row 3 of a rigid matrix is free:
 * its column 1 holds the texel of the quaternion, so the shader reads a plain
 * Three skeleton, which has a zero there, from the matrix alone.
 *
 * A quaternion and its negative are the same rotation, but a blend of two
 * rotations goes the short or the long way round by their signs. Each bone
 * takes the side of the bone it hangs on, once for the pose. All vertices
 * between the two then turn the same way, however far the joint turns.
 *
 * It is a class because Three's renderer reaches the bone texture only
 * through the skeleton's overridden `computeBoneTexture` and `update`.
 */
export class DualQuaternionSkeleton extends THREE.Skeleton {
  /** This class's literal type flag, as three.js flags its own classes. */
  public readonly isDualQuaternionSkeleton = true as const;

  /** The bones, each after the one whose side it takes. */
  private turns: readonly IBoneTurn[];

  /** Each slot's place in `turns`. */
  private readonly places: Int32Array;

  /** Rotation of the inverse bind of the mesh that reads its joints now. */
  private readonly left: THREE.Quaternion = new THREE.Quaternion();

  /** Rotation of that mesh's bind. */
  private readonly right: THREE.Quaternion = new THREE.Quaternion();

  /** Reusable scratch. */
  private readonly rotation: THREE.Quaternion = new THREE.Quaternion();

  /** Reusable scratch. */
  private readonly matrix: THREE.Matrix4 = new THREE.Matrix4();

  /**
   * @param bones The rigid bones, one per skin joint.
   * @param boneInverses The inverse binds; omitted, from the bones' current
   *   worlds, as Three's skeleton computes them.
   */
  public constructor(
    bones: THREE.Bone[] = [],
    boneInverses?: THREE.Matrix4[],
  ) {
    super(bones, boneInverses);
    this.boneMatrices = new Float32Array(bones.length * 20);
    this.turns = listBoneTurns(
      this.bones,
      this.boneInverses,
      boneInverses === undefined,
    );
    const places: Map<THREE.Bone, number> = new Map(
      this.turns.map(({ bone }: IBoneTurn, k: number): [THREE.Bone, number] => [
        bone,
        k,
      ]),
    );
    this.places = Int32Array.from(
      this.bones,
      (bone: THREE.Bone): number => places.get(bone)!,
    );
  }

  /**
   * Follow a rest shape update that rewrote `boneInverses` in place (#5154):
   * every bone's rotation at bind.
   *
   * @param restWorld The new bind world of a bone without a slot.
   */
  public refreshBinds(restWorld: (bone: THREE.Bone) => THREE.Matrix4): void {
    for (const { bone, slot, rest } of this.turns)
      if (slot < 0) readRigidTurn(restWorld(bone), rest, this.matrix).invert();
      else readRigidTurn(this.boneInverses[slot]!, rest, this.matrix);
  }

  /**
   * Take the bones' current rotations for a mesh whose joints
   * {@link turnJoint} then turns.
   */
  public prepareJoints(
    bindMatrix: THREE.Matrix4,
    bindMatrixInverse: THREE.Matrix4,
  ): void {
    this.turnBones();
    readRigidTurn(bindMatrixInverse, this.left, this.matrix);
    readRigidTurn(bindMatrix, this.right, this.matrix);
  }

  /**
   * Turn slot `j`'s entry of a joint table, a rotation and its dual part from
   * `at` on, to the side its bone has.
   *
   * @returns Whether the entry changed.
   */
  public turnJoint(j: number, out: Float64Array, at: number): boolean {
    const side: THREE.Quaternion = this.rotation
      .multiplyQuaternions(this.left, this.turns[this.places[j]!]!.turn)
      .multiply(this.right);
    if (
      side.x * out[at]! +
        side.y * out[at + 1]! +
        side.z * out[at + 2]! +
        side.w * out[at + 3]! >=
      0
    )
      return false;
    for (let k: number = at; k < at + 8; ++k) out[k] = -out[k]!;
    return true;
  }

  /** Write every bone's rotation from bind to pose, on one side with its own. */
  private turnBones(): void {
    for (const { bone, above, rest, turn } of this.turns) {
      readRigidTurn(bone.matrixWorld, turn, this.matrix).multiply(rest);
      if (above >= 0 && turn.dot(this.turns[above]!.turn) < 0)
        turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
    }
  }

  /** Room for the rigid matrices and the quaternions. */
  public override computeBoneTexture(): this {
    let size: number = Math.sqrt(this.bones.length * 5);
    size = Math.max(Math.ceil(size / 4) * 4, 4);
    const matrices: Float32Array = new Float32Array(size * size * 4);
    matrices.set(this.boneMatrices!);
    const texture: THREE.DataTexture = new THREE.DataTexture(
      matrices,
      size,
      size,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    texture.needsUpdate = true;
    this.boneMatrices = matrices;
    this.boneTexture = texture;
    return this;
  }

  /** The rigid matrices, then each slot's quaternion. */
  public override update(): void {
    super.update();
    this.turnBones();
    const matrices: Float32Array = this.boneMatrices!;
    const n: number = this.bones.length;
    for (let j: number = 0; j < n; ++j) {
      const texel: number = 4 * n + j;
      this.turns[this.places[j]!]!.turn.toArray(matrices, texel * 4);
      matrices[j * 16 + 7] = texel;
    }
  }

  public override clone(): DualQuaternionSkeleton {
    const copy: DualQuaternionSkeleton = new DualQuaternionSkeleton(
      this.bones,
      this.boneInverses,
    );
    // The binds of the bones between the slots are known here alone.
    copy.turns = this.turns.map(
      (entry: IBoneTurn): IBoneTurn => ({
        ...entry,
        rest: entry.rest.clone(),
        turn: entry.turn.clone(),
      }),
    );
    copy.places.set(this.places);
    return copy;
  }
}

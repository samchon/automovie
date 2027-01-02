import * as THREE from "three";

import type { IBoneTurn } from "./IBoneTurn";
import { listBoneTurns } from "./listBoneTurns";
import { readRigidTurn } from "./readRigidTurn";
import { readSignedScale } from "./readSignedScale";

/**
 * A skeleton laid out for the dual quaternion shader: each joint's rigid
 * transform as a matrix and as a finished dual quaternion.
 *
 * With `N` bones the texture begins with `N` rigid matrices, as Three's skeleton
 * does, and ends with the joints for the blend. Its last texel holds the signed
 * scale `s` that all joints share and the number 2, which stands in no last
 * texel of a plain Three skeleton. Counted back from there, joint `j` has its
 * rotation at `2 j + 1` and its dual part at `2 j + 2`, so that a point `p` goes
 * to `s (R p + t)`. The shader then makes no quaternion from a matrix, for which
 * every vertex would read all four columns of each of its joints.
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

  /** Snapshot of the bone worlds and inverses last packed into `boneMatrices`. */
  private lastInputs: Float64Array = new Float64Array(0);

  /** Whether `boneMatrices` holds an up-to-date pack for `lastInputs`. */
  private packed: boolean = false;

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
    // Three updates a skeleton before it asks for the first texture of it, so the
    // room has the size of the texture from the start.
    const size: number = Math.max(
      Math.ceil(Math.sqrt(bones.length * 6 + 1) / 4) * 4,
      4,
    );
    this.boneMatrices = new Float32Array(size * size * 4);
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
    this.packed = false;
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

  /** The texture over the numbers that {@link update} writes. */
  public override computeBoneTexture(): this {
    const size: number = Math.sqrt(this.boneMatrices!.length / 4);
    const texture: THREE.DataTexture = new THREE.DataTexture(
      this.boneMatrices as Float32Array<ArrayBuffer>,
      size,
      size,
      THREE.RGBAFormat,
      THREE.FloatType,
    );
    texture.needsUpdate = true;
    this.boneTexture = texture;
    return this;
  }

  /** The rigid matrices, then each slot's dual quaternion from the end on. */
  public override update(): void {
    const n: number = this.bones.length;
    const total: number = (this.turns.length + n) * 16;
    let unchanged: boolean = this.packed && this.lastInputs.length === total;
    if (this.lastInputs.length !== total) this.lastInputs = new Float64Array(total);
    let offset: number = 0;
    for (const { bone } of this.turns) {
      const elements: readonly number[] = bone.matrixWorld.elements;
      for (let k: number = 0; k < 16; ++k, ++offset) {
        const value: number = elements[k]!;
        if (unchanged && Object.is(this.lastInputs[offset], value)) continue;
        unchanged = false;
        this.lastInputs[offset] = value;
      }
    }
    for (let j: number = 0; j < n; ++j) {
      const elements: readonly number[] = this.boneInverses[j]!.elements;
      for (let k: number = 0; k < 16; ++k, ++offset) {
        const value: number = elements[k]!;
        if (unchanged && Object.is(this.lastInputs[offset], value)) continue;
        unchanged = false;
        this.lastInputs[offset] = value;
      }
    }
    if (unchanged) return;
    this.packed = true;
    super.update();
    this.turnBones();
    const numbers: Float32Array = this.boneMatrices!;
    const last: number = numbers.length - 4;
    if (n === 0) return;
    const scale: number = readSignedScale(numbers);
    numbers[last] = scale;
    numbers[last + 3] = 2;
    for (let j: number = 0; j < n; ++j) {
      const { x, y, z, w }: THREE.Quaternion = this.turns[this.places[j]!]!.turn;
      const at: number = last - 8 * j - 4;
      numbers[at] = x;
      numbers[at + 1] = y;
      numbers[at + 2] = z;
      numbers[at + 3] = w;
      // Half the product of the way of the joint, over the scale, and its rotation.
      const a: number = numbers[16 * j + 12]! / (2 * scale);
      const b: number = numbers[16 * j + 13]! / (2 * scale);
      const c: number = numbers[16 * j + 14]! / (2 * scale);
      numbers[at - 4] = w * a + b * z - c * y;
      numbers[at - 3] = w * b + c * x - a * z;
      numbers[at - 2] = w * c + a * y - b * x;
      numbers[at - 1] = -(a * x + b * y + c * z);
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

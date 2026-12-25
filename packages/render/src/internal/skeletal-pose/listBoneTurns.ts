import * as THREE from "three";

import { isBone } from "../three-kinds/isBone";
import type { IBoneTurn } from "./IBoneTurn";
import { readRigidTurn } from "./readRigidTurn";

/**
 * List a skeleton's bones, each after the bone it hangs on.
 *
 * A bone that hangs on no other, such as one that stands for a part of the
 * model, comes after the one before it in the skeleton, so the parts of a
 * chain keep to one side as bones do.
 *
 * @param bones The skeleton's bones, one per slot.
 * @param boneInverses Their inverse binds.
 * @param bound Whether the bones stand at bind now. The bones between and
 *   above the slots are then listed too, and otherwise passed over, because
 *   nothing tells their bind.
 */
export function listBoneTurns(
  bones: readonly THREE.Bone[],
  boneInverses: readonly THREE.Matrix4[],
  bound: boolean,
): IBoneTurn[] {
  const scratch: THREE.Matrix4 = new THREE.Matrix4();
  const slots: Map<THREE.Object3D, number> = new Map();
  for (let j: number = bones.length - 1; j >= 0; --j) slots.set(bones[j]!, j);
  const places: Map<THREE.Bone, number> = new Map();
  const turns: IBoneTurn[] = [];
  let free: number = -1;

  function visit(bone: THREE.Bone): number {
    const known: number | undefined = places.get(bone);
    if (known !== undefined) return known;
    let parent: THREE.Object3D | null = bone.parent;
    while (parent !== null && isBone(parent) && !bound && !slots.has(parent))
      parent = parent.parent;
    const hangs: boolean = parent !== null && isBone(parent);
    const above: number = hangs ? visit(parent as THREE.Bone) : free;
    const place: number = turns.length;
    if (!hangs) free = place;
    const slot: number = slots.get(bone) ?? -1;
    const rest: THREE.Quaternion = new THREE.Quaternion();
    if (slot < 0) readRigidTurn(bone.matrixWorld, rest, scratch).invert();
    else readRigidTurn(boneInverses[slot]!, rest, scratch);
    turns.push({ bone, slot, above, rest, turn: new THREE.Quaternion() });
    places.set(bone, place);
    return place;
  }

  for (const bone of bones) visit(bone);
  return turns;
}

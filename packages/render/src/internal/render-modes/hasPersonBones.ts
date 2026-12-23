import { PERSON_BONES } from "./PERSON_BONES";

/** Whether any of a skeleton's bones is one the human keypoints read. */
export function hasPersonBones(bones: ReadonlySet<string>): boolean {
  return PERSON_BONES.some((bone: string): boolean => bones.has(bone));
}

import type { ISkinInfluences } from "./ISkinInfluences";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";

/**
 * List every two joints that some vertex blends, once each, two by two in a row.
 */
export function listBlendedJoints(
  { firsts, joints, used }: Pick<ISkinInfluences, "firsts" | "joints" | "used">,
): Int32Array {
  const count: number = used.length;
  const places: Int32Array = new Int32Array((used.at(-1) ?? -1) + 1);
  for (let place: number = 0; place < count; ++place)
    places[used[place]!] = place;
  const blended: Uint8Array = new Uint8Array(count * count);
  for (let vertex: number = 0; vertex + 1 < firsts.length; ++vertex)
    for (let i: number = firsts[vertex]!; i < firsts[vertex + 1]!; ++i) {
      const row: number = places[joints[i]! / SKIN_JOINT_STRIDE]! * count;
      for (let j: number = firsts[vertex]!; j < firsts[vertex + 1]!; ++j)
        blended[row + places[joints[j]! / SKIN_JOINT_STRIDE]!] = 1;
    }
  const pairs: number[] = [];
  for (let a: number = 0; a < count; ++a)
    for (let b: number = a + 1; b < count; ++b)
      if (blended[a * count + b] === 1) pairs.push(used[a]!, used[b]!);
  return Int32Array.from(pairs);
}

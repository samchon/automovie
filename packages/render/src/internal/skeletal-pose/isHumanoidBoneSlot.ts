import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HUMANOID_BONE_SLOTS } from "./HUMANOID_BONE_SLOTS";

/** Whether a name is a supported humanoid bone slot. */
export function isHumanoidBoneSlot(
  text: string,
): text is AutoMovieHumanoidBone {
  return HUMANOID_BONE_SLOTS.has(text);
}

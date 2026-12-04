import { HUMANOID_BONE_SLOT_SET } from "./AutomovieHumanoidBoneSlotsData";

/*
 * The names of every humanoid bone slot, for membership checks.
 */
export const AUTOMOVIE_HUMANOID_BONE_SLOTS: ReadonlySet<string> = new Set(
  Object.keys(HUMANOID_BONE_SLOT_SET),
);

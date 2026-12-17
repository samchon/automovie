import type { IHumanSwungLegLegBone } from "./IHumanSwungLegLegBone";

/**
 * A leg's bones laid out by their index in the rig.
 */
export function humanSwungLegLegAt(
  list: readonly IHumanSwungLegLegBone[],
): (IHumanSwungLegLegBone | undefined)[] {
  const at: (IHumanSwungLegLegBone | undefined)[] = [];
  for (const leg of list) at[leg.index] = leg;
  return at;
}

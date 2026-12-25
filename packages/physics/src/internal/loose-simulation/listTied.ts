import type { ILoosePose } from "./ILoosePose";
import type { ILooseTies } from "./ILooseTies";

/**
 * List the loose coordinates of a body that a tie alone holds at one value, by their number among all loose ones.
 * No drive works against it.
 */
export function listTied(
  { rig, numbers, slack }: ILoosePose,
  ties: ILooseTies,
): readonly number[] {
  if (ties.rig === rig) return [];
  return slack.flatMap((number) => {
    const coupling = ties.rig.couplings[number];
    return coupling.type === "sum" &&
      coupling.coordinates.length === 1 &&
      coupling.least === coupling.most &&
      numbers[coupling.coordinates[0]] >= 0
      ? [numbers[coupling.coordinates[0]]]
      : [];
  });
}

import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import type { IGrip } from "./prepare-couple-human-simulation-grips/IGrip";
import { prepareHumanSimulationGripGroups } from "./prepareHumanSimulationGripGroups";

/** Read one performer's component of mutual simulation grips. */
export function prepareCoupleHumanSimulationGrips(
  grips: readonly IGrip[],
  releases: readonly number[],
  members: readonly Pick<IHumanSimulationMember, "subject">[],
  place: number,
): (step: number) => string | undefined {
  const groups: ReturnType<typeof prepareHumanSimulationGripGroups> =
    prepareHumanSimulationGripGroups(grips, releases, members);
  return (step: number): string | undefined => groups(step)[place];
}

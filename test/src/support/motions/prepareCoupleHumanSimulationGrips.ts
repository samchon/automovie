import type { IHumanSimulationMember } from "../../../../packages/motions/src/internal/simulation-playback/IHumanSimulationMember";
import type { IGrip as IHumanSimulationGrip } from "../../../../packages/motions/src/internal/simulation-playback/bind-human-simulation-grips/IGrip";
import { prepareHumanSimulationGripGroups } from "../../../../packages/motions/src/internal/simulation-playback/prepareHumanSimulationGripGroups";

/**
 * The coupled group one simulated performer is fitted with at a step, read
 * from the window's grip groups (`prepareHumanSimulationGripGroups`).
 *
 * Performers who grip each other while both still track form one group per
 * connected set; a one-way grip forms none. The label names the group's
 * members, so a step's group is the same string wherever it holds.
 *
 * @param grips Every grip of the window.
 * @param releases Each member's release step, in the window's order.
 * @param members The simulated performers, in the window's order.
 * @param place The performer's place among them.
 * @returns Of a step, the performer's group label; none outside a group.
 */
export function prepareCoupleHumanSimulationGrips(
  grips: readonly prepareCoupleHumanSimulationGrips.IGrip[],
  releases: readonly number[],
  members: readonly Pick<IHumanSimulationMember, "subject">[],
  place: number,
): (step: number) => string | undefined {
  const groups: (step: number) => readonly (string | undefined)[] =
    prepareHumanSimulationGripGroups(grips, releases, members);
  return (step: number): string | undefined => groups(step)[place];
}

export declare namespace prepareCoupleHumanSimulationGrips {
  /** A grip's two performers and its steps. */
  export type IGrip = Pick<
    IHumanSimulationGrip,
    "gripper" | "gripped" | "start" | "end"
  >;
}

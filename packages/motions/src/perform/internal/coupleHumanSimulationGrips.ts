import { AutoMovieEngineText } from "@automovie/engine";

import type { IHumanSimulationMember } from "./IHumanSimulationMember";
import type { bindHumanSimulationGrips } from "./bindHumanSimulationGrips";

/*
 * The coupled group a simulated performer is fitted with at a step: performers
 * who grip each other while both still track are fitted together against one
 * snapshot, each connected set of such pairs one group; none for a performer in
 * no such pair.
 *
 * A one-way grip is no group: its receiver is read where the solver put it,
 * which the engine's individual fit already does. The label names the group's
 * members, so a step's group is the same string wherever it holds.
 * Parameter grips: Every grip of the window.
 * Parameter releases: Each member's release step, in the window's order; past
 * the interval count for one never released.
 * Parameter members: The simulated performers, in the window's order.
 * Parameter place: The performer's place among them.
 * Parameter step: The step.
 * Returns: The group's label.
 */
export function coupleHumanSimulationGrips(
  grips: readonly coupleHumanSimulationGrips.IGrip[],
  releases: readonly number[],
  members: readonly Pick<IHumanSimulationMember, "subject">[],
  place: number,
  step: number,
): string | undefined {
  const active: readonly coupleHumanSimulationGrips.IGrip[] = grips.filter(
    (grip: coupleHumanSimulationGrips.IGrip): boolean =>
      grip.from <= step &&
      step <= grip.to &&
      step < releases[grip.gripper]! &&
      step < releases[grip.gripped]!,
  );
  const group: number[] = [place];
  for (let i: number = 0; i < group.length; ++i)
    for (const grip of active)
      if (
        grip.gripper === group[i] &&
        !group.includes(grip.gripped) &&
        active.some(
          (other: coupleHumanSimulationGrips.IGrip): boolean =>
            other.gripper === grip.gripped && other.gripped === grip.gripper,
        )
      )
        group.push(grip.gripped);
  return group.length === 1
    ? undefined
    : `grip:${group
        .map((member: number): string => members[member]!.subject)
        .sort(AutoMovieEngineText.compareCodeUnits)
        .join(",")}`;
}

/*
 * What a coupling reads of a grip.
 */
export namespace coupleHumanSimulationGrips {
  /*
   * A grip's two performers and its steps.
   */
  export type IGrip = Pick<
    bindHumanSimulationGrips.IGrip,
    "gripper" | "gripped" | "from" | "to"
  >;
}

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
 * Returns: Of a step, the group's label.
 */
export function prepareCoupleHumanSimulationGrips(
  grips: readonly prepareCoupleHumanSimulationGrips.IGrip[],
  releases: readonly number[],
  members: readonly Pick<IHumanSimulationMember, "subject">[],
  place: number,
): (step: number) => string | undefined {
  const held: readonly IHeld[] = grips.map(
    ({
      gripper,
      gripped,
      start,
      end,
    }: prepareCoupleHumanSimulationGrips.IGrip): IHeld => ({
      gripper,
      gripped,
      start,
      end,
      release: Math.min(releases[gripper]!, releases[gripped]!),
    }),
  );

  // Each grip with the grips by which its two performers hold each other.
  const pairs: readonly IPair[] = held.map(
    (grip: IHeld): IPair => ({
      grip,
      back: held.filter(
        ({ gripper, gripped }: IHeld): boolean =>
          gripper === grip.gripped && gripped === grip.gripper,
      ),
    }),
  );
  return (step: number): string | undefined => {
    const active: readonly IHeld[] = pairs
      .filter(
        ({ grip, back }: IPair): boolean =>
          holds(grip, step) &&
          back.some((other: IHeld): boolean => holds(other, step)),
      )
      .map(({ grip }: IPair): IHeld => grip);
    const group: number[] = [place];
    const joined: boolean[] = members.map(
      (_member: Pick<IHumanSimulationMember, "subject">, i: number): boolean =>
        i === place,
    );
    for (let i: number = 0; i < group.length; ++i)
      for (const { gripper, gripped } of active)
        if (gripper === group[i] && !joined[gripped]!) {
          joined[gripped] = true;
          group.push(gripped);
        }
    return group.length === 1
      ? undefined
      : `grip:${group
          .map((member: number): string => members[member]!.subject)
          .sort(AutoMovieEngineText.compareCodeUnits)
          .join(",")}`;
  };
}

/*
 * What a coupling reads of a grip.
 */
export namespace prepareCoupleHumanSimulationGrips {
  /*
   * A grip's two performers and its steps.
   */
  export type IGrip = Pick<
    bindHumanSimulationGrips.IGrip,
    "gripper" | "gripped" | "start" | "end"
  >;
}

/*
 * Whether a grip holds at a step, neither performer released.
 */
function holds({ start, end, release }: IHeld, step: number): boolean {
  return start <= step && step <= end && step < release;
}

/*
 * A grip with the first step either of its performers is released at.
 */
interface IHeld extends prepareCoupleHumanSimulationGrips.IGrip {
  /* The release step. */
  release: number;
}

/*
 * A grip and the grips by which its receiver holds its holder.
 */
interface IPair {
  /* The grip. */
  grip: IHeld;

  /* The grips back. */
  back: readonly IHeld[];
}

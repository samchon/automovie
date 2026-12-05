import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { limbOf } from "../locomotion/limbOf";
import type { IStance as ITreeClimbRouteStance } from "./tree-climb-route/IStance";
import type { IHold as ITreeClimbRouteHold } from "./tree-climb-route/IHold";
import { GROUPS as TREE_CLIMB_ROUTE_FORMS_GROUPS } from "./tree-climb-route-forms/GROUPS";

/** Expand stance changes into grouped hold transfers, with their preferred poses. */
export function treeClimbRouteExpand(
  stances: readonly ITreeClimbRouteStance[],
): ITreeClimbRouteStance[] {
  const out: ITreeClimbRouteStance[] = [];
  let current: ITreeClimbRouteHold[] = [];
  // The holds in `current` by the limb that bears each, kept in step with it.
  const held: (ITreeClimbRouteHold | undefined)[] = [];
  for (const stance of stances) {
    if (out.length === 0) {
      out.push(stance);
      current = [...stance.holds];
      for (const hold of stance.holds) held[limbOf(hold.part)] = hold;
      continue;
    }
    // The stance's holds by limb, and the limbs in the order they first
    // appear in the holds so far and then in the stance's.
    const wanted: (ITreeClimbRouteHold | undefined)[] = [];
    for (const hold of stance.holds) wanted[limbOf(hold.part)] = hold;
    const limbs: number[] = [
      ...current.map((hold: ITreeClimbRouteHold): number =>
        limbOf(hold.part),
      ),
      ...stance.holds
        .map((hold: ITreeClimbRouteHold): number => limbOf(hold.part))
        .filter((limb: number): boolean => held[limb] === undefined),
    ];
    // New holds first, then moves, the feet before the hands as a climber
    // steps before reaching on, then the holds let go.
    function rank(limb: number): number {
      return held[limb] === undefined
        ? 0
        : wanted[limb] === undefined
          ? 3
          : held[limb]!.part === "leftFoot" || held[limb]!.part === "rightFoot"
            ? 1
            : 2;
    }
    const changes: number[] = limbs
      .filter(
        (limb: number): boolean => held[limb]?.key !== wanted[limb]?.key,
      )
      .sort((a: number, b: number): number => rank(a) - rank(b));
    // The changes of one rank go together: the new holds, then the feet,
    // then the hands, then the holds let go, each group one stance, so a
    // step costs at most four keys whatever the number of limbs it moves.
    const ranks: number[] = [0, 1, 2, 3].filter((r: number): boolean =>
      changes.some((l: number): boolean => rank(l) === r),
    );
    for (const [i, r] of ranks.entries()) {
      for (const limb of changes.filter(
        (l: number): boolean => rank(l) === r,
      )) {
        const next: ITreeClimbRouteHold | undefined = wanted[limb];
        current = current.filter(
          (hold: ITreeClimbRouteHold): boolean => limbOf(hold.part) !== limb,
        );
        if (next !== undefined) current.push(next);
        held[limb] = next;
      }
      const last: boolean = i === ranks.length - 1;
      const prefer: IAutoMovieMotionHumanLieDown.IPose | undefined = last
        ? stance.prefer
        : stance.approach;
      out.push({
        holds: current,
        event: last
          ? stance.event
          : `${stance.event}${TREE_CLIMB_ROUTE_FORMS_GROUPS[r]}`,
        ...(prefer === undefined ? {} : { prefer }),
      });
    }
  }
  return out;
}

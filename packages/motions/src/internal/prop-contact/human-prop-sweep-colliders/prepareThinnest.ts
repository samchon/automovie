import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { FINGER as HUMAN_PROP_SWEEP_COLLIDERS_FINGER } from "./FINGER";
import { size as humanPropSweepCollidersSize } from "./size";

/*
 * The colliders a prop's flight sweep reads (`HumanPropSweep`): how far a prop
 * reaches, a collider read only where its distance bound allows a contact, a
 * separating start contact, a carried point's velocity, and the thinnest
 * collider the sweep may meet.
 */

/**
 * The thinnest collider a flight may meet, metres: the least diameter of a
 * round shape, least full extent of a box or inscribed width of a hull among
 * the people but the launcher, finger bones aside, and the props that do not
 * fly.
 */
export function prepareThinnest(
  self: Pick<IHumanPerformanceState, "people">,
  launcher: string,
): (props: readonly IAutoMoviePhysicalShape[]) => number {
  let least: number = Infinity;
  for (const person of self.people) {
    if (person.performer.subject === launcher) continue;
    for (const segment of person.performer.body.profile.segments) {
      if (HUMAN_PROP_SWEEP_COLLIDERS_FINGER.test(segment.bone)) continue;
      for (const shape of segment.shapes ?? [])
        least = Math.min(least, humanPropSweepCollidersSize(shape));
    }
  }

  const body: number = least;
  return (props: readonly IAutoMoviePhysicalShape[]): number => {
    const thin: number = props.reduce(
      (found: number, shape: IAutoMoviePhysicalShape): number =>
        Math.min(found, humanPropSweepCollidersSize(shape)),
      body,
    );
    // With no thin collider, the floor permits a whole-span scan. A resolved
    // departure's engine certificate still exposes its later plane entry.
    return thin === Infinity ? Number.MAX_VALUE : thin;
  };
}

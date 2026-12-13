import type { AutoMovieHumanSide } from "@automovie/interface";

import { WALK_REACH_CLAIM } from "../../locomotion/WALK_REACH_CLAIM";
import { walkReachWeight } from "../../locomotion/walkReachWeight";
import type { IWalkStepFootFlight } from "../../walk-step-schedule/IWalkStepFootFlight";
import type { IWalkStepFootScheduled } from "../../walk-step-schedule/IWalkStepFootScheduled";
import type { IWalkLocomoteGroundContext } from "../IWalkLocomoteGroundContext";
import { WALK_DESCENT_START } from "../WALK_DESCENT_START";
import type { IClaim } from "./IClaim";
import type { IClaimOf } from "./IClaimOf";
import type { IReachAt } from "./IReachAt";
import { prepared } from "./prepared";

/**
 * A foot's claims on the pelvis.
 */
export function prepareClaimOf(
  context: IWalkLocomoteGroundContext,
  places: readonly (number | undefined)[],
  side: AutoMovieHumanSide,
): IClaimOf {
  const flies: boolean = context.gait.swing > 1;
  const { support }: IWalkLocomoteGroundContext = context;
  const landings: readonly (number | undefined)[] | undefined =
    support?.lowering[side];
  return (
    claims: readonly IClaim[],
    foot: IWalkStepFootScheduled,
    current: IReachAt,
  ): number | undefined => {
    const swing: IWalkStepFootFlight | undefined = foot.swing;
    if (swing === undefined) return undefined;
    const place: number | undefined = places[swing.place];
    const claim: IClaim | undefined =
      place === undefined ? undefined : claims[place];
    if (flies) {
      const airborne: number = prepared(
        claim?.flight,
        side,
        swing.off,
      )(swing.u);
      if (claim?.landing === undefined || swing.u < WALK_DESCENT_START)
        return airborne;
      // A running swing settles horizontally ahead of the pelvis before
      // strike; honor its pre-strike reach descent so the leg reaches the
      // stationary sole without pulling.
      return Math.max(airborne, claim.landing(swing.u, current));
    }
    if (swing.u < WALK_DESCENT_START) return undefined;
    // The airborne ankle does not lower its support. Transfer only the
    // lowering the landing foot actually needs at the instant of strike.
    if (landings !== undefined) {
      const weight: number = walkReachWeight(foot);
      const landing: number | undefined =
        weight === 0 ? 0 : landings[swing.place];
      if (landing === undefined)
        throw new Error(
          `walkSupportHeight: no ${side} footfall lands at ${swing.on} s.`,
        );
      return -WALK_REACH_CLAIM + weight * (landing + WALK_REACH_CLAIM);
    }
    const descent: NonNullable<IClaim["descent"]> = prepared(
      claim?.descent,
      side,
      swing.off,
    );
    return descent(
      swing.u,
      claim!.reaching(swing.u, current),
      -WALK_REACH_CLAIM,
    );
  };
}

import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import type { ISupportTrajectoryCrossing } from "../locomotion/ISupportTrajectoryCrossing";
import type { ISupportTrajectoryLeg } from "../locomotion/ISupportTrajectoryLeg";
import { type SupportContactPlace } from "../../internal/support-contacts/SupportContactPlace";
import { isSupportTrajectoryFoot as foot } from "../locomotion/isSupportTrajectoryFoot";
import { supportTrajectorySide as side } from "../locomotion/supportTrajectorySide";

/*
 * The free-foot stretches of a step that passes waypoints, by their index:
 * stretch 0 runs from the old place to the first waypoint, stretch k from
 * waypoint k to k + 1, and stretch `steps` to the new place.
 * Parameter yaw: The heading each foot keeps, degrees: the one it leaves with.
 * Parameter crossings: The step's moving limbs.
 * Parameter steps: The number of waypoints of the longest crossing.
 * Parameter from: The old place lookup.
 * Parameter to: The new place lookup.
 * Returns: One stretch per foot that has waypoints and placed ends, by the
 * stretch's index.
 */
export function prepareSupportTrajectorySwings(
  yaw: (foot: AutoMovieHumanSide) => number,
  crossings: readonly ISupportTrajectoryCrossing[],
  steps: number,
  from: SupportContactPlace,
  to: SupportContactPlace,
): (index: number) => ISupportTrajectoryLeg[] {
  const swinging: readonly ISwinging[] = crossings.flatMap(
    ({ contact, previous, waypoints }): ISwinging[] =>
      waypoints.length === 0 || !foot(contact)
        ? []
        : [
            {
              side: side(contact),
              yaw: yaw(side(contact)),
              waypoints,
              previous,
              contact,
            },
          ],
  );
  return (index) =>
    swinging.flatMap((leg: ISwinging): ISupportTrajectoryLeg[] => {
      const start: IAutoMovieVector3 | null =
        index === 0
          ? from(leg.previous)
          : leg.waypoints[Math.min(index, leg.waypoints.length) - 1]!;
      const end: IAutoMovieVector3 | null =
        index === steps
          ? to(leg.contact)
          : leg.waypoints[Math.min(index, leg.waypoints.length - 1)]!;
      return start === null || end === null
        ? []
        : [{ side: leg.side, yaw: leg.yaw, from: start, to: end }];
    });
}

/*
 * A foot that swings over its waypoints, between its contacts.
 */
interface ISwinging {
  side: AutoMovieHumanSide;
  yaw: number;
  waypoints: readonly IAutoMovieVector3[];
  previous: ISupportContactPlaced;
  contact: ISupportContactPlaced;
}

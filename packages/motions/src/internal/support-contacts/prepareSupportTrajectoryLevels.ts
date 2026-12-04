import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import type { ISupportTrajectoryTrajectory } from "./ISupportTrajectoryTrajectory";
import { type SupportContactPlace } from "../../internal/support-contacts/SupportContactPlace";
import { isSupportTrajectoryFoot as foot } from "../locomotion/isSupportTrajectoryFoot";
import { prepareSupportTrajectoryHeel } from "../locomotion/prepareSupportTrajectoryHeel";

/*
 * The level-heel goals of the trajectory's level feet among the contacts.
 * Parameter body: The canonical motion body.
 * Parameter trajectory: The route's requirements, if any.
 * Returns: One heel goal per placed level foot, by the key's contacts and where
 * they are; none without a trajectory.
 */
export function prepareSupportTrajectoryLevels(
  body: IAutoMovieMotionHumanBody,
  trajectory: ISupportTrajectoryTrajectory | undefined,
): (
  contacts: readonly ISupportContactPlaced[],
  place: SupportContactPlace,
) => IAutoMovieMotionHumanBodyFitTypes.ITarget[] {
  const level: ISupportTrajectoryTrajectory["level"] = trajectory?.level;
  if (level === undefined)
    return (): IAutoMovieMotionHumanBodyFitTypes.ITarget[] => [];
  const left: ReturnType<typeof prepareSupportTrajectoryHeel> =
    prepareSupportTrajectoryHeel(body, "leftFoot");
  const right: ReturnType<typeof prepareSupportTrajectoryHeel> =
    prepareSupportTrajectoryHeel(body, "rightFoot");
  return (contacts, place) =>
    contacts.flatMap(
      (
        contact: ISupportContactPlaced,
      ): IAutoMovieMotionHumanBodyFitTypes.ITarget[] => {
        if (!foot(contact) || !level(contact)) return [];
        const point: IAutoMovieVector3 | null = place(contact);
        return point === null
          ? []
          : [contact.part === "leftFoot" ? left(point) : right(point)];
      },
    );
}

import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { type ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";
import type { ISupportTrajectoryBearings } from "../locomotion/ISupportTrajectoryBearings";
import type { ISupportTrajectoryKey } from "./ISupportTrajectoryKey";
import type { ISupportTrajectoryTrajectory } from "./ISupportTrajectoryTrajectory";
import type { SupportTrajectoryWrite } from "../locomotion/SupportTrajectoryWrite";
import { isSupportTrajectoryFoot as foot } from "../locomotion/isSupportTrajectoryFoot";
import { prepareSupportFootTrajectory } from "../locomotion/prepareSupportFootTrajectory";
import { prepareSupportTrajectoryFootHeading } from "../body-kinematics/prepareSupportTrajectoryFootHeading";
import { supportContactsByIdentity } from "../../internal/support-contacts/supportContactsByIdentity";
import { supportTrajectorySide as side } from "../locomotion/supportTrajectorySide";

/*
 * The flat-foot writers of the trajectory's level feet at every key and over
 * every interval that holds them at both ends.
 * Parameter body: The canonical motion body.
 * Parameter trajectory: The route's requirements, if any.
 * Parameter keys: The solved keys in order.
 * Returns: The writers, or undefined without a level predicate.
 */
export function supportTrajectoryBearings(
  body: IAutoMovieMotionHumanBody,
  trajectory: ISupportTrajectoryTrajectory | undefined,
  keys: readonly ISupportTrajectoryKey[],
): ISupportTrajectoryBearings | undefined {
  const level: ISupportTrajectoryTrajectory["level"] = trajectory?.level;
  if (level === undefined) return undefined;
  // A foot holds one heading on its place for as long as it bears there:
  // the heading the first key placing it there solved.
  const left: ReturnType<typeof prepareSupportTrajectoryFootHeading> =
    prepareSupportTrajectoryFootHeading(body, "left");
  const right: ReturnType<typeof prepareSupportTrajectoryFootHeading> =
    prepareSupportTrajectoryFootHeading(body, "right");
  const firsts: ILevel[] = [];
  const levels: readonly (readonly ILevel[])[] = keys.map(
    (key: ISupportTrajectoryKey): ILevel[] =>
      key.contacts.flatMap((contact: ISupportContactPlaced): ILevel[] => {
        if (!foot(contact) || !level(contact)) return [];
        const point: IAutoMovieVector3 | null = key.place(contact);
        if (point === null) return [];
        const first: ILevel | undefined = firsts.find(
          (one: ILevel): boolean => one.contact.identity === contact.identity,
        );
        if (first !== undefined)
          return [{ contact, point, heading: first.heading }];
        const opened: ILevel = {
          contact,
          point,
          heading:
            side(contact) === "left" ? left(key.posture) : right(key.posture),
        };
        firsts.push(opened);
        return [opened];
      }),
  );
  const placed: IPlacedBearing[][] = levels.map(
    (bearing: readonly ILevel[]): IPlacedBearing[] =>
      bearing.map(
        ({ contact, point, heading }: ILevel): IPlacedBearing => ({
          contact,
          // The foot keeps the heading its key solved it to (turned out
          // from the body's), so writing it flat does not swing its
          // ankle about the toes' joint.
          write: prepareSupportFootTrajectory(
            body,
            side(contact),
            heading,
            point,
            point,
            true,
          ),
        }),
      ),
  );
  return {
    keys: placed.map((bearing: IPlacedBearing[]): SupportTrajectoryWrite[] =>
      bearing.map((b: IPlacedBearing): SupportTrajectoryWrite => b.write),
    ),
    intervals: placed.map(
      (bearing: IPlacedBearing[], index: number): SupportTrajectoryWrite[] => {
        const arriving: ReturnType<typeof supportContactsByIdentity> =
          supportContactsByIdentity(keys[index + 1]?.contacts ?? []);
        return bearing
          .filter(
            (b: IPlacedBearing): boolean =>
              arriving[b.contact.identity] !== undefined,
          )
          .map((b: IPlacedBearing): SupportTrajectoryWrite => b.write);
      },
    ),
  };
}

/*
 * A level contact and its flat-foot writer.
 */
interface IPlacedBearing {
  /*
   * The bearing contact.
   */
  contact: ISupportContactPlaced;

  /*
   * Its writer.
   */
  write: SupportTrajectoryWrite;
}

/*
 * A key's level contact, where it is and the heading its first bearing there
 * solved, degrees.
 */
interface ILevel {
  contact: ISupportContactPlaced;
  point: IAutoMovieVector3;
  heading: number;
}

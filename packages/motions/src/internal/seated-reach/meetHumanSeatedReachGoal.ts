import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieVector3,
  IAutoMovieMotionMeetingRole,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSeatedReach,
} from "@automovie/interface";
import { readHumanSeatedReachJointRooms } from "./readHumanSeatedReachJointRooms";
import { readHumanSeatedReachShoulder } from "./readHumanSeatedReachShoulder";
import { readHumanSeatedReachResolution } from "./readHumanSeatedReachResolution";

/**
 * Where two roles' arms meet, with each seated role's trunk leaned by the
 * least common share of its joints' rooms that lets the arms meet.
 * Parameter roles: The two roles, in the meeting's order.
 * Parameter sides: Their arms, each with its acting shoulder, unleaned, in the
 * same order.
 * Parameter resolve: The meeting's resolution of two arms, throwing when they
 * cannot meet.
 * Parameter shoulder: The acting joint when the authored body's exact shoulder
 * path is needed.
 * Returns: The resolution's answer for the leaned arms.
 * The resolution's own error when even the full lean cannot
 * bring the arms together.
 *
 * A seated reach with the trunk below the arm in task priority: the hand's
 * target first, and when the arm alone falls short, a lean of the trunk
 * forward, which the seat bears: the hips flex the trunk over the seat and the
 * spine's three joints flex above them, each within the flexion room its range
 * leaves. The joints share the lean in one share of each one's room, and two
 * seated partners in one share of each one's chain, the joint-limit-weighted
 * least-norm resolution of the redundancy (Chan and Dubey 1995, "A weighted
 * least-norm solution based scheme for avoiding joint limits for redundant
 * joint manipulators", IEEE Trans. Robot. Autom. 11(2)): each joint's motion
 * weighted by its range, so none reaches its limit before another.
 *
 * A standing body leans none here: its reach stays its arm's, as the standing
 * laws already plan it.
 */
export function meetHumanSeatedReachGoal<Side extends IGoal, Result = IAutoMovieVector3>(
  roles: readonly [IAutoMovieMotionMeetingRole, IAutoMovieMotionMeetingRole],
  sides: readonly [Side, Side],
  resolve: (a: Side, b: Side) => Result,
  shoulder?: AutoMovieHumanoidBone,
): Result {
  const chains: [
    IAutoMovieMotionHumanSeatedReach.IJoint[],
    IAutoMovieMotionHumanSeatedReach.IJoint[],
  ] = [readHumanSeatedReachJointRooms(roles[0]), readHumanSeatedReachJointRooms(roles[1])];
  const first: (ratio: number) => IAutoMovieVector3 = readHumanSeatedReachShoulder(
    roles[0],
    chains[0],
    sides[0].shoulder,
    shoulder,
  );
  const second: (ratio: number) => IAutoMovieVector3 = readHumanSeatedReachShoulder(
    roles[1],
    chains[1],
    sides[1].shoulder,
    shoulder,
  );
  function at(ratio: number): Result {
    return resolve(
      { ...sides[0], shoulder: first(ratio) },
      { ...sides[1], shoulder: second(ratio) },
    );
  }
  function meets(ratio: number): boolean {
    try {
      at(ratio);
      return true;
    } catch {
      return false;
    }
  }

  // The arms alone first; a pair the full lean cannot bring together
  // throws the resolution's own error from the full lean.
  if (meets(0)) return at(0);
  if (!meets(1)) return at(1);
  const ratio: number = AutoMovieEngineMath.bracketedBisection(
    (s: number): boolean => !meets(s),
    0,
    1,
    readHumanSeatedReachResolution([
      [roles[0], chains[0], sides[0].shoulder],
      [roles[1], chains[1], sides[1].shoulder],
    ]),
  );
  return at(ratio);
}

/**
 * The record of `IGoal`'s site.
 */
type IGoal = { shoulder: IAutoMovieVector3 };

import { AutoMovieEngineVector3, AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSeatedReach,
} from "@automovie/interface";
import { readHumanSeatedReachJointRooms } from "./readHumanSeatedReachJointRooms";
import { readHumanSeatedReachShoulder } from "./readHumanSeatedReachShoulder";
import { readHumanSeatedReachResolution } from "./readHumanSeatedReachResolution";

/**
 * One seated role's own least share of its joints' rooms that brings a point
 * within its arm's limit: none when the arm reaches it, the closest shoulder
 * position when the full flexion arc falls short.
 * Parameter role: The role.
 * Parameter shoulder: Its acting shoulder joint, world metres.
 * Parameter point: The point, world metres.
 * Parameter limit: The arm's full reach, metres.
 * Parameter joint: The acting joint when the authored body's exact shoulder path
 * is needed.
 * Returns: The share and the joints it is a share of.
 */
export function measureHumanSeatedReachNeed(
  role: IAutoMovieMotionMeetingRole,
  shoulder: IAutoMovieVector3,
  point: IAutoMovieVector3,
  limit: number,
  joint?: AutoMovieHumanoidBone,
): IAutoMovieMotionHumanSeatedReach.INeedResult {
  const joints: IAutoMovieMotionHumanSeatedReach.IJoint[] = readHumanSeatedReachJointRooms(role);
  const read: (ratio: number) => IAutoMovieVector3 = readHumanSeatedReachShoulder(
    role,
    joints,
    shoulder,
    joint,
  );
  function distance(ratio: number): number {
    return AutoMovieEngineVector3.distance(read(ratio), point);
  }
  if (joints.length === 0 || distance(0) <= limit)
    return { share: 0, joints };
  const width: number = readHumanSeatedReachResolution([[role, joints, shoulder]]);
  let high: number = 1;
  if (distance(high) > limit) {
    // The shoulder follows an arc. A deep bend may carry it below and
    // away from a wrist it could reach earlier on that same arc.
    high = nearest(distance, width, limit);
    if (distance(high) > limit) return { share: high, joints };
  }
  return {
    share: AutoMovieEngineMath.bracketedBisection(
      (ratio: number): boolean => distance(ratio) > limit,
      0,
      high,
      width,
    ),
    joints,
  };
}

/**
 * Find a reachable witness on the flexion arc, or its closest approach if it
 * misses.
 */
function nearest(
  distance: (ratio: number) => number,
  width: number,
  limit: number,
): number {
  const golden: number = (Math.sqrt(5) - 1) / 2;
  let low: number = 0;
  let high: number = 1;
  let left: number = high - golden * (high - low);
  let right: number = low + golden * (high - low);
  let a: number = distance(left);
  let b: number = distance(right);
  while (high - low > width && Math.min(a, b) > limit) {
    if (a <= b) {
      high = right;
      right = left;
      b = a;
      left = high - golden * (high - low);
      a = distance(left);
    } else {
      low = left;
      left = right;
      a = b;
      right = low + golden * (high - low);
      b = distance(right);
    }
  }
  return a <= b ? left : right;
}

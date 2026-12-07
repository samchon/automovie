import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSeatedReach,
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nearest } from "./measure-human-seated-reach-need/nearest";
import { readHumanSeatedReachJointRooms } from "./readHumanSeatedReachJointRooms";
import { readHumanSeatedReachResolution } from "./readHumanSeatedReachResolution";
import { readHumanSeatedReachShoulder } from "./readHumanSeatedReachShoulder";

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
  const joints: IAutoMovieMotionHumanSeatedReach.IJoint[] = readHumanSeatedReachJointRooms(
    role,
  );
  const read: (ratio: number) => IAutoMovieVector3 = readHumanSeatedReachShoulder(
    role,
    joints,
    shoulder,
    joint,
  );
  function distance(ratio: number): number {
    return AutoMovieEngineVector3.distance(read(ratio), point);
  }
  if (joints.length === 0 || distance(0) <= limit) return { share: 0, joints };
  const width: number = readHumanSeatedReachResolution([
    [role, joints, shoulder],
  ]);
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

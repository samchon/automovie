import {
  AutoMovieEngineKinematics,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionHumanSeatedReach,
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { readHumanBone } from "../body-kinematics/readHumanBone";
import { HUMAN_SEATED_REACH_SPINE } from "./HUMAN_SEATED_REACH_SPINE";

/**
 * The joints a seated role's trunk can still lean forward by: the hips, their
 * flexion range less the flexion the thigh and the trunk hold, and each spine
 * joint, its range less the flexion its two segments hold; none for a
 * standing role.
 * Parameter role: The role, its body, its posture, its bones and whether a seat
 * bears it.
 * Returns: The joints from the lowest, each with its room.
 */
export function readHumanSeatedReachJointRooms(
  role: Pick<IAutoMovieMotionMeetingRole, RoomsRole>,
): IAutoMovieMotionHumanSeatedReach.IJoint[] {
  if (role.seated !== true) return [];
  function range(bone: AutoMovieHumanoidBone): number | null {
    return (
      AutoMovieEngineKinematics.getConstraint(
        bone,
        readHumanBone(role.body, bone)?.constraint ?? null,
      )?.flexion?.max ?? null
    );
  }
  function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return role.bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
  }
  const hips: IAutoMovieVector3 = at("hips");
  const chest: IAutoMovieVector3 = at("chest");
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(hips, chest),
  );
  const thigh: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(at("leftLowerLeg"), at("leftUpperLeg")),
  );
  const hip: number =
    (Math.acos(
      Math.max(-1, Math.min(1, AutoMovieEngineVector3.dot(down, thigh))),
    ) *
      180) /
    Math.PI;
  // A spine joint's flexion held: the signed turn about the body's left
  // from the segment below it to the segment above it.
  const yaw: number = (role.posture.yaw * Math.PI) / 180;
  const left: IAutoMovieVector3 = {
    x: Math.cos(yaw),
    y: 0,
    z: -Math.sin(yaw),
  };
  // The spine joints the rig has (an upper chest is optional).
  const spine: readonly AutoMovieHumanoidBone[] = HUMAN_SEATED_REACH_SPINE.filter(
    (bone: AutoMovieHumanoidBone): boolean => role.bones[AutoMovieEngineBoneIndex[bone]] !== undefined,
  );
  const joints: IAutoMovieMotionHumanSeatedReach.IJoint[] = [
    { bone: "hips", room: Math.max(0, (range("leftUpperLeg") ?? hip) - hip) },
  ];
  let before: IAutoMovieVector3 = hips;
  let current: IAutoMovieVector3 | undefined;
  function spinePoint(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return bone === "chest" ? chest : at(bone);
  }
  for (const [k, bone] of spine.entries()) {
    const maximum: number = range(bone) ?? 0;
    const point: IAutoMovieVector3 = current ?? spinePoint(bone);
    const next: IAutoMovieVector3 = spinePoint(spine[k + 1] ?? "neck");
    const below: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      point,
      before,
    );
    const above: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      next,
      point,
    );
    const flexion: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.cross(below, above),
          left,
        ),
        AutoMovieEngineVector3.dot(below, above),
      ) *
        180) /
      Math.PI;
    joints.push({ bone, room: Math.max(0, maximum - flexion) });
    before = point;
    current = next;
  }
  return joints.filter(
    (j: IAutoMovieMotionHumanSeatedReach.IJoint): boolean => j.room > 0,
  );
}

/**
 * The alternatives of `RoomsRole`'s site.
 */
type RoomsRole = "body" | "posture" | "bones" | "seated";

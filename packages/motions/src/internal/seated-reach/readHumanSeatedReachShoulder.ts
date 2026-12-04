import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionHumanSeatedReach,
  IAutoMovieVector3,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanTrunkResolve } from "../../compose/internal/prepareHumanTrunkResolve";
import { prepareHumanSeatedReachLean } from "./prepareHumanSeatedReachLean";
import { prepareHumanSeatedReachPose } from "./prepareHumanSeatedReachPose";

/**
 * Use the placed body's actual flexion charts when the caller knows the
 * moving shoulder.
 */
export function readHumanSeatedReachShoulder(
  role: IAutoMovieMotionMeetingRole,
  joints: readonly IAutoMovieMotionHumanSeatedReach.IJoint[],
  original: IAutoMovieVector3,
  shoulder?: AutoMovieHumanoidBone,
): (ratio: number) => IAutoMovieVector3 {
  const entry: IAutoMovieMotionHumanPosture | undefined = role.entry?.posture;
  if (shoulder === undefined || entry === undefined || joints.length === 0)
    return prepareHumanSeatedReachLean(role, joints, original);
  const read: ReturnType<typeof prepareHumanTrunkResolve> =
    prepareHumanTrunkResolve(role.body, [shoulder]);
  const posed: ReturnType<typeof prepareHumanSeatedReachPose> = prepareHumanSeatedReachPose(
    role.body,
    joints,
  );
  const index: number = AutoMovieEngineBoneIndex[shoulder];
  return (ratio: number): IAutoMovieVector3 =>
    ratio === 0 ? original : read(posed(entry, ratio))[index]!.worldPosition;
}

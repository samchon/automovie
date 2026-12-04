import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanBody, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_TOUCH } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOUCH";
import { listResolvedBones } from "../../posture/internal/listResolvedBones";
import { prepareHumanCollidersDistance } from "../../posture/internal/prepareHumanCollidersDistance";
import { hasCatchSpherePalmCollider } from "./hasCatchSpherePalmCollider";
import { readCatchSpherePalm } from "./readCatchSpherePalm";

/**
 * Read how directly a fitted palm faces the sphere at contact.
 *
 * A valid grip touches the sphere at the palm without embedding the hand.
 */
export function prepareInspectCatchSphereHand(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  centre: IAutoMovieVector3,
  radius: number,
  bones: IAutoMovieResolvedBones,
) => number | undefined {
  const socket: ReturnType<typeof readCatchSpherePalm> = readCatchSpherePalm(body, side);
  if (!hasCatchSpherePalmCollider(body, socket)) return (): undefined => undefined;
  const index: number = AutoMovieEngineBoneIndex[socket.bone];
  const place =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      socket,
    );
  const distance = prepareHumanCollidersDistance(body);
  return (
    centre: IAutoMovieVector3,
    radius: number,
    bones: IAutoMovieResolvedBones,
  ): number | undefined => {
    const hand: IAutoMovieResolvedBone | undefined = bones[index];
    if (hand === undefined) return undefined;
    const pad: ReturnType<typeof place> = place(hand);
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      centre,
      pad.point,
    );
    const length: number = AutoMovieEngineVector3.length(toward);
    if (length === 0) return undefined;
    const facing: number =
      AutoMovieEngineVector3.dot(toward, pad.normal) / length;
    const palmGap: number =
      distance(listResolvedBones([hand]))(centre).distance - radius;
    if (
      facing <= 0 ||
      Math.abs(palmGap) > CONTACT_PRECISION ||
      distance(bones)(centre).distance - radius < -CONTACT_PRECISION
    )
      return undefined;
    return facing;
  };
}

const CONTACT_PRECISION: number = HUMAN_ARM_TRAJECTORY_TOUCH / 1000;

import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanLegGoal } from "../../compose/internal/humanLegGoal";
import { motionHumanFootRelax } from "../../compose/internal/motionHumanFootRelax";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { prepareHumanColliderMinima } from "../../posture/internal/prepareHumanColliderMinima";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";

/*
 * The laid foot of a wheel's bearing window (`GymnasticsWheelPlants`): the foot
 * bears on its ball where it came down, pivots there as the body turns over it
 * (a round-off's quarter turn, read off the posture's heading), and where its
 * shank leans past the ankle's range its heel rises about the ball and it rolls
 * onto the edge its window declares (`motionHumanFootRelax`,
 * `humanFootEdge`). A rolled forefoot whose colliders would reach below the
 * floor is raised by as much, so the foot rests on the floor rather than in it.
 * The plants read it once per key.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter down: The carried foot where its window opens.
 * Parameter yaw: The posture's heading there, degrees.
 * Parameter edge: The edge the window declares held, if any.
 * Returns: The leg goal at a posture.
 */
export function layGymnasticsWheelFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  down: IAutoMovieResolvedBone,
  yaw: number,
  edge?: IAutoMovieVector3,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
  const heading: number = humanFootHeading(down.worldRotation);
  const ball: IAutoMovieVector3 = prepareHumanFootPoint(
    body,
    side,
    "ball",
  )({
    ankle: down.worldPosition,
    rotation: HumanFootRotation(heading, 0),
  });
  const bones: readonly AutoMovieHumanoidBone[] = [
    `${side}Foot`,
    `${side}Toes`,
  ];
  const minima: ReturnType<typeof prepareHumanColliderMinima> =
    prepareHumanColliderMinima(body, [bones]);
  const socket = { type: "socket", socket: "ball" } as const;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieHumanLimbGoal => {
    const placed: IAutoMovieMotionHumanFoot.IPlacement = motionHumanFootRelax(
      body,
      posture,
      side,
      humanFootPivot(
        body,
        side,
        socket,
        ball,
        heading + (posture.yaw - yaw),
        0,
      ),
      1,
      true,
      true,
      edge,
    );
    const planted: IAutoMovieHumanLimbGoal = humanLegGoal(
      body,
      posture,
      side,
      placed,
      true,
    );
    const low: number = minima(
      poseBones(
        body,
        resolveHumanPosture(body, {
          ...posture,
          limbs: side === "left" ? { leftLeg: planted } : { rightLeg: planted },
        }).pose,
        bones,
      ),
    )[0]!;
    return humanLegGoal(
      body,
      posture,
      side,
      low < 0 && edge === undefined
        ? { ...placed, ankle: { ...placed.ankle, y: placed.ankle.y - low } }
        : placed,
      true,
    );
  };
}

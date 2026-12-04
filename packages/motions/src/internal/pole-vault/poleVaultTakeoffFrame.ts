import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGymnasticsTakeoff,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkPoleFrameHand } from "../../compose/locomotion/IWalkPoleFrameHand";
import type { IWalkPoleFramePole } from "../../compose/locomotion/IWalkPoleFramePole";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { IPoleVaultTakeoffFrame } from "./IPoleVaultTakeoffFrame";

/** Read the take-off shoulders and root before the plant. */
export function poleVaultTakeoffFrame(
  body: IAutoMovieMotionHumanBody,
  takeoff: IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff,
  pole: IWalkPoleFramePole,
): IPoleVaultTakeoffFrame {
  const shoulderBones: readonly AutoMovieHumanoidBone[] = pole.hands
    .map(
      (hand: IWalkPoleFrameHand): AutoMovieHumanoidBone =>
        hand.side === "left" ? "leftUpperArm" : "rightUpperArm",
    )
    .filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
  const projection: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const raw: IAutoMovieMotionHumanPosture = takeoff.plan.posture(
    takeoff.end,
    projection,
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    shoulderBones,
  )(prepareResolveHumanPosture(body, shoulderBones)(raw).pose);
  const shoulders: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>> = {};
  for (const hand of pole.hands)
    shoulders[hand.side] =
      bones[
        hand.side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm
      ]!.worldPosition;
  return { shoulders, root: raw.root };
}

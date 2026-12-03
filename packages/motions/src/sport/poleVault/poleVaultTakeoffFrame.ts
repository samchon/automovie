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

/*
 * The plant's shoulders and root on the take-off's trunk (`poleVault.plan`):
 * the take-off's posture at its instant, with each holding arm's shoulder joint
 * resolved on it.
 * Parameter body: The vaulter's body.
 * Parameter takeoff: The vault's take-off.
 * Parameter pole: The pole in the hands that hold it.
 * Returns: The holding shoulders and the take-off's root.
 */
export function poleVaultTakeoffFrame(
  body: IAutoMovieMotionHumanBody,
  takeoff: IAutoMovieMotionHumanGymnasticsTakeoff.ITakeoff,
  pole: IWalkPoleFramePole,
): poleVaultTakeoffFrame.IFrame {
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

/*
 * Companion types of poleVaultTakeoffFrame.
 */
export namespace poleVaultTakeoffFrame {
  /*
   * The take-off's holding shoulders and root.
   */
  export interface IFrame {
    /*
     * Each holding arm's shoulder joint as the take-off solves it, world
     * metres.
     */
    shoulders: Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>;

    /*
     * The take-off's root, world metres.
     */
    root: IAutoMovieVector3;
  }
}

import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBoard,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanMountedFrame, prepareHumanMountedFramePartnerHold } from "../rider-placement/equestrian/HumanMountedFrame";
import type { IHumanBoardHandoverStands } from "./IHumanBoardHandoverStands";
import type { IHumanBoardHandoverHandover } from "./IHumanBoardHandoverHandover";
import type { IHumanBoardHandoverHold } from "./IHumanBoardHandoverHold";
import { prepareHumanBoardHandoverWaist } from "./prepareHumanBoardHandoverWaist";

/*
 * Plan the hand-over of a hold on a partner, or none when the first hand
 * holds through the whole flight. It asks `stands` with the first hand alone
 * or with both, the other on the opposite side, so no two holds share a
 * hand.
 * Parameter hand: The first hold.
 * Parameter partner: The partner held.
 * Parameter flight: The flight's seconds.
 * Parameter start: The boarding's film second.
 * Parameter stands: Whether the plan's arms can hold at a local second
 * (`AutoMovieMotionHumanArmPlanned.stands`).
 * Returns: The hand-over, or none.
 */
export function humanBoardHandoverPlan(
  hand: IAutoMovieMotionHumanBoard.IHand,
  partner: IAutoMovieMotionHumanPerformerReader,
  flight: number,
  start: number,
  stands: IHumanBoardHandoverStands,
): IHumanBoardHandoverHandover | undefined {
  // A thigh is held at the waist: the other hand takes the waist on its
  // own side, at the side of the pelvis above the thigh the first hand
  // holds, as a pillion passenger rides holding the rider's waist.
  if (hand.bone !== "leftUpperLeg" && hand.bone !== "rightUpperLeg")
    return undefined;
  const bone: AutoMovieHumanoidBone = hand.bone;
  const side: AutoMovieHumanSide = hand.side === "left" ? "right" : "left";
  const taken: AutoMovieHumanoidRegion =
    side === "left" ? "hipLeft" : "hipRight";
  function sample(k: number): number {
    return (flight * k) / 16;
  }
  const firstAt: (t: number) => IAutoMovieVector3 =
    prepareHumanMountedFramePartnerHold(partner, bone);
  function first(t: number): IHumanBoardHandoverHold {
    return {
      side: hand.side,
      point: firstAt(start + t),
    };
  }
  const waist: (t: number) => IAutoMovieVector3 = prepareHumanBoardHandoverWaist(
    partner,
    taken,
  );
  function other(t: number): IHumanBoardHandoverHold {
    return {
      side,
      point: waist(start + t),
    };
  }

  // The first hand holds alone until the trajectory no longer holds it there:
  // past it the arm would pass through the partner.
  let alone: number | undefined;
  for (let k: number = 1; k <= 16 && alone === undefined; ++k)
    if (!stands(sample(k), [first(sample(k))])) alone = k - 1;
  if (alone === undefined) return undefined;

  // The other hand takes the partner at the first instant before that at
  // which the trajectory holds both hands, and the first lets go at the last
  // instant from there at which it still does.
  let taking: number | undefined;
  for (let k: number = 0; k <= alone && taking === undefined; ++k)
    if (stands(sample(k), [first(sample(k)), other(sample(k))])) taking = k;
  if (taking === undefined) return undefined;
  let letting: number = taking;
  for (
    let k: number = taking + 1;
    k <= alone && stands(sample(k), [first(sample(k)), other(sample(k))]);
    ++k
  )
    letting = k;
  return {
    side,
    region: taken,
    takes: sample(taking),
    lets: sample(letting),
  };
}

import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { prepareOmitHumanLimbs } from "../limb-chain-placement/prepareOmitHumanLimbs";
import { humanFrameLimbPlaceJoints } from "./humanFrameLimbPlaceJoints";

/**
 * The posture so far with a limb hanging from its shoulder or hip as its own
 * place holds it (the elbow flexed `carry.elbow` for a carry, the arm
 * straight for a hang, the knee flexed `hang.knee` for a hanging leg), its
 * goal, if the posture holds one, dropped.
 */
export function prepareHumanFrameLimbPlacePosture(
  context: IAutoMovieMotionHumanActionContext,
  name: "carry" | "hang",
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  carried: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const flexion: number =
    limb === "leg"
      ? (AutoMovieMotionHumanDefaults.value(context, { key: "hang.knee" })
          .value as number)
      : name === "carry"
        ? (AutoMovieMotionHumanDefaults.value(context, { key: "carry.elbow" })
            .value as number)
        : 0;
  // A straight hanging arm is abducted just enough that its hand clears the
  // thigh: the wrist's line, half the closed hand's depth (taken as half the
  // hand's breadth, the thumb curled over the fingers toward the thigh) in
  // from the hand's inner side, lies beside the thigh's outer surface (the
  // hip joint's half width plus the thigh's radius), reached from the
  // shoulder's half width over the arm's length; shoulders wider than that
  // hang it plumb. A carrying arm is abducted by the least that keeps its
  // forearm clear of the trunk (`solveHumanCarryAbduction`, solved by the
  // command and passed as `carried`): hung plumb, its bent
  // forearm runs through the waist.
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  // A hanging load can swing another half hand inward (carryHang's
  // position tolerance). Keep that range outside the thigh as well.
  const clearance: number =
    context.entry.holds[side] === undefined ? m.handBreadth / 2 : m.handBreadth;
  const out: number =
    name === "hang" && limb === "arm"
      ? m.hipHalfWidth + m.thighRadius + clearance - m.shoulderHalfWidth
      : 0;
  const abduction: number =
    name === "hang"
      ? (Math.asin(Math.min(1, Math.max(0, out) / (m.upperArm + m.forearm))) *
          180) /
        Math.PI
      : limb === "arm"
        ? carried
        : 0;
  const left: boolean = side === "left";
  const hung: IAutoMovieMotionHumanPosture["joints"] =
    humanFrameLimbPlaceJoints(side, limb, abduction, flexion);
  const omitted: AutoMovieHumanLimb[] = [
    limb === "arm"
      ? left
        ? "leftArm"
        : "rightArm"
      : left
        ? "leftLeg"
        : "rightLeg",
  ];
  const omit: ReturnType<typeof prepareOmitHumanLimbs> =
    prepareOmitHumanLimbs(omitted);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => ({
    ...posture,
    joints: { ...posture.joints, ...hung },
    limbs: omit(posture.limbs),
  });
}

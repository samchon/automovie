import type {
  AutoMovieHumanLimb,
  IAutoMovieEntry,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePlantChain,
  IAutoMoviePose,
} from "@automovie/interface";

import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanLimbChain } from "../../posture/internal/humanLimbChain";

/*
 * Each transfer's limb hand-offs: a limb a goal moves at one end of a transfer
 * and its joints at the other has the goal's end fitted once
 * (`resolveHumanPosture`), so the transfer blends joints to joints instead of
 * holding the goal and dropping it at an end.
 * Parameter body: The performer's body.
 * Parameter entry: The entry posture, the first transfer's start.
 * Parameter keys: Each figure's key posture.
 * Returns: Per transfer, each handed-off limb's fitted joints by bone.
 */
export function HumanMountedHandoffs(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
  keys: readonly IAutoMovieMotionHumanPosture[],
): Partial<Record<AutoMovieHumanLimb, Joints>>[] {
  // A limb a goal moves at one end of a transfer and its joints at the other: the goal's end fitted once here, so the transfer blends joints to joints instead of holding the goal and dropping it at an end.
  function handoff(index: number): Partial<Record<AutoMovieHumanLimb, Joints>> {
    const before: IAutoMovieMotionHumanPosture =
      index === 0 ? entry : keys[index - 1]!;
    const after: IAutoMovieMotionHumanPosture = keys[index]!;
    const out: Partial<Record<AutoMovieHumanLimb, Joints>> = {};
    const fitted: IAutoMovieEntry<IAutoMovieMotionHumanPosture, IAutoMoviePose>[] = [];
    for (const limb of LIMBS) {
      const a: IAutoMovieHumanLimbGoal | undefined = before.limbs[limb];
      const b: IAutoMovieHumanLimbGoal | undefined = after.limbs[limb];
      if ((a === undefined) === (b === undefined)) continue;
      const end: IAutoMovieMotionHumanPosture =
        a === undefined ? after : before;
      let pose: IAutoMoviePose | undefined = fitted.find((entry: IAutoMovieEntry<IAutoMovieMotionHumanPosture, IAutoMoviePose>): boolean => entry.key === end)?.value;
      if (pose === undefined) {
        pose = resolveHumanPosture(body, end).pose;
        {
const at: number = fitted.findIndex((entry: IAutoMovieEntry<IAutoMovieMotionHumanPosture, IAutoMoviePose>): boolean => entry.key === end);
const next: IAutoMovieEntry<IAutoMovieMotionHumanPosture, IAutoMoviePose> = { key: end, value: pose };
if (at < 0) fitted.push(next);
else fitted[at] = next;
}
      }
      const chain: IAutoMoviePlantChain = humanLimbChain(limb);
      const joints: Joints = {};
      for (const joint of pose.joints)
        if (
          joint.bone === chain.upper ||
          joint.bone === chain.lower ||
          joint.bone === chain.effector
        )
          joints[joint.bone] = [
            joint.flexion ?? 0,
            joint.abduction ?? 0,
            joint.twist ?? 0,
          ];
      out[limb] = joints;
    }
    return out;
  }
  return keys.map(
    (
      _: IAutoMovieMotionHumanPosture,
      i: number,
    ): Partial<Record<AutoMovieHumanLimb, Joints>> => handoff(i),
  );
}

/*
 * A limb's joints by bone, clinical degrees `[flexion, abduction, twist]`.
 */
type Joints = IAutoMovieMotionHumanPosture["joints"];

/*
 * The four limbs a key may move by a goal.
 */
const LIMBS: readonly AutoMovieHumanLimb[] = [
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
];

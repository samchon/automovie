import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { motionHumanChannel } from "../../action-channels/motionHumanChannel";
import { prepareMotionIntervalProgress } from "../../phase-clock/prepareMotionIntervalProgress";
import type { IEnteredArm as IPrepareStepLocomotionEnteredArm } from "./IEnteredArm";

/** Continue the entered upper-body pose through the gait's initiation. */
export function enterGait(
  plan: IAutoMovieMotionHumanActionPlan,
  entry: IAutoMovieMotionHumanEntryState,
): IAutoMovieMotionHumanActionPlan {
  const release: number = plan.events.find(({ name }) => /ToeOff\d+$/.test(name))?.time ??
    0;
  const initiated: (t: number) => number = prepareMotionIntervalProgress(
    0,
    release,
  );
  const passive: AutoMovieMotionHumanChannel[] = ["head"];
  for (const side of ["left", "right"] as const)
    if (
      !plan.hands?.includes(side) &&
      !plan.contacts.some(({ part }) => part === `${side}Hand`)
    )
      passive.push(`${side}Hand`);
  function bind(
    read: IAutoMovieMotionHumanActionPlan.Read,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const held: IAutoMovieMotionHumanPosture["joints"] = {};
    const arms: IPrepareStepLocomotionEnteredArm[] = [];
    for (const joint of entry.pose.joints) {
      const channel: AutoMovieMotionHumanChannel = motionHumanChannel(
        joint.bone,
      );
      if (channels !== undefined && !channels.includes(channel)) continue;
      const angles: IPrepareStepLocomotionEnteredArm["angles"] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
      if (passive.includes(channel)) held[joint.bone] = angles;
      else if (channel === "leftArm" || channel === "rightArm")
        arms.push({ bone: joint.bone, angles });
    }
    if (Object.keys(held).length === 0 && arms.length === 0) return read;
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
        ...held,
      };
      if (t < release && arms.length !== 0) {
        const share: number = initiated(t);
        for (const { bone, angles } of arms) {
          const to: IPrepareStepLocomotionEnteredArm["angles"] = posture.joints[bone] ??
            [0, 0, 0];
          joints[bone] = [
            angles[0] + share * (to[0] - angles[0]),
            angles[1] + share * (to[1] - angles[1]),
            angles[2] + share * (to[2] - angles[2]),
          ];
        }
      }
      return { ...posture, joints };
    };
  }
  return {
    ...plan,
    posture: bind(plan.posture),
    preparePosture: (channels) =>
      bind(plan.preparePosture?.(channels) ?? plan.posture, channels),
  };
}

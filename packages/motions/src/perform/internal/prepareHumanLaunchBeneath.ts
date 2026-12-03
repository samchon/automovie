import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/*
 * A launch closes the inherited hold at the takeover, but its grip window
 * does not author any joints. Keep that displayed grasp beneath the new
 * tracks until another track writes it. This does not carry an arm goal or
 * prolong custody, so a root-only action moves the grasp without refitting it.
 */
export function prepareHumanLaunchBeneath({
  context,
  entryTime,
  motion,
  offset,
}: Pick<
  IAutoMovieMotionHumanSegment,
  "context" | "entryTime" | "motion" | "offset"
>): IAutoMovieMotionHumanPosture | undefined {
  if (motion.launches.length === 0) return undefined;
  const { entry } = context;
  const time: number = entryTime - offset;
  const channels: Set<AutoMovieMotionHumanChannel> = new Set();
  for (const launch of motion.launches) {
    if (launch.time <= time) continue;
    for (const side of launch.touching ?? []) {
      const hand: `${typeof side}Hand` = `${side}Hand`;
      if (
        entry.holds[side] !== launch.prop ||
        !motion.contacts.some(
          (contact): boolean =>
            contact.part === hand &&
            contact.kind === "grip" &&
            contact.support.kind === "prop" &&
            contact.support.carries !== false &&
            contact.support.subject === launch.prop &&
            contact.start * motion.end <= time + 1e-9 &&
            Math.abs(contact.end * motion.end - launch.time) <= 1e-9,
        )
      )
        continue;
      channels.add(`${side}Arm`);
      channels.add(hand);
    }
  }
  if (channels.size === 0) return undefined;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of entry.pose.joints)
    if (channels.has(motionHumanChannel(joint.bone)))
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
  return {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints,
    limbs: {},
  };
}

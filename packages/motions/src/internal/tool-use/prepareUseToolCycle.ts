import { AutoMovieCoreVector3 } from "@automovie/core";

import type { IPreparedToolCycle } from "./IPreparedToolCycle";
import type { IToolGripPose } from "./IToolGripPose";
import { TOOL_RAISE } from "./TOOL_RAISE";
import { TOOL_TURN } from "./TOOL_TURN";
import { CYCLE } from "./prepare-use-tool-cycle/CYCLE";

/**
 * A reader of the hand at a ratio of the work, 0 at a contact and periodic in 1: a hammer's
 * head rising about the wrist and coming down on the work, a saw's teeth
 * running a quarter of the forearm either way of the work point (Starke and
 * Baber 2017, experiment 5), and each other kind's own stroke.
 *
 * Part of `the tool planner`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `cycle`.
 */
export function prepareUseToolCycle(
  prepared: IPreparedToolCycle,
): (
  ratio: number,
  amplitude?: number,
) => IToolGripPose {
  const { kind, turn, pose, m, work, forward, left }: IPreparedToolCycle =
    prepared;
  // `amplitude` scales a free stroke's excursion about its contact, where
  // every excursion is zero, so the contact stays on the work. A stir's
  // circle is bounded by its vessel and keeps its radius.
  switch (kind) {
    case "hammer":
      // The head rises about the wrist and comes down on the work.
      return (ratio: number, amplitude: number = 1): IToolGripPose =>
        turn!(
          -TOOL_RAISE * amplitude * (0.5 - 0.5 * Math.cos(CYCLE * Math.min(ratio, 1 - ratio))),
        );
    case "saw": {
      // The teeth run a quarter of the forearm either way of the work
      // point, a stroke of half the forearm, about the 14.0 cm median
      // excursion of real sawing (Starke and Baber 2017, experiment 5).
      const reach: number = 0.25 * m.forearm;
      return (ratio: number, amplitude: number = 1): IToolGripPose => ({
        grip: AutoMovieCoreVector3.add(
          pose.grip,
          AutoMovieCoreVector3.scale(
            pose.axis,
            reach * amplitude * Math.sin(CYCLE * ratio),
          ),
        ),
        rotation: pose.rotation,
      });
    }
    case "stir": {
      const r: number = work.radius;
      return (ratio: number): IToolGripPose => {
        const a: number = CYCLE * ratio;
        return {
          grip: AutoMovieCoreVector3.add(
            pose.grip,
            AutoMovieCoreVector3.add(
              AutoMovieCoreVector3.scale(forward, -r * Math.cos(a) + r),
              AutoMovieCoreVector3.scale(left, r * Math.sin(a)),
            ),
          ),
          rotation: pose.rotation,
        };
      };
    }
    case "screwdriver":
      return (ratio: number, amplitude: number = 1): IToolGripPose =>
        turn!(TOOL_TURN * amplitude * Math.sin(CYCLE * ratio));
  }
}

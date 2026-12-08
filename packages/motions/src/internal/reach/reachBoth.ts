import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { humanReachTrajectoryOwn } from "../reach-placement/humanReachTrajectoryOwn";
import { prefixed } from "./prefixed";
import { armBone } from "./reach-both/armBone";
import { ride } from "./reach-both/ride";
import { withParts } from "./withParts";

/**
 * Both arms moved through their stages, each as `arm` moves it: an arm
 * whose goal lies on the other arm (a hand on the other elbow) holds that
 * goal in the other arm's segment, read live, so it rides it, and crossed
 * arms each ride the other.
 */
export function reachBoth<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IBoth<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  for (const { side, named } of [
    { side: "left", named: props.left.side },
    { side: "right", named: props.right.side },
  ] as const)
    if (named !== side)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `${side}.side`,
        value: named,
        feasible: { kind: "alternatives", values: [side] },
        reason: `the ${side} arm's props name the ${named} arm`,
        fix: `name the ${side} arm under ${side}`,
      });
  const leftFollows: boolean = follows(props.left, "right");
  const rightFollows: boolean = follows(props.right, "left");
  if (leftFollows !== rightFollows) {
    const driver: AutoMovieHumanSide = leftFollows ? "right" : "left";
    const follower: AutoMovieHumanSide = leftFollows ? "left" : "right";
    const movement: IAutoMovieMotionHumanPreparedPart = arm(driver, context);
    const supported: IAutoMovieMotionHumanPreparedPart =
      arm(follower, withParts(context, [movement]));
    return joinHumanParts([movement, ride(supported, follower, driver)]);
  }
  return joinHumanParts([arm("left", context), arm("right", context)]);

  function follows(
    armProps: IAutoMovieMotionHumanReach.IArm<Instant>,
    side: AutoMovieHumanSide,
  ): boolean {
    return armProps.stages.some((stage): boolean => {
      if (stage.type !== "goal" || stage.goal.track === "frozen") return false;
      const bone = humanReachTrajectoryOwn(context, stage.goal.target);
      if (bone === undefined) return false;
      return armBone(bone, side);
    });
  }

  function arm(
    side: AutoMovieHumanSide,
    base: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPreparedPart {
    return prefixed(`${side}.`, (): IAutoMovieMotionHumanPreparedPart =>
      AutoMovieMotionHumanReach.arm(base, props[side]),
    );
  }
}

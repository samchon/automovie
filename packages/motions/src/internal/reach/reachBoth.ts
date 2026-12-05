import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { humanReachTrajectoryOwn } from "../reach-placement/humanReachTrajectoryOwn";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { prefixed } from "./prefixed";
import { withParts } from "./withParts";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";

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

function armBone(bone: AutoMovieHumanoidBone, side: AutoMovieHumanSide): boolean {
  const channel = motionHumanChannel(bone);
  return channel === `${side}Arm` || channel === `${side}Hand`;
}

/** Read the already laid driving arm instead of sampling a separate input pass. */
function ride(
  part: IAutoMovieMotionHumanPreparedPart,
  follower: AutoMovieHumanSide,
  driver: AutoMovieHumanSide,
): IAutoMovieMotionHumanPreparedPart {
  const name: string = `reach.${follower}.on`;
  const target = part.inputs.find((input) => input.name === name)?.target;
  if (target?.type !== "link") return part;
  const bone = target.link as AutoMovieHumanoidBone;
  if (!armBone(bone, driver)) return part;
  return {
    ...part,
    inputs: part.inputs.filter((input) => input.name !== name),
    tracks: part.tracks.map((track) => {
      if (track.type !== "limb" || track.input !== name) return track;
      const { input: _input, ...local } = track;
      return { ...local, on: bone };
    }),
  };
}

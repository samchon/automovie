import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { prepareHumanMountedPathsWithout } from "../equestrian/HumanMountedPaths";
import type { IHumanSwungLegSwing } from "./IHumanSwungLegSwing";
import type { IHumanSwungLegKeys } from "./IHumanSwungLegKeys";
import { humanSwungLegWindow } from "./humanSwungLegWindow";
import { prepareHumanSwungLegAt } from "./prepareHumanSwungLegAt";
import type { IHumanSwungLegJoints } from "./IHumanSwungLegJoints";

/**
 * A plan whose swinging legs are keyed in joint space where their world
 * trajectory leaves the leg's range: over that swing (`window`) each such leg's
 * world goal gives way to the joints `at` reads between its keys, found once
 * a leg, at the minimum-jerk share of the swing (Flash and Hogan 1985), so
 * the leg leaves and lands at rest in its joints as the world trajectory leaves
 * and lands at rest on its feet; elsewhere the plan's posture is returned as
 * it was.
 * Parameter body: The body.
 * Parameter plan: The plan, its legs on their world goals.
 * Parameter swingOf: Each leg's swing, or null for a leg that does not swing.
 * Returns: The plan with the swinging legs keyed where they must be.
 */
export function humanSwungLegPlan(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
  swingOf: (side: AutoMovieHumanSide) => IHumanSwungLegSwing | null,
): IAutoMovieMotionHumanActionPlan {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const keys = (side: AutoMovieHumanSide): IHumanSwungLegKeys | null => {
    const swing: IHumanSwungLegSwing | null = swingOf(side);
    if (
      swing === null ||
      Math.max(0, swing[0]) >= Math.min(plan.end, swing[1])
    )
      return null;
    return humanSwungLegWindow(body, side, plan.posture, swing);
  };
  // Each swinging leg's keys with the reader of its joints and the limbs without its goal.
  const swings: IHumanSwungLegSwinging[] = [];
  const left: IHumanSwungLegKeys | null = keys("left");
  if (left !== null)
    swings.push({
      keys: left,
      joints: prepareHumanSwungLegAt(body, left),
      omit: prepareHumanMountedPathsWithout(["leftLeg"]),
    });
  const right: IHumanSwungLegKeys | null = keys("right");
  if (right !== null)
    swings.push({
      keys: right,
      joints: prepareHumanSwungLegAt(body, right),
      omit: prepareHumanMountedPathsWithout(["rightLeg"]),
    });
  const prepareSwing = (read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read =>
    (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const clamped: number = Math.min(plan.end, Math.max(0, t));
      let out: IAutoMovieMotionHumanPosture = read(t, projection, evaluation);
      for (const { keys: found, joints, omit } of swings) {
        if (!(found.start <= clamped && clamped < found.end)) continue;
        out = {
          ...out,
          joints: {
            ...out.joints,
            ...joints(
              share((clamped - found.start) / (found.end - found.start)),
            ),
          },
          limbs: omit(out.limbs),
        };
      }
      return out;
    };
  return {
    ...plan,
    posture: prepareSwing(plan.posture),
    preparePosture: (channels) =>
      prepareSwing(plan.preparePosture?.(channels) ?? plan.posture),
  };
}

/**
 * A swinging leg: its keys, the reader of its joints and the limbs without
 * its goal.
 */
interface IHumanSwungLegSwinging {
  keys: IHumanSwungLegKeys;
  joints: (ratio: number) => IHumanSwungLegJoints;
  omit: (
    goals: IAutoMovieMotionHumanPosture["limbs"],
  ) => IAutoMovieMotionHumanPosture["limbs"];
}

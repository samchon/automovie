import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import type { ICourtShot } from "./ICourtShot";
import { stretchedArm } from "./stretchedArm";

/**
 * The stages of one arm in a shot at the basket.
 *
 * @param form The shot.
 * @param side The arm.
 * @param prop The ball.
 * @param holds Whether this hand carries the ball; the other one lies on the ball's side.
 * @returns The arm's stages from the gather through the follow.
 */
export function courtShot(
  form: ICourtShot, side: AutoMovieHumanSide, prop: string, holds: boolean,
): readonly IAutoMovieMotionHumanReach.IStage<string>[] {
  const places = ["gather", "flight", "release", "follow"] as const;
  if (holds)
    return form.shoots.map((place, index) => ({
      type: "goal", start: places[index]!, goal: stretchedArm.goal(side, place),
      // The ball leaves at the release, and the hand goes on without it.
      ...(index < 3 ? { touch: true } as const : {}),
    }));
  const { until, place } = form.guides;
  return [
    { type: "goal", start: "gather", end: until, goal: onBall(side, prop) },
    {
      type: "goal",
      start: until === "flight" ? "release" : "follow",
      goal: stretchedArm.goal(side, place),
    },
  ];
}

/** The palm on the ball's side, wherever the other hand brings the ball. */
function onBall(
  side: AutoMovieHumanSide,
  prop: string,
): IAutoMovieMotionHumanEffectorGoal {
  const out: 1 | -1 = side === "left" ? 1 : -1;
  const centre = { type: "centre", entity: prop } as const;
  return {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: { type: "between", a: centre, b: centre, axes: "root" },
      x: { radii: { [prop]: out } },
      facing: {
        y: { x: -out, y: 0, z: 0 },
        z: { x: 0, y: 1, z: 0 },
        exact: "y",
      },
    },
    align: "frame",
    track: "live",
  };
}

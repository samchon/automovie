import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";

/** Aim both elbows outward and slightly down, lead arm first. */
export function prepareHumanWeaponPresentPlacedElbows(
  body: IAutoMovieMotionHumanBody,
  plan: IAutoMovieMotionHumanActionPlan,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanActionPlan {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const place = AutoMovieMotionHumanBend.preparePlacedElbows(
    body,
    [
      { side, direction: { x: side === "left" ? 1 : -1, y: -0.5, z: 0 } },
      {
        side: other,
        direction: { x: other === "left" ? 1 : -1, y: -0.5, z: 0 },
      },
    ],
    "grip",
  );
  function prepareRead(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture =>
      place(read(t, projection, evaluation));
  }
  return {
    ...plan,
    posture: prepareRead(plan.posture),
    preparePosture: (channels) =>
      prepareRead(plan.preparePosture?.(channels) ?? plan.posture),
  };
}

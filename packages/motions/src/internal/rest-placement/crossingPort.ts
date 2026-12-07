import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The wrist lifts outside its own elbow and halfway along a forward forearm.
 * The hand that folds over takes another handbreadth forward so its palm
 * passes in front of the other hand's knuckles as the wrists cross. The
 * fingers point forward and the palm faces inward. Both ports ride the chest.
 */
export function crossingPort(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  elbow: IAutoMovieMotionHumanBend.ICrossedArm["elbow"],
): IAutoMovieMotionHumanEffectorGoal {
  const outward: number = side === "left" ? 1 : -1;
  const ahead: number = side === "right" ? context.body.measure.handBreadth : 0;
  const wrist: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "wrist" },
    target: {
      type: "offset",
      of: elbow,
      transform: {
        position: {
          x: outward * context.body.measure.forearmRadius,
          y: 0,
          z: context.body.measure.forearm / 2 + ahead,
        },
        rotation: { x: 0, y: 0, z: outward * Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    },
  };
  if (side === "right") return wrist;
  // The left wrist lifts past the same-side thigh as its fingers open. Move
  // the lower mark half a forearm radius farther out around the lift point,
  // keeping its depth and the length of the approach.
  const halfForearm: number = context.body.measure.forearm / 2;
  const radius: number = context.body.measure.forearmRadius;
  const lateral: number = (3 * radius) / 4;
  const setback: number = AutoMovieEngineVector3.length({
    x: halfForearm,
    y: lateral,
    z: radius,
  });
  const clearance: number = lateral + radius / 2;
  const approach: IAutoMovieVector3 = {
    x: Math.sqrt(halfForearm ** 2 + lateral ** 2 - clearance ** 2),
    y: clearance,
    z: radius,
  };
  return {
    ...wrist,
    approach: AutoMovieEngineVector3.scale(approach, 1 / setback),
    setback,
  };
}

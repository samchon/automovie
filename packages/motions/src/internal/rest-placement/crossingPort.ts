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
  // The lower mark clears the forearm and the inner half of the opening
  // hand as it passes the thigh. Rotate the setback in the frontal plane,
  // preserving its length and its depth in the wrist frame.
  const halfForearm: number = context.body.measure.forearm / 2;
  const radius: number = context.body.measure.forearmRadius;
  const lateral: number = (3 * radius) / 4;
  const setback: number = AutoMovieEngineVector3.length({
    x: halfForearm,
    y: lateral,
    z: radius,
  });
  const frontal: number = Math.hypot(halfForearm, lateral);
  const clearance: number = Math.min(
    frontal,
    radius + context.body.measure.handBreadth / 2,
  );
  const approach: IAutoMovieVector3 = {
    x: Math.sqrt(frontal ** 2 - clearance ** 2),
    y: clearance,
    z: radius,
  };
  return {
    ...wrist,
    approach: AutoMovieEngineVector3.scale(approach, 1 / setback),
    setback,
  };
}

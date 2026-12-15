import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";
import type { ICartoonFaceInputSnapshot } from "./ICartoonFaceInputSnapshot";

/**
 * Capture an owned value snapshot of cartoon face inputs on face rebuild so
 * subsequent frames can test equality without retaining caller references.
 */
export function cloneCartoonFaceInput(
  head: AutoMovieRenderHumanCartoon.IHeadPose | undefined,
  expression: AutoMovieRenderHumanCartoon.IExpression | undefined,
): ICartoonFaceInputSnapshot {
  if (head === undefined && expression === undefined)
    return {
      neutral: true,
      leftH: undefined,
      leftV: undefined,
      rightH: undefined,
      rightV: undefined,
      jawOpening: undefined,
      jawProtrusion: undefined,
      jawLateral: undefined,
      units: [],
      lips: null,
      hasTongue: false,
      hasVisemes: false,
    };
  const units: AutoMovieRenderHumanCartoon.IUnitIntensity[] =
    expression === undefined
      ? []
      : expression.units.map(
          (
            action: AutoMovieRenderHumanCartoon.IUnitIntensity,
          ): AutoMovieRenderHumanCartoon.IUnitIntensity => ({
            unit: action.unit,
            side: action.side,
            intensity: action.intensity,
          }),
        );
  let lips: Map<
    string,
    number | AutoMovieRenderHumanCartoon.IBilateralMouthIntensity
  > | null = null;
  const rawLips: AutoMovieRenderHumanCartoon.IExpressionMouth["lips"] =
    expression?.mouth?.lips;
  if (rawLips !== undefined) {
    for (const key in rawLips) {
      if (Object.prototype.hasOwnProperty.call(rawLips, key)) {
        const value:
          | number
          | AutoMovieRenderHumanCartoon.IBilateralMouthIntensity
          | undefined = rawLips[key as keyof typeof rawLips];
        if (value === undefined) continue;
        if (lips === null) lips = new Map();
        lips.set(
          key,
          typeof value === "number"
            ? value
            : { left: value.left, right: value.right },
        );
      }
    }
  }
  return {
    neutral: false,
    leftH: head?.eyes?.left?.horizontal,
    leftV: head?.eyes?.left?.vertical,
    rightH: head?.eyes?.right?.horizontal,
    rightV: head?.eyes?.right?.vertical,
    jawOpening: head?.jaw?.opening,
    jawProtrusion: head?.jaw?.protrusion,
    jawLateral: head?.jaw?.lateralExcursion,
    units,
    lips,
    hasTongue: expression?.mouth?.tongue !== undefined,
    hasVisemes: expression?.mouth?.visemes !== undefined,
  };
}

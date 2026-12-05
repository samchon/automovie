import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IPrecisionStrokeFormsForm } from "./IPrecisionStrokeFormsForm";
import { precisionStrokeFormsHanded } from "./precisionStrokeFormsHanded";

/**
 * The implement's working direction at impact, grip to working point.
 *
 * A cue points along the shot. Other rows point down from the horizontal by
 * the row's angle and across the shot, to the striking side for a two-handed
 * grip and the other side for a one-handed one, mirrored for a backhand.
 *
 * @param form The row's form.
 * @param side The striking hand.
 * @param direction The shot's horizontal direction, unit.
 * @returns The unit working direction.
 */
export function precisionStrokeFormsAxis(
  form: IPrecisionStrokeFormsForm,
  side: AutoMovieHumanSide,
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  if (form.point === "tip") return direction;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    up,
    direction,
  );
  const down: number = (form.down * Math.PI) / 180;
  const sign: number = precisionStrokeFormsHanded(form, side);
  const reach: number = form.oneHand === true ? -sign : sign;
  return AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(across, reach * Math.cos(down)),
    AutoMovieEngineVector3.scale(up, -Math.sin(down)),
  );
}

import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareBendLowerLower } from "../../bend-lowering/prepareBendLowerLower";
import type { IStance as IPickUpPostureStance } from "../pick-up-posture/IStance";
import type { IRaise as IPickUpLiftRaise } from "./IRaise";

/**
 * The body at a share of the way down and a share of the trunk's inclination.
 * Parameter body: The body.
 * Parameter raise: The raise.
 * Parameter at: The stance's body at a share of the way down.
 * Returns: The posture reader at a share of the way down and a share of the
 * trunk's inclination, each from 0 to 1.
 */
export function prepare(
  body: IAutoMovieMotionHumanBody,
  raise: IPickUpLiftRaise,
  at: IPickUpPostureStance["at"],
): (
  ratio: number,
  inclined: number,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture {
  const trunk: IPickUpLiftRaise["trunk"] = raise.trunk;
  if (trunk === null)
    return (ratio, _inclined, projection) => at(ratio, projection);
  const lower: ReturnType<typeof prepareBendLowerLower> = prepareBendLowerLower(
    body,
    trunk.strategy,
  );
  return (ratio, inclined, projection): IAutoMovieMotionHumanPosture => {
    const posture: IAutoMovieMotionHumanPosture = at(ratio, projection);
    if (inclined <= 0) return posture;
    const pitch: number = trunk.pitch * inclined;
    return lower(
      trunk.complete?.(posture) ?? posture,
      pitch,
      inclined,
      trunk.lean * Math.sin((pitch * Math.PI) / 180),
    );
  };
}

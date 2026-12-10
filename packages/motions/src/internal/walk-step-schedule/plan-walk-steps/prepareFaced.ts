import type {
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IWalkStepsFootprintsHeading } from "../../walk-footprints/IWalkStepsFootprintsHeading";
import { prepareWalkTurn } from "../../walk-footprints/prepareWalkTurn";
import { unwrap } from "./unwrap";

/**
 * The heading faced at a floor point, nearest the starting heading.
 */
export function prepareFaced(
  facing: IAutoMovieMotionHumanWalkFacing.IFacing,
  yaw: number,
): (point: IAutoMovieVector3, time: number) => number {
  if (facing.type === "yaw") {
    const faced: number = unwrap(facing.yaw, yaw);
    if ((facing.keys?.length ?? 0) === 0) return (): number => faced;
    const knots: IWalkStepsFootprintsHeading[] = [{ time: 0, yaw: faced }];
    for (const [i, key] of facing.keys!.entries()) {
      AutoMovieMotionHumanRefusal.Bound.above(
        "facing.keys[" + i + "].time",
        key.time,
        knots.at(-1)!.time,
        "s",
      );
      knots.push({ time: key.time, yaw: unwrap(key.yaw, knots.at(-1)!.yaw) });
    }
    const read: (t: number) => number = prepareWalkTurn(knots);
    return (_point: IAutoMovieVector3, time: number): number => read(time);
  }
  const { toward }: typeof facing = facing;
  const turn: number = facing.turn ?? 0;
  return ({ x, z }: IAutoMovieVector3): number =>
    unwrap(
      (Math.atan2(toward.x - x, toward.z - z) * 180) / Math.PI + turn,
      yaw,
    );
}

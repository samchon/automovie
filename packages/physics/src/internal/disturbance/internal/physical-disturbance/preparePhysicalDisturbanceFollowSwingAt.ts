import { AutoMovieGeometryKeyframeSearch } from "@automovie/geometry";

import type { PhysicalDisturbanceFollow } from "../../physics/dynamics/PhysicalDisturbanceFollow";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
const { prepareFirstAfter } = AutoMovieGeometryKeyframeSearch;

export function preparePhysicalDisturbanceFollowSwingAt(
  swings: readonly PhysicalDisturbanceFollow.ISwing[],
  limb: number,
  bone: string,
): (t: number) => PhysicalIcpPlannerTools.IState {
  const own = swings.filter(
    (swing: PhysicalDisturbanceFollow.ISwing): boolean => swing.limb === limb,
  );
  const after: (t: number) => number =
    prepareFirstAfter(own.length, (index: number): number => own[index]!.start);
  return (t: number): PhysicalIcpPlannerTools.IState => {
    const swing: PhysicalDisturbanceFollow.ISwing | undefined = own[after(t) -
      1];
    if (swing === undefined) throw new Error(`No swing of ${bone}.`);
    return swing.at(t);
  };
}

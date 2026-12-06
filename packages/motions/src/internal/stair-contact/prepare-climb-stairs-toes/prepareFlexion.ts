import { walkLegDorsal } from "../../locomotion/walkLegDorsal";
import type { IClimbStairsRockerFoot } from "../IClimbStairsRockerFoot";
import type { RockedFlexion } from "./RockedFlexion";

export function prepareFlexion(rocker: IClimbStairsRockerFoot): RockedFlexion {
  return (foot, hip, load): number =>
    (foot.print === undefined
      ? rocker.swinging(foot.placement)
      : rocker.prints[foot.print]!)(hip, walkLegDorsal(load)).flexion;
}

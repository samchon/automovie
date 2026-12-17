import type { IHumanWalkPrint } from "../walk-footprints/IHumanWalkPrint";
import type { IHumanWalkFootKey } from "./IHumanWalkFootKey";
import { levelWalkFootPitch as levelPitch } from "./levelWalkFootPitch";

/**
 * The foot flat on its print, at rest.
 */
export function flatWalkFootKey(
  print: IHumanWalkPrint,
  time: number,
): IHumanWalkFootKey {
  return {
    type: "stop",
    time,
    ankle: print.ankle,
    rotation: print.rotation ?? levelPitch(print.yaw, 0),
    toes: 0,
  };
}

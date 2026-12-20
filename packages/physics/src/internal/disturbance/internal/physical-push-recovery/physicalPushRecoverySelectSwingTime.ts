import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalPushRecovery } from "../../physics/dynamics/PhysicalPushRecovery";

export function physicalPushRecoverySelectSwingTime(
  times: readonly number[],
  region: (remaining: number) => PhysicalPlanarPolygon.IPoint[],
  accepts: (
    region: readonly PhysicalPlanarPolygon.IPoint[],
  ) => boolean,
): PhysicalPushRecovery.ISwingTime {
  for (let i: number = 0; i < times.length - 1; ++i) {
    const time: number = times[i]!;
    const polygon = region(time);
    if (accepts(polygon)) return { time, region: polygon };
  }
  return { time: times.at(-1)!, region: undefined };
}

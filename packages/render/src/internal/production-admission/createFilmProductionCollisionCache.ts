import { createVersionedGeometryReadings } from "../collision-inspection/createVersionedGeometryReadings";
import type { IFilmProductionCollisionCache } from "./IFilmProductionCollisionCache";

/** Start the collision state of one film mount, empty until its first inspection. */
export function createFilmProductionCollisionCache(): IFilmProductionCollisionCache {
  return {
    readings: createVersionedGeometryReadings(),
    pairCache: new Map(),
    worlds: new Map(),
    costs: { units: new Map(), debt: 0 },
  };
}

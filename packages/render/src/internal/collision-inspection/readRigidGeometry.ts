import type * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import { readRigidDisplayedGeometry } from "../displayed-geometry/readRigidDisplayedGeometry";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";

/** Read a rigid geometry once for a collision reader. */
export function readRigidGeometry(
  readings: ICollisionGeometryReadings,
  geometry: THREE.BufferGeometry,
): IRigidGeometry {
  if (readings.readRigid !== undefined) return readings.readRigid(geometry);
  const known: IRigidGeometry | undefined = readings.rigid.get(geometry);
  if (known !== undefined) return known;
  const rigid: IRigidGeometry = readRigidDisplayedGeometry(geometry);
  readings.rigid.set(geometry, rigid);
  return rigid;
}

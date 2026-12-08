import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import type { ITopologyInput } from "./ITopologyInput";

/** A cached rigid geometry reading paired with the buffer snapshot that produced it. */
export interface IVersionedRigidGeometry {
  readonly input: ITopologyInput | null;
  readonly hasMorphTargets: boolean;
  readonly rigid: IRigidGeometry;
}

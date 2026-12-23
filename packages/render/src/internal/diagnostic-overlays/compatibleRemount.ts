import * as THREE from "three";

import type { IInspectionTrailRead } from "./IInspectionTrailRead";
import type { ITrailSupport } from "./ITrailSupport";
import { sameInspectionPoint } from "./sameInspectionPoint";

/** Both sampled nodes must occupy the same supported anchor at this handoff. */
export function compatibleRemount(
  positions: readonly number[],
  origin: THREE.Vector3,
  previous: IInspectionTrailRead | undefined,
  current: IInspectionTrailRead | undefined,
): boolean {
  const k: number = positions.length - 3;
  const before: ITrailSupport | undefined = previous?.support;
  const after: ITrailSupport | undefined = current?.support;
  return (
    previous?.compatibleRemount !== undefined &&
    previous.compatibleRemount === current?.compatibleRemount &&
    previous.segment === current.segment &&
    previous.supportFrame !== undefined &&
    previous.supportFrame === current.supportFrame &&
    before?.success === true &&
    after?.success === true &&
    before.path === after.path &&
    before.gap === 0 &&
    after.gap === 0 &&
    before.slip === 0 &&
    after.slip === 0 &&
    sameInspectionPoint(previous.supportAnchor, current.supportAnchor) &&
    sameInspectionPoint(before.local, after.local) &&
    positions[k] === origin.x &&
    positions[k + 1] === origin.y &&
    positions[k + 2] === origin.z
  );
}

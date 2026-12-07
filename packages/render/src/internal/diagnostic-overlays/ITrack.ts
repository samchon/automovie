import * as THREE from "three";

import type { IInspectionTrailRead } from "./IInspectionTrailRead";
import type { IInspectionTrailSegment } from "./IInspectionTrailSegment";

/** One object a trail samples: its path, object, open segment and ancestry. */
export interface ITrack {
  path: string;
  object: THREE.Object3D | undefined;
  active: IInspectionTrailSegment | undefined;
  parents: readonly THREE.Object3D[];
  placed: THREE.Object3D | undefined;
  previous: IInspectionTrailRead | undefined;
  segments: IInspectionTrailSegment[];
}

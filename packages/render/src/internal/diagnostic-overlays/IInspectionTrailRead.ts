import type {
  IAutoMovieInspectionTrail,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderMotionTrailSource } from "../../draw/IAutoMovieRenderMotionTrailSource";

/** The result owns numeric evidence and borrows the current support identity. */
export interface IInspectionTrailRead {
  route: IAutoMovieInspectionTrail.IAuthoredRoute | undefined;
  supportFrame: THREE.Object3D | undefined;
  supportAnchor?: IAutoMovieVector3;
  compatibleRemount?: IAutoMovieRenderMotionTrailSource.ICompatibleRemount;
  sample: IAutoMovieInspectionTrail.ISample;
}

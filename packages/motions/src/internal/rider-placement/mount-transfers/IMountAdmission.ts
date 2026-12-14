import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import type { IHumanMountOnFrameFrame } from "./IHumanMountOnFrameFrame";
import type { IPrepareCoupledMountKey } from "./IPrepareCoupledMountKey";
import type { IPrepareMountMaterialSeatContext } from "./IPrepareMountMaterialSeatContext";

/** The settled key and the fixed inputs of its material fit, without a live reader. */
export interface IMountAdmission {
  body: IAutoMovieMotionHumanBody;
  preferred: IHumanMountOnFrameFrame;
  support: Omit<IPrepareMountMaterialSeatContext, "reader" | "affordances" | "goal">;
  key: IPrepareCoupledMountKey;
}

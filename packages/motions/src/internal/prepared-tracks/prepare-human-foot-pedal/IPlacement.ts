import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlateFrame } from "./IPlateFrame";

export interface IPlacement {
  ankle: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  pitch: number;
  plate: IPlateFrame;
}

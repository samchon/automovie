import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlacement } from "./IPlacement";
import type { IPlateFrame } from "./IPlateFrame";

export interface IRocker {
  rest: IPlacement;
  step: number;
  at(frame: IPlateFrame): IPlacement;
  admit(ankle: IAutoMovieVector3, rotation: IAutoMovieQuaternion, frame: IPlateFrame): void;
}

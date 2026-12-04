import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPostureFoot } from "./IPostureFoot";

export interface IPosturePlacedFoot<
  Effector extends string,
  Link extends string,
> extends IPostureFoot<Effector, Link> {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

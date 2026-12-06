import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITimeTravel } from "./ITimeTravel";

export interface IFittedKey extends Pick<ITimeTravel, "type" | "time"> {
  ankle: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  swivel: number;
  twist: number;
}

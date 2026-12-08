import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";

export interface IReading {
  moving: ISeatedAnkleCrossShape[];
  ankle: IAutoMovieVector3;
  order: number;
}

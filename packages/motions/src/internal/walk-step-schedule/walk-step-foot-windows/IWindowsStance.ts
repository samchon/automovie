import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWindowsLanding } from "./IWindowsLanding";

export interface IWindowsStance extends IWindowsLanding {
  side: AutoMovieHumanSide;
  end: number;
}

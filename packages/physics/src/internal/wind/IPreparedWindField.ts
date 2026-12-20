import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import type { IWindSpectrum } from "./IWindSpectrum";
import { windSpectrum } from "./windSpectrum";

/** A public velocity field with an optional private spectral reader. */
export interface IPreparedWindField extends AutoMoviePhysicsWind.IField {
  [windSpectrum]?: (point: IAutoMovieVector3) => IWindSpectrum;
}

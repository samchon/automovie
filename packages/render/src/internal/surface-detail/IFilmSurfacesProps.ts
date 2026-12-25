import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IAutoMovieRenderSurfaces } from "../../film/IAutoMovieRenderSurfaces";

/** What the levels of a mounted film's surfaces are planned from. */
export interface IFilmSurfacesProps {
  /** The retained edit, which supplies every frame's camera. */
  readonly production: IAutoMovieProductionReader;

  /** The film's surfaces and the rule of their levels. */
  readonly surfaces: IAutoMovieRenderSurfaces;

  /** The delivered window of the gate. Absent: the whole gate. */
  readonly crop: IAutoMovieDeliveryCrop | undefined;

  /** Height of the delivered picture in pixels. */
  readonly height: number;
}

import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";

/** What the garments of a mounted film are planned from. */
export interface IFilmClothProps {
  /** The retained edit, which supplies every frame's camera. */
  readonly production: IAutoMovieProductionReader;

  /** The film's garments and the rule of their levels. */
  readonly garments: IAutoMovieRenderFilmProduction.IGarments;

  /** The delivered window of the gate. Absent: the whole gate. */
  readonly crop: IAutoMovieDeliveryCrop | undefined;

  /** Height of the delivered picture in pixels. */
  readonly height: number;
}

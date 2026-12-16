import type { IAutoMovieHumanParameters } from "@automovie/interface";

/** Editable measurements and the geometry regenerated from them. */
export interface IRegeneration {
  /** Admitted measurements, with lengths in millimetres. */
  parameters: IAutoMovieHumanParameters;

  /** Joint centres in skeleton order as world XYZ triples in metres. */
  joints: number[];

  /** Height of the spine pivot above the ground in metres. */
  spineHeight: number;

  /** Chest pivot above the ground in metres, independent of the cap pole. */
  chestHeight: number;

  /** World XYZ triples in metres in each polygon part's vertex order. */
  parts: Record<string, number[]>;
}

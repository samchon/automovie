import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanParameters,
  IAutoMovieSkeleton,
} from "@automovie/interface";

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

  /** Rest rig and triangle order for exporting the regenerated modules. */
  rig?: {
    skeleton: IAutoMovieSkeleton;
    modules: Record<string, { carrier: AutoMovieHumanoidBone; indices: number[] }>;
    /** Registered coordinates with 90 degrees of left elbow flexion. */
    bent: Record<string, number[]>;
  };
}

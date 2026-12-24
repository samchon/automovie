import type { IAutoMovieRigMaterial } from "@automovie/interface";

/** One material that a loose part names. */
export interface ILooseMaterial {
  /** Its id. */
  readonly id: string;

  /** What the rig declares of it, or `null` when the rig has none with that id. */
  readonly material: IAutoMovieRigMaterial | null;
}

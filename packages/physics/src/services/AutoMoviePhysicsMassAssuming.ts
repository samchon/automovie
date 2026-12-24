import type {
  IAutoMovieRigMass,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { assumeLinkMass } from "../internal/influence/assumeLinkMass";

/** Tell what a link counts as whose mass nobody stated. */
export namespace AutoMoviePhysicsMassAssuming {
  /** What is asked. */
  export interface IProps {
    /** The solids of the link, in its own axes. */
    readonly solids: readonly IAutoMovieRigSolid[];
  }

  /**
   * Assume a mass for a link without one.
   *
   * It weighs as much as the water in the volume of its solids, or one kilogram when they
   * bound none, and turns like an even ball around their middle. Without a solid it weighs
   * nothing. A ground has no volume and counts as no solid. All of it is a guess, so whoever
   * uses it tells a finding with the number.
   *
   * Everything that weighs a link asks here, so a balance and a simulation of one body agree.
   */
  export function assume({ solids }: IProps): IAutoMovieRigMass {
    return assumeLinkMass(solids);
  }
}

import type {
  IAutoMovieRigMaterial,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { pressMaterials } from "../internal/loose-simulation/pressMaterials";

/** Tell how deep a load presses two materials into each other, and how much of that stays. */
export namespace AutoMoviePhysicsPressing {
  /** One touch under a load. */
  export interface IProps {
    /**
     * Material of each side, or `null` for one that nobody states, which is told. A side that is
     * rigid on purpose has a material without rows and without a compliance.
     */
    readonly materials: readonly [
      IAutoMovieRigMaterial | null,
      IAutoMovieRigMaterial | null,
    ];

    /** Newtons with which both press on each other, square to the touch. */
    readonly force: number;

    /** Square metres over which they lie on each other. */
    readonly area: number;
  }

  /** What each side does, in the order of the materials. */
  export interface IPressed {
    /** Metres by which it gives way while the load is on it. */
    readonly depths: readonly [number, number];

    /** Metres of these that stay when the load has gone. */
    readonly stays: readonly [number, number];
  }

  /**
   * Read the depths of one touch from what its materials state.
   *
   * Measured rows give the depth under the pressure, the load over the area. Without rows a stated compliance gives it
   * under the load, up to its greatest compression. A side that states neither gives way by nothing. So a foot in sand, a
   * sleeper on a mattress and a wheel in snow are one reading each, and nothing of soil or filling is solved.
   *
   * @returns The depths. A load beyond the measured rows is told with the greatest measured pressure, and the rows go on as
   *   steeply as before, up to the depth that nothing passes. A side under a load whose material nobody states gives way
   *   by nothing, with a warning.
   */
  export function press(
    props: IProps,
  ): IAutoMovieStagingResult<IPressed, IPressed> {
    return pressMaterials(props);
  }
}

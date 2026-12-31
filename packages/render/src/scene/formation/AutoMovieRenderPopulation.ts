import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import * as buildPopulationModule from "../../internal/formation-instancing/buildPopulation";
import type { IAutoMovieRenderBuildPopulationProps } from "./IAutoMovieRenderBuildPopulationProps";
import type { IAutoMovieRenderPopulationObject } from "./IAutoMovieRenderPopulationObject";

/** Draws what a scene repeats: a crowd, a unit, trees, windows or lamps. */
export namespace AutoMovieRenderPopulation {
  /**
   * Build one population as instanced batches and call its `update` for each
   * picture, since what is drawn and how finely follow from the camera.
   *
   * A model comes from `models` or, already loaded, from `prototypeObjects`. Both
   * are borrowed. What cannot be drawn as asked is drawn as near as it can be, or
   * left out, and the object carries a fault for each. {@link preparePopulation}
   * returns them too.
   */
  export function buildPopulation(
    input: IAutoMovieRenderBuildPopulationProps,
  ): IAutoMovieRenderPopulationObject {
    return buildPopulationModule.buildPopulation(input).value;
  }

  /**
   * Build one population with every finding about its models, members and cues.
   * Dispose the object also when there are findings.
   */
  export function preparePopulation(
    input: IAutoMovieRenderBuildPopulationProps,
  ): IAutoMovieResult<
    IAutoMovieRenderPopulationObject,
    IAutoMovieConstraintError
  > {
    return buildPopulationModule.buildPopulation(input);
  }
}

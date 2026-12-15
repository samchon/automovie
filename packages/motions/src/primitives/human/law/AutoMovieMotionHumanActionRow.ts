import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { actionRowOf } from "../../../internal/action-row/actionRowOf";

/** Derive named authoring rows from existing action laws. */
export namespace AutoMovieMotionHumanActionRow {
  /**
   * Name a row of an action.
   *
   * @param name The row's name, as the composition will call it.
   * @param law The action it is a row of.
   * @param fixed The parameters the row fixes; the composition gives the rest.
   * @returns The row's law, to register with a performance and a chain.
   */
  export function of<P extends object, Fixed extends keyof P>(
    name: string,
    law: IAutoMovieMotionHumanActionLaw<P>,
    fixed: Pick<P, Fixed>,
  ): IAutoMovieMotionHumanActionLaw<Omit<P, Fixed>> {
    return actionRowOf<P, Fixed>(name, law, fixed);
  }
}

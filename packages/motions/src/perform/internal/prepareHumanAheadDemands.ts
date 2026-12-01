import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import { readHumanPlaying } from "./readHumanPlaying";
import { findHumanPerson } from "./findHumanPerson";

/*
 * What the performer's next action on a prop demands of the grasp taken
 * before it: the first later action that names the prop among its demands,
 * read from the later actions' playings alone.
 *
 * The later actions' demands are read once here, in order; a read only
 * filters them by the prop.
 */
export function prepareHumanAheadDemands(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  ordinal: number,
): (prop: string) => readonly IAutoMovieMotionHumanActionContext.IDemand[] {
  const laters: readonly (readonly IAutoMovieMotionHumanPlaying.IDemand[])[] =
    (findHumanPerson(self, subject)?.intended ?? [])
      .slice(ordinal + 1)
      .map(
        (later: IAutoMovieIntent): readonly IAutoMovieMotionHumanPlaying.IDemand[] =>
          readHumanPlaying(later).demands ?? [],
      );
  return (
    prop: string,
  ): readonly IAutoMovieMotionHumanActionContext.IDemand[] =>
    laters
      .map(
        (
          demands: readonly IAutoMovieMotionHumanPlaying.IDemand[],
        ): readonly IAutoMovieMotionHumanPlaying.IDemand[] =>
          demands.filter(
            (demand: IAutoMovieMotionHumanPlaying.IDemand): boolean =>
              demand.prop === prop,
          ),
      )
      .find(
        (demands: readonly IAutoMovieMotionHumanPlaying.IDemand[]): boolean =>
          demands.length !== 0,
      ) ?? [];
}

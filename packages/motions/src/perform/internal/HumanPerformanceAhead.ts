import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import { readHumanPlaying } from "./readHumanPlaying";

/*
 * What the composition says of a performer's later actions while one is
 * placed, read from their playings alone.
 */
export namespace HumanPerformanceAhead {
  /*
   * What the performer's next action on a prop demands of the grasp taken
   * before it: the first later action that names the prop among its parameters.
   */
  export function reader(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    ordinal: number,
  ): (prop: string) => readonly IAutoMovieMotionHumanActionContext.IDemand[] {
    return (
      prop: string,
    ): readonly IAutoMovieMotionHumanActionContext.IDemand[] =>
      (self.intended.get(subject) ?? [])
        .slice(ordinal + 1)
        .map(
          (
            later: IAutoMovieIntent,
          ): readonly IAutoMovieMotionHumanPlaying.IDemand[] =>
            (readHumanPlaying(later).demands ?? []).filter(
              (demand: IAutoMovieMotionHumanPlaying.IDemand): boolean =>
                demand.prop === prop,
            ),
        )
        .find(
          (
            demands: readonly IAutoMovieMotionHumanPlaying.IDemand[],
          ): boolean => demands.length !== 0,
        ) ?? [];
  }

  /*
   * How the composition cuts an action into the performer's next one, with
   * what that one plants; none when it is not cut at its own event or share.
   */
  export function cut(
    self: IAutoMovieMotionHumanPerformanceState,
    intent: IAutoMovieIntent,
    ordinal: number,
  ): IAutoMovieMotionHumanActionContext.ICut | undefined {
    const until: IAutoMovieIntent.IUntil | undefined = intent.until;
    if (
      until === undefined ||
      (until.type !== "share" && until.type !== "event")
    )
      return undefined;
    const next: IAutoMovieIntent | undefined = (self.intended.get(
      intent.subject,
    ) ?? [])[ordinal + 1];
    const plant: IAutoMovieMotionHumanActionContext.IPlant | undefined =
      next === undefined ? undefined : readHumanPlaying(next).plant;
    return {
      ...(until.type === "event"
        ? { event: until.event }
        : { share: until.share }),
      ...(plant === undefined ? {} : { plant }),
    };
  }
}

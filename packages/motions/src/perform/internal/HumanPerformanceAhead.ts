import type {
  IAutoMovieIntent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDescriptor,
  IAutoMovieMotionHumanPerformanceState,
} from "@automovie/interface";

/*
 * What the composition says of a performer's later actions while one is
 * placed, read from their descriptors and parameters alone.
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
    ): readonly IAutoMovieMotionHumanActionContext.IDemand[] => {
      const intent: IAutoMovieIntent | undefined = (
        self.intended.get(subject) ?? []
      )
        .slice(ordinal + 1)
        .find((later: IAutoMovieIntent): boolean =>
          Object.values(given(self, later)).includes(prop),
        );
      if (intent === undefined) return [];
      const params: Readonly<Record<string, unknown>> = given(self, intent);
      return (
        self.templates.get(intent.capability)?.descriptor.demands ?? []
      ).flatMap(
        (
          demand: IAutoMovieMotionHumanDescriptor.IDemand,
        ): IAutoMovieMotionHumanActionContext.IDemand[] =>
          params[demand.prop] === prop
            ? [
                {
                  point: demand.point,
                  target: params[
                    demand.target
                  ] as IAutoMovieMotionHumanActionContext.IDemand["target"],
                  bound: demand.bound,
                },
              ]
            : [],
      );
    };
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
    const plants: IAutoMovieMotionHumanDescriptor.IPlant | undefined =
      next === undefined
        ? undefined
        : self.templates.get(next.capability)?.descriptor.plants;
    const prop: unknown =
      next === undefined || plants === undefined
        ? undefined
        : given(self, next)[plants.prop];
    return {
      ...(until.type === "event"
        ? { event: until.event }
        : { share: until.share }),
      ...(plants === undefined || typeof prop !== "string"
        ? {}
        : { plant: { prop, end: plants.end, lean: plants.lean } }),
    };
  }
}

/*
 * An intent's parameters under its row's fixed ones.
 */
function given(
  self: IAutoMovieMotionHumanPerformanceState,
  intent: IAutoMovieIntent,
): Readonly<Record<string, unknown>> {
  return {
    ...(intent.parameters?.params as object | undefined),
    ...self.templates.get(intent.capability)?.descriptor.fixed,
  };
}

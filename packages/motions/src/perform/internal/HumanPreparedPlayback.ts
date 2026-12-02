import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlayback,
} from "@automovie/interface";

/*
 * Pass a native action's phase evaluators to its display leaf. Public authoring
 * still reads the plan's posture callback. A law supplies its exact event
 * boundaries and owns the mathematics and validity of each evaluator. The
 * binding is the plan's own record
 * (`IAutoMovieMotionHumanActionPlan.playback`).
 */
export namespace HumanPreparedPlayback {
  /*
   * The type a binding keeps a body as: it reads only the body's identity, so
   * callers pass their whole body and a test a small record.
   */
  export type IBody = Pick<IAutoMovieMotionHumanBody, "skeleton">;

  /*
   * Bind a copy of the phase records to their native plan.
   * Parameter plan: The plan the phases stand for.
   * Parameter body: The body they were authored for, kept as passed.
   * Parameter source: The phases.
   */
  export function attach(
    plan: IAutoMovieMotionHumanActionPlan,
    body: IBody,
    source: IAutoMovieMotionHumanPlayback,
  ): void {
    plan.playback = {
      body,
      original: plan.posture,
      source: {
        ...source,
        phases: source.phases.map(
          (
            phase: IAutoMovieMotionHumanPlayback.IPhase,
          ): IAutoMovieMotionHumanPlayback.IPhase => ({ ...phase }),
        ),
      },
      ready: source.prepare === undefined,
    };
  }

  /*
   * Bind a composed posture after it replaces the underlying plan's authoring.
   * Preserve the predecessor's optional native setup. A composed posture cannot
   * reuse a fit resolved against the predecessor alone.
   */
  export function rebindPosture(
    plan: IAutoMovieMotionHumanActionPlan,
    predecessor: IAutoMovieMotionHumanActionPlan,
    body: IBody,
  ): IAutoMovieMotionHumanActionPlan {
    const posture: IAutoMovieMotionHumanActionPlan["posture"] = plan.posture;
    const prepare: IAutoMovieMotionHumanPlayback["prepare"] =
      predecessor.playback?.source.prepare;
    attach(plan, body, {
      mode: "posture",
      phases: [
        {
          start: 0,
          end: plan.end,
          sample: (
            ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
          ): IAutoMovieMotionHumanPlayback.ISample => ({
            posture: posture(...args),
          }),
        },
      ],
      ...(prepare === undefined ? {} : { prepare }),
    });
    return plan;
  }

  /*
   * Whether a reader is the plan's bound authoring or its placed wrapper, for a
   * law's unchanged-input interval declaration after placement.
   * Parameter plan: The plan.
   * Parameter reader: The reader.
   * Returns: Whether the plan's playback stands for it.
   */
  export function owns(
    plan: IAutoMovieMotionHumanActionPlan,
    reader: IAutoMovieMotionHumanActionPlan["posture"],
  ): boolean {
    const binding: IAutoMovieMotionHumanPlayback.IBinding | undefined =
      plan.playback;
    return (
      binding !== undefined &&
      (reader === binding.original || reader === binding.located)
    );
  }
}

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperationLength,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanOperationScope } from "../motion-compiler/timing/IHumanOperationScope";
import type { IHumanOperationTiming } from "../motion-compiler/timing/IHumanOperationTiming";
import { timeHumanOperation } from "../motion-compiler/timing/timeHumanOperation";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";

/** The time an operation takes, or the stretch between two of its events. */
export function measurePhaseOperation(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  { operation, start, end }: IAutoMovieMotionHumanOperationLength,
  scope?: IHumanOperationScope,
): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
  const timed: ReturnType<typeof timeHumanOperation> = timeHumanOperation(
    context,
    `${axis}.operation`,
    operation,
    scope,
  );
  if (!timed.success) return timed;
  const { seconds, events, uses }: IHumanOperationTiming = timed.value;
  const from: ReturnType<typeof read> = read("start", start, 0);
  if (!from.success) return from;
  const to: ReturnType<typeof read> = read("end", end, seconds);
  if (!to.success) return to;
  if (to.value < from.value)
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.end`,
      value: end ?? "end",
      reason: `the operation reaches "${end ?? "end"}" at ${to.value} s, before "${start}" at ${from.value} s`,
      fix: "name the two events in the order they happen",
    }, context.offset);
  return { ...timed, value: { duration: to.value - from.value, uses } };

  /** The second of a named event, or the operation's own boundary. */
  function read(
    field: "start" | "end",
    name: string | undefined,
    boundary: number,
  ): IAutoMovieResult<number, IAutoMovieMotionError, null> {
    if (name === undefined) return { success: true, value: boundary };
    const time: number | undefined = events.find(
      (event): boolean => event.name === name,
    )?.time;
    return time !== undefined
      ? { success: true, value: time }
      : refuseHumanMotion({
          kind: "parameter",
          performer: context.subject,
          axis: `${axis}.${field}`,
          value: name,
          reason: `"${operation.type}" has no event "${name}" to time by`,
          fix:
            events.length === 0
              ? "time the whole operation"
              : `name one of ${events.map((event) => event.name).join(", ")}`,
        }, context.offset);
  }
}

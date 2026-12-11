import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { admitSurfaceSwim } from "./admitSurfaceSwim";
import { prepareBaseSwimPath } from "./prepareBaseSwimPath";
import { prepareSurfaceStroke } from "./prepareSurfaceStroke";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";

/** Fit strokes and their cues in the authored window, holding the entry before it. */
export function prepareBaseSwim<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISwim<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const prepared = readHumanValidation(context, () => place(context, props));
  return prepared.success ? prepared.value : prepared;
}

function place<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISwim<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const { stroke: kind } = props;
  let cycles: number;
  let planned: ReturnType<typeof prepareSurfaceStroke>;
  if (props.path === undefined) {
    const admitted: ReturnType<typeof admitSurfaceSwim> = admitSurfaceSwim(
      props,
    );
    cycles = admitted.cycles;
    planned = prepareSurfaceStroke(
      { ...context, params: { kind, water: admitted.water } },
      { cycles },
    );
  } else {
    const prepared: ReturnType<typeof prepareBaseSwimPath> =
      prepareBaseSwimPath(context, props, props.path);
    if (!prepared.success) return prepared;
    cycles = prepared.value.measure.cycles;
    planned = { ...prepared, value: prepared.value.motion };
  }
  if (planned.value === null) return noHumanMotionValue(planned);
  const motion: IHumanPlan = planned.value;
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const earliest: number = start + motion.end;
  if (end < earliest - 1e-9)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "to",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: earliest,
        maximum: null,
        unit: "s",
      },
      reason: `${cycles} cycles from ${start.toFixed(3)} s need until ${earliest.toFixed(3)} s`,
      fix: "end the swim later",
    });
  const duration: number = props.phases.end;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const { preparePosture }: IHumanPlan = motion;
  const names: Set<string> = new Set(motion.events.map(({ name }) => name));
  const events: IAutoMovieMotionEvent[] = [...motion.events];
  for (let i: number = 0; planned.success && i < cycles; i++) {
    const name: string = `stroke${i + 1}`;
    if (!names.has(name)) events.push({ name, time: (i * motion.end) / cycles });
  }
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan({
    ...motion,
    end: duration,
    base: { kind: "immersed" },
    events: events.map((event) => ({
      ...event,
      time: start + event.time,
    })),
    posture: inWindow(motion.posture),
    ...(preparePosture === undefined
      ? {}
      : { preparePosture: (channels) => inWindow(preparePosture(channels)) }),
  });
  return { ...planned, value };

  function inWindow(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) =>
      t < start
        ? entry
        : read(Math.min(t - start, motion.end), projection, evaluation);
  }
}

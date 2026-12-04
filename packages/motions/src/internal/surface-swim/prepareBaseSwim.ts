import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitSurfaceSwim } from "./admitSurfaceSwim";
import { prepareBaseSwimPath } from "./prepareBaseSwimPath";
import { prepareSurfaceStroke } from "./prepareSurfaceStroke";

/** Fit strokes and their cues in the authored window, holding the entry before it. */
export function prepareBaseSwim<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISwim<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { stroke: kind } = props;
  let cycles: number;
  let motion: IHumanPlan;
  if (props.path === undefined) {
    const admitted: ReturnType<typeof admitSurfaceSwim> = admitSurfaceSwim(
      props,
    );
    cycles = admitted.cycles;
    motion = prepareSurfaceStroke(
      { ...context, params: { kind, water: admitted.water } },
      { cycles },
    );
  } else {
    const prepared: ReturnType<typeof prepareBaseSwimPath> =
      prepareBaseSwimPath(context, props, props.path);
    cycles = prepared.measure.cycles;
    motion = prepared.motion;
  }
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const earliest: number = start + motion.end;
  if (end < earliest - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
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
  for (let i: number = 0; i < cycles; i++) {
    const name: string = `stroke${i + 1}`;
    if (!names.has(name)) events.push({ name, time: (i * motion.end) / cycles });
  }
  return prepareHumanPlan({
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

  function inWindow(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) =>
      t < start
        ? entry
        : read(Math.min(t - start, motion.end), projection, evaluation);
  }
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanSwim,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionManner } from "../phase-clock/motionManner";
import { admitSurfaceSwim } from "./admitSurfaceSwim";
import { CYCLE as PLAN_SWIM_SURFACE_PADDLE_CYCLE } from "./plan-swim-surface-paddle/CYCLE";
import { prepareBaseSwimPath } from "./prepareBaseSwimPath";
import { readSurfaceSwimPeriod } from "./readSurfaceSwimPeriod";
import { period as swimStrokePeriod } from "./swim-stroke/period";

/** Measure the admitted cycles on the selected stroke's clock. */
export function measureBaseSwim(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureSwim,
): IAutoMovieMotionHumanBase.ISwimMeasure {
  try {
    if (props.path !== undefined)
      return prepareBaseSwimPath(context, props, props.path).measure;
    const { cycles } = admitSurfaceSwim(props);
    const { tempo }: IAutoMovieMotionManner.IModifiers = motionManner(
      context,
      undefined,
    );
    const kind: IAutoMovieMotionHumanSwim.Kind = props.stroke;
    const period: number =
      kind === "treadWater" || kind === "frontCrawl"
        ? readSurfaceSwimPeriod(context, kind === "frontCrawl").value * tempo
          : kind === "dogPaddle"
            ? PLAN_SWIM_SURFACE_PADDLE_CYCLE.paddle * tempo
            : kind === "falter"
              ? PLAN_SWIM_SURFACE_PADDLE_CYCLE.falter * tempo
              : swimStrokePeriod(kind, tempo);
    return { success: true, cycles, duration: cycles * period };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}

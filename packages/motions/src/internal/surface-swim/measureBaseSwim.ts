import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanSwim,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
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
  if (props.path !== undefined) {
    const prepared = prepareBaseSwimPath(context, props, props.path);
    return prepared.success ? { ...prepared, value: prepared.value.measure } : prepared;
  }
  return readHumanValidation(context, () => {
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
    return { cycles, duration: cycles * period };
  });
}

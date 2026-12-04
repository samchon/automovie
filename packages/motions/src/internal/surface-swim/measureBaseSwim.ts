import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanSwim,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { motionManner } from "../../compose/internal/motionManner";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { SwimStroke } from "../../sport/internal/SwimStroke";
import { planSwimSurfacePaddle } from "../../sport/internal/planSwimSurfacePaddle";
import { SURFACE_SWIM_CYCLE_CYCLE } from "./SURFACE_SWIM_CYCLE_CYCLE";
import { admitSurfaceSwim } from "./admitSurfaceSwim";
import { prepareBaseSwimPath } from "./prepareBaseSwimPath";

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
      kind === "treadWater"
        ? tempo
        : kind === "frontCrawl"
          ? SURFACE_SWIM_CYCLE_CYCLE * tempo
          : kind === "dogPaddle"
            ? planSwimSurfacePaddle.CYCLE.paddle * tempo
            : kind === "falter"
              ? planSwimSurfacePaddle.CYCLE.falter * tempo
              : SwimStroke.period(kind, tempo);
    return { success: true, cycles, duration: cycles * period };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}

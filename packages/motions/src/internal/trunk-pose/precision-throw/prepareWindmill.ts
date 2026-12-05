import { AutoMovieEngineMotionSampling, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanFrame, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";

/**
 * A full windmill arm circle blending from the entry hand pose to the regular
 * release chamber. The radius is proportional to arm length and provisional.
 * See WBSC 2026–2029 Fast Pitch Rule 4.3.3 and Oliver et al., the windmill
 * pelvis and trunk measurements (PMC8358524).
 */
export function prepareWindmill(
  frame: IAutoMovieMotionHumanFrame,
  arm: number,
  chamber: IAutoMovieVector3,
): (rest: IAutoMovieVector3, ratio: number) => IAutoMovieVector3 {
  const radius: number = 0.8 * arm;
  const point = prepareHumanFramePoint({ ...frame, origin: chamber });
  const jerk = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (rest: IAutoMovieVector3, ratio: number): IAutoMovieVector3 => {
    const angle: number = 2 * Math.PI * ratio;
    return AutoMovieEngineVector3.prepareLerp(
      rest,
      point({
        x: 0,
        y: radius * (1 - Math.cos(angle)),
        z: radius * Math.sin(angle),
      }),
    )(jerk(Math.min(ratio * 5, 1)));
  };
}

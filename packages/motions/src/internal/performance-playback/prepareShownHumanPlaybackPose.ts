import type {
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanPerformanceSimulation } from "../../perform/internal/HumanPerformanceSimulation";

/** Layer successive bakes in declaration order, letting later windows take over. */
export function prepareShownHumanPlaybackPose(
  windows: readonly HumanPerformanceSimulation.IReading[],
  subject: string,
): IShowBakedHumanPose | undefined {
  const layers: IHumanPlaybackLayer[] = windows.flatMap(
    (reading: HumanPerformanceSimulation.IReading): IHumanPlaybackLayer[] => {
      const performer: HumanPerformanceSimulation.IPerformer | undefined =
        HumanPerformanceSimulation.performer(reading, subject);
      return performer === undefined
        ? []
        : [
            {
              covers: HumanPerformanceSimulation.prepareCovers(reading, performer),
              pose: HumanPerformanceSimulation.preparePose(reading, performer),
            },
          ];
    },
  );
  if (layers.length === 0) return undefined;
  return (t: number, base: IAutoMoviePose): IAutoMoviePose => {
    let pose: IAutoMoviePose = base;
    for (const layer of layers)
      if (layer.covers(t)) pose = layer.pose(t, pose);
    return pose;
  };
}

/** One compiled simulation layer's coverage and pose transformation. */
interface IHumanPlaybackLayer {
  covers: (t: number) => boolean;
  pose: IShowBakedHumanPose;
}

/** Film seconds and the pose already shown by preceding windows. */
type IShowBakedHumanPose = (t: number, base: IAutoMoviePose) => IAutoMoviePose;

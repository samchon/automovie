import type {
  IAutoMoviePose,
} from "@automovie/interface";

import { findHumanSimulatedPerformer } from "../simulation-playback/findHumanSimulatedPerformer";
import type { IHumanSimulatedPerformer } from "../simulation-playback/IHumanSimulatedPerformer";
import type { IHumanSimulationReading } from "../simulation-playback/IHumanSimulationReading";
import { prepareHumanSimulationCoverage } from "../simulation-playback/prepareHumanSimulationCoverage";
import { preparePoseFromHumanSimulation } from "../simulation-playback/preparePoseFromHumanSimulation";

/** Layer successive bakes in declaration order, letting later windows take over. */
export function prepareShownHumanPlaybackPose(
  windows: readonly IHumanSimulationReading[],
  subject: string,
): IShowBakedHumanPose | undefined {
  const layers: IHumanPlaybackLayer[] = windows.flatMap(
    (reading: IHumanSimulationReading): IHumanPlaybackLayer[] => {
      const performer: IHumanSimulatedPerformer | undefined =
        findHumanSimulatedPerformer(reading, subject);
      return performer === undefined
        ? []
        : [
            {
              covers: prepareHumanSimulationCoverage(reading, performer),
              pose: preparePoseFromHumanSimulation(reading, performer),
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

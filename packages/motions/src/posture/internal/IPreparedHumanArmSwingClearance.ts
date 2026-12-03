import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { HumanArmSwingAngles } from "./HumanArmSwingAngles";
import type {
  HumanArmSwingBaseline as Baseline,
} from "./HumanArmSwingBaseline";
import type { HumanArmSwingEntered } from "./HumanArmSwingEntered";

interface IPreparedSwingClearance {
  baseline(entered?: HumanArmSwingEntered): readonly Baseline[];
  write(
    posture: IAutoMovieMotionHumanPosture,
    resolved?: IAutoMoviePose,
    maxima?: Readonly<Record<AutoMovieHumanSide, number>>,
    hinted?: HumanArmSwingAngles,
    held?: readonly Baseline[],
    entered?: HumanArmSwingEntered,
    at?: number,
  ): IAutoMovieMotionHumanPosture;
}

export type { IPreparedSwingClearance as IPreparedHumanArmSwingClearance };

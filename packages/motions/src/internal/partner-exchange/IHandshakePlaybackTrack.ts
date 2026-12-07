import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrehension,
} from "@automovie/interface";

import type { preparePrehensionShape } from "../prehension/preparePrehensionShape";

/**
 * The physical clasp, its three transport windows and the base the hand rides.
 */
export interface IHandshakePlaybackTrack {
  body: IAutoMovieMotionHumanBody;
  side: AutoMovieHumanSide;
  base: IAutoMovieMotionHumanActionPlan;
  reach: number;
  shake: number;
  back: number;
  duration: number;
  release: number;
  clasp: IAutoMovieMotionHumanHand.IWrist;
  fingers: IAutoMovieMotionHumanPosture["joints"];
  reference: IAutoMovieHumanLimbReference;
  out: IAutoMovieMotionHumanPrehension.ITransport;
  home: IAutoMovieMotionHumanPrehension.ITransport;
  shapeAt: ReturnType<typeof preparePrehensionShape>;
  returnShape: ReturnType<typeof preparePrehensionShape>;
  amplitude: number;
  frequency: number;
}

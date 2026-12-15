import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IMountPalmStation } from "./IMountPalmStation";
import type { prepareSeatedPalms } from "./prepareSeatedPalms";

/** Prepared thigh and palm geometry for the rider who entered this climb. */
export interface IMountPalmPlacement {
  body: IAutoMovieMotionHumanBody;
  entry: IAutoMovieMotionHumanPosture;
  palms: ReturnType<typeof prepareSeatedPalms>;
  stations: Map<number, IMountPalmStation>;
}

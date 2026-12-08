import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { FixedSeatAngles } from "../FixedSeatAngles";
import type { FixedSeatPair } from "../FixedSeatPair";
import type { AngleConversion } from "./AngleConversion";

export interface IClavicle {
  side: AutoMovieHumanSide;
  bone: AutoMovieHumanoidBone;
  placed: IAutoMovieResolvedBone;
  tip: IAutoMovieVector3;
  length: number;
  arm: number;
  sign: number;
  flex: FixedSeatPair;
  abduct: FixedSeatPair;
  flexionClinical: AngleConversion;
  abductionClinical: AngleConversion;
  entry: FixedSeatAngles;
  rel: IAutoMovieVector3;
  start: FixedSeatPair;
}

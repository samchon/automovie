import type { AutoMovieHumanSide, AutoMovieHumanoidBone, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";
import type { Pair } from "./Pair";
import type { Angles } from "./Angles";
import type { AngleConversion } from "./AngleConversion";

export interface IClavicle {
  side: AutoMovieHumanSide;
  bone: AutoMovieHumanoidBone;
  placed: IAutoMovieResolvedBone;
  tip: IAutoMovieVector3;
  length: number;
  arm: number;
  sign: number;
  flex: Pair;
  abduct: Pair;
  flexionClinical: AngleConversion;
  abductionClinical: AngleConversion;
  entry: Angles;
  rel: IAutoMovieVector3;
  start: Pair;
}

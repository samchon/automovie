import type {
  IAutoMovieMotionHumanQuadraticProgram,
} from "@automovie/interface";

import type { IHumanQuadraticInitial } from "./IHumanQuadraticInitial";

/** A solve's answer and the initial factor the same model can use again. */
export interface IHumanQuadraticSolveResult {
  state: IAutoMovieMotionHumanQuadraticProgram.IState;
  initial: IHumanQuadraticInitial;
}

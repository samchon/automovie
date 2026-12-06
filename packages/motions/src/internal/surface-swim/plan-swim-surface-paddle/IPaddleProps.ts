import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** The body, entry, water plane and clock of a dog paddle or a falter. */
export interface IPaddleProps {
  body: IAutoMovieMotionHumanBody;
  entry: IAutoMovieMotionHumanPosture;
  water: number;
  tempo: number;
  cycles: number;
  turn: number;
  falter: boolean;
  stationary?: boolean;
}

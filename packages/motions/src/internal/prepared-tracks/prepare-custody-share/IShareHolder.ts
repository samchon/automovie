import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedom,
} from "@automovie/interface";

export interface IShareHolder {
  index: number;
  subject: string;
  side: AutoMovieHumanSide;
  site: IAutoMovieAffordance;
  startsHeld: boolean;
  continues: boolean;
  start: number;
  end: number;
  freedom?: IAutoMovieMotionContactFreedom;
}

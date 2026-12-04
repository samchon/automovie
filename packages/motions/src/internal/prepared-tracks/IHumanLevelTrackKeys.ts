import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";

/*
 * A bone whose axis is kept on a world direction.
 */
export interface IHumanLevelTrackKeys extends IHumanTrackKeys {
  /* The bone. */
  bone: AutoMovieHumanoidBone;

  /* The axis kept, in the bone's own frame, unit length. */
  axis: IAutoMovieVector3;

  /* The world direction it is kept on, unit length; straight up when absent. */
  toward?: IAutoMovieVector3;
}

import type {
  AutoMovieHumanoidBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Region } from "./Region";

/**
 * One side's bones, bearing parts and prepared toe normal.
 */
export interface ISide {
  toes: AutoMovieHumanoidBone;
  toe: IAutoMovieVector3 | undefined;
  heel: Region;
  foot: RegExp;
  shin: AutoMovieHumanoidBone;
  shinBearing: RegExp;
  knee: Region;
  hand: "leftHand" | "rightHand";
  handBearing: RegExp;
}

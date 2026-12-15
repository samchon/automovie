import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStrikeProfile } from "./IStrikeProfile";

export interface IStrikePosition {
  windup: number;
  time: number;
  through: number;
  direction: IAutoMovieVector3;
  profile: IStrikeProfile;
  shin?: IShinDrive;
  chamber?: (time: number) => IAutoMovieVector3;
}

interface IShinDrive {
  share: number;
  speed: number;
}

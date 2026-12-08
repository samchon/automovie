import type { AutoMovieHumanoidBone } from "@automovie/interface";

export interface IPrepareKeepHumanClearanceStopped {
  success: false;
  part: AutoMovieHumanoidBone;
  short: number;
  reason: "held" | "gradient" | "budget";
}

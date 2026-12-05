import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * The prepared goal and reader of a dismount stance.
 */
/**
 * A hinged foot goal with its toes, or the native joints if not hinged.
 */
export interface IPrepareMountOffFloorPlaced {
  goal?: IAutoMovieHumanLimbGoal;
  joints: IAutoMovieMotionHumanPosture["joints"];
}

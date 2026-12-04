import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegmentState,
} from "@automovie/interface";
import { prepareReadHumanSimulatedPose } from "../../perform/internal/prepareReadHumanSimulatedPose";

/** The baked profile and frame readers for one simulated performer. */
export interface IHumanSimulatedPerformer {
  /*
   * The performer's subject id.
   */
  subject: string;

  /*
   * The profile the window solved: the body's, its hands with their fingers,
   * its toes and its neck with the head welded into the segments above them
   * (`weldHumanSimulationProfile`).
   */
  profile: IAutoMoviePhysicalProfile;

  /*
   * The pose of a solved frame laid over a kinematic one.
   */
  read: ReturnType<typeof prepareReadHumanSimulatedPose>;

  /* Read this member's baked frames. */
  frame: IHumanSimulationFrameReader;
}

/** Read a baked performer?s segment states at window-local seconds. */
type IHumanSimulationFrameReader = (t: number) => Record<string, IAutoMoviePhysicalSegmentState>;

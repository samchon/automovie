import type { AutoMovieHumanSide } from "@automovie/interface";
import { prepareStrikingLegGoals } from "../striking-legs/prepareStrikingLegGoals";

/** The feet, leg targets and support intervals of the staged posture. */
export interface IStrikingDefenceFootwork {
  /**
   * Each foot's touchdown second on the defence's clock; zero for a foot that
   * bears at the cut.
   */
  touchdown: Record<AutoMovieHumanSide, number>;

  /**
   * The second the checking leg may leave the floor, after the other foot has
   * landed.
   */
  release: number;

  /**
   * The displayed leg goals at a second of the defence.
   */
  legs(t: number): ReturnType<ReturnType<typeof prepareStrikingLegGoals>>;
}

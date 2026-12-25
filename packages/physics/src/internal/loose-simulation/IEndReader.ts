import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseEnd } from "./ILooseEnd";

/**
 * Prepares an end of a hold or a frame of a law.
 *
 * @param statement Number of the statement that names it.
 * @param framed Whether somebody asks for its axes.
 * @returns `null` when nobody tells how it moves.
 */
export type IEndReader = (
  statement: number,
  end: AutoMoviePhysicsLooseSimulation.IEnd | AutoMoviePhysicsInfluencePreparing.IFrame,
  framed: boolean,
) => ILooseEnd | null;

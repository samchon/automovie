import type { IAutoMovieStagingResult } from "@automovie/interface";

import { handLoose } from "../internal/loose-simulation/handLoose";
import type { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

/** Hand the state of a loose part to a request that is not the one that wrote it. */
export namespace AutoMoviePhysicsLooseHanding {
  /** What is asked. */
  export interface IProps {
    /** The state as a request handed it out. */
    readonly state: AutoMoviePhysicsLooseSimulation.IState;

    /**
     * Whether the seconds and the numbers of the statements mean the same in the later request. Only then a
     * cut that has begun goes on in it.
     */
    readonly continues: boolean;
  }

  /**
   * Keep of a state what holds with other solids, holds and parts too.
   *
   * A memory belongs to the request that wrote it, and what it knows of touches and holds means nothing
   * to another one. The points and cells of a part that was cut do hold, because its places are those of these
   * points. So they stay, with the places, the speeds and the rest shape, and everything else goes.
   *
   * Where the seconds or the statements are others, a cut stops where it is: what is open stays open,
   * and what it had not reached holds.
   *
   * There is a state for every request. A memory whose mesh cannot be read is dropped with an error, and the
   * places, the speeds and the rest shape stay.
   */
  export function hand(
    props: IProps,
  ): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.IState, AutoMoviePhysicsLooseSimulation.IState> {
    return handLoose(props);
  }
}

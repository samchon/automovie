import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { followLoose } from "../internal/loose-simulation/followLoose";
import type { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

/** Let hair, tails and hems follow what carries them, a little late and without a simulation. */
export namespace AutoMoviePhysicsLooseFollowing {
  /** What is asked. */
  export interface IProps extends Pick<AutoMoviePhysicsLooseSimulation.IProps, "led" | "contacts" | "gravity" | "tolerance" | "interval" | "start"> {
    /** Bodies with the loose parts that follow. */
    readonly bodies: readonly IBody[];

    /** New rest shapes. What cuts a part or lets it tear needs a simulation. */
    readonly changes: readonly AutoMoviePhysicsLooseSimulation.IShaped[];
  }

  /** One body, whose movement is finished. */
  export interface IBody extends Pick<AutoMoviePhysicsLooseSimulation.IBody, "body" | "rig" | "loose"> {
    /** The movement that places its root and its joints. */
    readonly pieces: IAutoMovieResolvedPieces;
  }

  /**
   * Let each point come behind what carries it.
   *
   * A point of a part that hangs on a link goes where that link carries the rest shape. A limp part turns until it hangs down,
   * and a stiff one keeps its shape, by the ratio of its weight to its bending. Where the carrier gains speed or turns, the
   * point stays behind and comes back without swinging over, slower the farther it is from what holds it: as a pendulum of
   * that length, or late by the time that the rig states as `lag`. It keeps its distance from the next point toward what holds it,
   * and stays out of the solids that are given.
   *
   * Nothing is searched and no step depends on a miss. One pass over the points is made for each sixtieth of a second, so the
   * cost grows with the points, with the solids near them and with the seconds.
   *
   * It does not tell friction, folds, a swing that goes on, a touch between two parts, or what a carrier receives. Whoever
   * wants these asks for {@link AutoMoviePhysicsLooseSimulation}. The answer has the same form, so one can go on from the
   * other. A part of joints and one that nothing holds follow nothing, which is told.
   */
  export function follow(
    props: IProps,
  ): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated, AutoMoviePhysicsLooseSimulation.ISimulated> {
    return followLoose(props);
  }
}

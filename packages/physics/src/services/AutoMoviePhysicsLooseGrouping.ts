import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { groupLoose } from "../internal/loose-grouping/groupLoose";
import type { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

/** Tell which loose things have to be simulated together. */
export namespace AutoMoviePhysicsLooseGrouping {
  /** What is asked. */
  export interface IProps {
    /** Loose parts, and bodies whose root nothing leads. */
    readonly members: readonly IMember[];

    /** What leads and never answers. */
    readonly leaders: readonly ILeader[];

    /** What is held to what, by the rig or for a time. */
    readonly joins: readonly IJoin[];

    /**
     * Numbers in `members` of those that move each other without one of them staying within its reach of
     * another, such as the ends of a tie. Absent, none.
     */
    readonly together?: readonly (readonly number[])[];

    /** What pairs do where they meet, in the order in which the simulation gets them. */
    readonly contacts: readonly AutoMoviePhysicsLooseSimulation.IContact[];
  }

  /** One loose thing. */
  export interface IMember {
    /** The part, or the whole body. */
    readonly part: AutoMoviePhysicsLooseSimulation.IPart;

    /** Seconds in which it is loose at all, and not those that somebody asks for now. */
    readonly during: IAutoMovieMotionInterval;

    /**
     * Greatest distance between two of its places when it is drawn out, with its thickness,
     * metres.
     *
     * @minimum 0
     */
    readonly reach: number;
  }

  /** One thing that leads. */
  export interface ILeader {
    /** The link or the body. */
    readonly part: AutoMoviePhysicsLooseSimulation.IPart;

    /** Where its solids are. */
    readonly boxes: IBoxes;
  }

  /** A box in the world for each stretch of time. */
  export interface IBoxes {
    /** Ends of the stretches, seconds, one more than there are boxes. */
    readonly times: Float64Array;

    /**
     * Least and greatest x, y, z in each stretch, six numbers each, metres.
     * Three positive infinities followed by three negative infinities mean
     * no solid exists there. The opposite order permits every location.
     * Outside the listed times the location is unknown.
     */
    readonly boxes: Float64Array;
  }

  /** A member that is held. */
  export interface IJoin {
    /** Number in `members`. */
    readonly member: number;

    /** What holds it. */
    readonly to: IHolder;

    /** Seconds. */
    readonly during: IAutoMovieMotionInterval;
  }

  /** What holds a member. */
  export type IHolder = IHeldByMember | IHeldByLeader;

  /** Another member. */
  export interface IHeldByMember {
    /** The variant. */
    readonly type: "member";

    /** Number in `members`. */
    readonly member: number;
  }

  /** Something that leads. */
  export interface IHeldByLeader {
    /** The variant. */
    readonly type: "leader";

    /** Number in `leaders`. */
    readonly leader: number;

    /** Where the place is at which it holds. */
    readonly place: IBoxes;
  }

  /** What makes one request. */
  export interface IGroup {
    /** Numbers in `members`, rising. */
    readonly members: readonly number[];

    /** Numbers in `leaders` of all that holds one of them or that one of them can meet, rising. */
    readonly leaders: readonly number[];
  }

  /**
   * Divide loose things into those that can touch or hold each other.
   *
   * What is held as long as it is loose stays within its reach of what holds it, also over
   * other members in between. Everything else can get anywhere. Two members belong together
   * when one holds the other, or when they can be at one place at one second and do not pass
   * each other there without a force.
   *
   * It asks for the whole time in which a member is loose. So each part of a run finds the same
   * groups and gives the bits of one long run, and a sheet slows only what it can meet. A group
   * may be too large, because a reach is a bound. Each member is in one group. The cost grows
   * with the square of the members, with the leaders and with the stretches.
   */
  export function group(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IGroup[], readonly IGroup[]> {
    return groupLoose(props);
  }
}

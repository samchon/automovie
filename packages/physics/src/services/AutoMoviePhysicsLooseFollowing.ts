import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRigLoose,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import { chooseMover } from "../internal/loose-simulation/chooseMover";
import { followLoose } from "../internal/loose-simulation/followLoose";
import type { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";
import type { AutoMoviePhysicsLooseSimulation } from "./AutoMoviePhysicsLooseSimulation";

/** Let unsimulated loose strands and panels follow their carriers with pendulum lag. */
export namespace AutoMoviePhysicsLooseFollowing {
  /** What is asked. */
  export interface IProps extends Pick<
    AutoMoviePhysicsLooseSimulation.IProps,
    "led" | "contacts" | "gravity" | "tolerance" | "interval" | "start"
  > {
    /** Bodies with the loose parts that follow. */
    readonly bodies: readonly IBody[];

    /** Fields and fluids, such as wind and water. What pushes at one place needs a simulation. */
    readonly laws: readonly (AutoMoviePhysicsInfluencePreparing.ILaw.IField | AutoMoviePhysicsInfluencePreparing.ILaw.IFluid)[];

    /** New rest shapes. What cuts a part or lets it tear needs a simulation. */
    readonly changes: readonly AutoMoviePhysicsLooseSimulation.IShaped[];
  }

  /** One body, whose movement is finished. */
  export interface IBody extends Pick<
    AutoMoviePhysicsLooseSimulation.IBody,
    "body" | "rig" | "loose"
  > {
    /** The movement that places its root and its joints. */
    readonly pieces: IAutoMovieResolvedPieces;
  }

  /** What decides how a loose part is moved. */
  export interface IChoice {
    /** Its kind of matter. */
    readonly type: IAutoMovieRigLoose["type"];

    /** Whether the author asks for a simulation of it. */
    readonly simulated: boolean;

    /** What the statements of the staging do with it in the time that is asked and before that in the same life, in any order. */
    readonly stated: readonly IStated[];
  }

  /**
   * What a statement does with a loose part. It is `held` at a place or to something, `pushed` by a force or an impulse at
   * one place, `immersed` in a field or a fluid such as wind, `cut`, brought to another rest shape, or a contact says how it
   * answers where it is `met`.
   */
  export type IStated = "held" | "pushed" | "immersed" | "cut" | "shaped" | "met";

  /** What moves a loose part. */
  export type IChosen =
    | { readonly by: "lag" | "pose"; readonly because: null }
    | { readonly by: "simulation"; readonly because: "asked" | "stated" };

  /**
   * Tell what moves a loose part over a time of its life.
   *
   * It follows what carries it, and a simulation is what the author asks for: by name, or by a statement whose effect only
   * forces show, such as a hand that draws at a rope or a cut. Wind and water only turn the way in which it hangs, so it still
   * follows. A part that nothing holds stands on the root of its body in the shape in which it rests. Joints belong to the
   * pose of their body, which leads them as it leads all others.
   *
   * It reads what is stated and nothing of the movement. A swing, a cut and a new shape go on behind the statement that
   * made them, so a time counts all that was stated in it and before. More statements never take a simulation
   * away, so a part follows up to the first one that needs forces and is simulated from there to the end of its life.
   */
  export function choose(choice: IChoice): IChosen {
    return chooseMover(choice);
  }

  /**
   * Let each point come behind what carries it.
   *
   * A point of a part that hangs on a link goes where that link carries the rest shape. A limp part turns until it hangs the
   * way its weight, the fields and the push of the fluid around it pull it together, and a stiff one keeps its shape, by the
   * ratio of that pull to its bending. A fluid pushes each kilogram as if the part lay square to the stream, by the speed at
   * which its carrier meets it, so a coat also trails in still air. Where the carrier gains speed or turns, the
   * point stays behind and comes back without swinging over, slower the farther it is from what holds it, as a pendulum of
   * that length, or by the lag that the part states. It keeps its distance from the next point toward what holds it,
   * and stays out of the solids that are given.
   *
   * The steps are as long as the tolerance allows, and beside solids no longer than a sixtieth of a second. A point that would go through a solid within such a time ends it at the touch, stays on the side
   * from which it came, and is looked at again from there. This happens a fixed number of times at most, and what is then
   * not proved is told as `undecided`. Of a cord and a sheet the points count, and not what lies between them.
   *
   * How far a step leaves this law is bounded between its ends too, with the distances between points, where what carries the part
   * and what pulls at it is known and smooth. Where the bound misses the tolerance, or nothing bounds a law, such as waves, a point
   * that comes into a fluid or a rest shape that changes, that is told as `undecided` once. That bound holds for each step from where
   * the step begins.
   *
   * What the steps add up to since the begin is bounded too. No step is made shorter for it. Where it may leave the tolerance, or a
   * solid pushes a point, behind which nothing bounds it, one more `undecided` tells how much it is at most. The state from which a
   * request goes on counts as exact.
   *
   * It does not tell friction, folds, a flutter or a swing that goes on, a lee, a touch between two parts, or what a carrier receives. Whoever
   * wants these asks for {@link AutoMoviePhysicsLooseSimulation}. The answer has the same form, so one can go on from the
   * other. A part that nothing holds goes with the root of its body in the shape in which it rests, or in that of the state
   * from which it goes on. One of joints follows nothing, which is told.
   *
   * @param work Observe integration, retries, contact searches and scratch for this request.
   */
  export function follow(
    props: IProps,
    work?: IAutoMovieWorkObserver,
  ): IAutoMovieStagingResult<AutoMoviePhysicsLooseSimulation.ISimulated, AutoMoviePhysicsLooseSimulation.ISimulated> {
    return followLoose(props, work);
  }
}

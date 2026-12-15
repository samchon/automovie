import {
  AutoMovieCoreMotionCrowd,
  type IAutoMovieCoreKernelError,
  type IAutoMovieCoreMotionPlan,
} from "@automovie/core";
import type { IAutoMovieResult } from "@automovie/interface";

import { birds as birdsImplementation } from "../../../internal/nonhuman-propulsion/flock-motion/birds";
import { plan as planImplementation } from "../../../internal/nonhuman-propulsion/flock-motion/plan";
import { school as schoolImplementation } from "../../../internal/nonhuman-propulsion/flock-motion/school";
import { swarm as swarmImplementation } from "../../../internal/nonhuman-propulsion/flock-motion/swarm";

/** Three-dimensional group actions with one world frame plan per animal. */
export namespace AutoMovieMotionFlock {
  /** The group and its collective steering measurements, or a flock refusal. */
  export type IResult = IAutoMovieResult<
    AutoMovieCoreMotionCrowd.IFlockPlan,
    IAutoMovieCoreKernelError<AutoMovieCoreMotionCrowd.FlockRefusal>,
    null
  >;

  /** A flock following a guide along a prepared course. */
  export interface IBirds extends Omit<
    AutoMovieCoreMotionCrowd.IFlock,
    "goal" | "start" | "end"
  > {
    /** The guide's world frame and the film interval the flock flies. */
    guide: IAutoMovieCoreMotionPlan;
  }

  /** A school confined between two horizontal water depths. */
  export interface ISchool extends Omit<
    AutoMovieCoreMotionCrowd.IFlock,
    "floor" | "ceiling"
  > {
    /** Lowest permitted world height, in metres. Place the fish at or above it. */
    bottom: number;

    /** Highest permitted world height, in metres. Place the fish at or below it. */
    surface: number;
  }

  /** A swarm steered by repulsion and attraction, with no alignment zone. */
  export type ISwarm = Omit<AutoMovieCoreMotionCrowd.IFlock, "orientation">;

  /**
   * Stage a flock, school or swarm for the specified film interval.
   *
   * Bind each animal to the corresponding plan in input order. The zone radii
   * select its group behaviour and the seed fixes heading variation.
   */
  export function plan(props: AutoMovieCoreMotionCrowd.IFlock): IResult {
    return planImplementation(props);
  }

  /**
   * Fly a bird flock in the wake of a moving guide.
   *
   * The guide's origin supplies the flock's attraction target on the guide's
   * film clock. Use `lead` to balance following the guide with following nearby
   * birds. Include the guide in the shot separately if it is visible.
   *
   * @returns World frame plans in bird order, or the flock's refusal.
   * @see {@link https://www.red3d.com/cwr/papers/1987/boids.html | Reynolds (1987), distributed flocking}
   * @see {@link https://github.com/mrdoob/three.js/blob/55ac1a2b1c21705e768cac2d0542f48d7e69bd32/examples/webgl_gpgpu_birds_gltf.html | Three.js bird steering and separate wing animation}
   */
  export function birds(props: IBirds): IResult {
    return birdsImplementation(props);
  }

  /**
   * Swim a school between an authored bottom and water surface.
   *
   * Supply the two heights in ascending order and start the fish between them.
   * The fish keep their alignment zone. To stage an approaching predator, add
   * its moving sphere with a `fear` distance to `obstacles`.
   *
   * @returns World frame plans in fish order, or the flock's refusal.
   * @see {@link https://doi.org/10.1006/jtbi.2002.3065 | Couzin et al. (2002), school interaction zones}
   */
  export function school(props: ISchool): IResult {
    return schoolImplementation(props);
  }

  /**
   * Swarm insects around one another or an authored moving attractor.
   *
   * Collapsing the alignment zone lets individuals steer toward neighbours
   * beyond repulsion without first matching their headings. Use `goal` to
   * carry the swarm through the set and `noise` to vary individual headings.
   *
   * @returns World frame plans in insect order, or the flock's refusal.
   * @see {@link https://doi.org/10.1006/jtbi.2002.3065 | Couzin et al. (2002), swarm regime}
   */
  export function swarm(props: ISwarm): IResult {
    return swarmImplementation(props);
  }
}

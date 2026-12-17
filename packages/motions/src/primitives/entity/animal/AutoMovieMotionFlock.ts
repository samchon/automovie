import type {
  IAutoMovieMotionCourse,
  IAutoMovieMotionMovementGroup,
  IAutoMovieMotionSpacingSteered,
} from "@automovie/interface";

/** Three-dimensional group actions with one moving frame per animal. */
export namespace AutoMovieMotionFlock {
  /** The animals, their zones and the shot's window. */
  export type IFlock = Omit<IAutoMovieMotionSpacingSteered, "type">;

  /** A flock following a guide along its course. */
  export interface IBirds extends Omit<IFlock, "goal" | "start" | "end"> {
    /** The guide's course, whose film interval the flock flies. */
    guide: IAutoMovieMotionCourse;
  }

  /** A school confined between two horizontal water depths. */
  export interface ISchool extends Omit<IFlock, "floor" | "ceiling"> {
    /** Lowest permitted world height, in metres. Place the fish at or above it. */
    bottom: number;

    /** Highest permitted world height, in metres. Place the fish at or below it. */
    surface: number;
  }

  /** A swarm steered by repulsion and attraction, with no alignment zone. */
  export type ISwarm = Omit<IFlock, "orientation">;

  /**
   * Stage a flock, school or swarm for the specified film interval.
   *
   * The zone radii select its group behaviour and the seed fixes heading
   * variation.
   */
  export function plan(props: IFlock): IAutoMovieMotionMovementGroup {
    return { type: "group", spacing: { type: "steered", ...props } };
  }

  /**
   * Fly a bird flock in the wake of a moving guide.
   *
   * Use `lead` to balance following the guide with following nearby birds.
   * Include the guide in the shot separately if it is visible.
   *
   * @see {@link https://www.red3d.com/cwr/papers/1987/boids.html | Reynolds (1987), distributed flocking}
   */
  export function birds(props: IBirds): IAutoMovieMotionMovementGroup {
    const { guide, ...flock } = props;
    return plan({ ...flock, goal: guide });
  }

  /**
   * Swim a school between an authored bottom and water surface.
   *
   * To stage an approaching predator, add its moving sphere with a `fear`
   * distance to `obstacles`.
   *
   * @see {@link https://doi.org/10.1006/jtbi.2002.3065 | Couzin et al. (2002), school interaction zones}
   */
  export function school(props: ISchool): IAutoMovieMotionMovementGroup {
    const { bottom, surface, ...flock } = props;
    return plan({ ...flock, floor: bottom, ceiling: surface });
  }

  /**
   * Swarm insects around one another or an authored moving attractor.
   *
   * Without an alignment zone each insect steers toward its neighbours beyond
   * repulsion without matching their headings. Use `goal` to carry the swarm
   * through the set and `noise` to vary individual headings.
   *
   * @see {@link https://doi.org/10.1006/jtbi.2002.3065 | Couzin et al. (2002), swarm regime}
   */
  export function swarm(props: ISwarm): IAutoMovieMotionMovementGroup {
    return plan(props);
  }
}

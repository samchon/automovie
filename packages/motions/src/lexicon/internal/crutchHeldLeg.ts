import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Companion types of crutchHeldLeg.
 */
export namespace crutchHeldLeg {
  /*
   * The held leg's timesteps: the fold from the lift to the held pose cut into
   * TrajOpt's evenly spaced timesteps, its arm trajectories' eleven (Schulman
   * et al. 2013, RSS, section VI), the leg being one limb's chain as an arm is;
   * then the law's contact events after the held pose, each a timestep of its
   * own where the law puts it.
   * Parameter lifted: The second the leg leaves its bearing.
   * Parameter held: The second it is held.
   * Parameter events: The law's contact events, seconds.
   * Returns: The timesteps, ascending.
   */
  export function timesteps(
    lifted: number,
    held: number,
    events: readonly number[] = [],
  ): number[] {
    return [
      ...Array.from(
        { length: TIMESTEPS },
        (_: unknown, i: number): number =>
          lifted + ((held - lifted) * i) / (TIMESTEPS - 1),
      ),
      ...events.filter((t: number): boolean => t > held),
    ];
  }
  /*
   * The leg to hold and when.
   */
  export interface IProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The injured side.
     */
    side: AutoMovieHumanSide;

    /*
     * When the foot leaves the floor, action seconds.
     */
    lifted: number;

    /*
     * When the leg is held, action seconds.
     */
    held: number;

    /*
     * The held hip flexion, degrees.
     */
    hip: number;

    /*
     * The held knee flexion, degrees.
     */
    knee: number;

    /*
     * The law's posture before the leg is held, by action second.
     */
    read: (t: number) => IAutoMovieMotionHumanPosture;

    /*
     * The height of the level beneath the held foot at an action second, world
     * metres, where the law gives no flight; the held angles alone when neither
     * is given.
     */
    floor?: (t: number) => number;

    /*
     * The flight beneath the held foot, its treads and nosings.
     */
    stairs?: IStairs;

    /*
     * The law's phase instants after the leg is held, action seconds: the
     * trajectory's further knots.
     */
    knots?: readonly number[];
  }

  /*
   * A flight's profile in the vertical plane of its climb.
   */
  export interface IStairs {
    /*
     * Where its distances ahead are measured from, world metres.
     */
    origin: IAutoMovieVector3;

    /*
     * The climb's horizontal direction, a unit vector.
     */
    forward: IAutoMovieVector3;

    /*
     * Its levels, nearest first.
     */
    steps: readonly IStep[];
  }

  /*
   * One level of a flight: solid below its height from where it begins.
   */
  export interface IStep {
    /*
     * Where it begins ahead of the origin, metres.
     */
    from: number;

    /*
     * Its height, world metres.
     */
    height: number;
  }

  /*
   * The leg where it starts to fold: its hip's and knee's angles and its
   * ankle's, degrees.
   */
  export interface IRaised extends IAutoMovieHumanLimbReference {
    /*
     * The ankle's `[flexion, abduction, twist]`, degrees.
     */
    foot: readonly [number, number, number];
  }
}

/*
 * TrajOpt's timestep count for an arm trajectory (Schulman et al. 2013, RSS,
 * section VI).
 */
const TIMESTEPS: number = 11;

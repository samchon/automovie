import type {
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionRigidBody,
  IAutoMovieMotionRigidShapeRound,
  IAutoMovieMotionRigidShapeShaft,
  IAutoMovieMotionRigidShapeUpright,
  IAutoMovieMotionRigidTarget,
  IAutoMovieMotionSupportPlane,
} from "@automovie/interface";

/**
 * Launched bodies, by how their flight ends.
 *
 * An arrow, a bolt or a musket ball sticks where it strikes. A round shot or a
 * thrown stone bounces and then rolls, and a grenade rolls where it lands.
 */
export namespace AutoMovieMotionProjectile {
  /** How a projectile is let go. */
  export interface ILaunch
    extends Pick<
      IAutoMovieMotionRigidBody,
      "from" | "start" | "velocity" | "carrier"
    > {
    /** The projectile. */
    model: NonNullable<IAutoMovieMotionRigidBody["model"]>;

    /** The last film second. */
    end: number;
  }

  /**
   * A shaft that stays in what it strikes, its root at the nock, its point along +Y.
   *
   * @todo Waits for a depth that follows from the shaft's speed and mass and
   *   the target's material. Then `embed` goes and the target states what it is
   *   made of.
   */
  export interface IStick
    extends ILaunch, Omit<IAutoMovieMotionRigidShapeShaft, "type"> {
    /** What it may strike; nothing but the ground when absent. */
    targets?: readonly IAutoMovieMotionRigidTarget[];

    /** The level ground's height, world metres; no ground when absent. */
    floor?: number;
  }

  /** A ball, stone or shot that bounces and rolls, its origin at its centre. */
  export interface IBound extends ILaunch {
    /** Contact and inertia of the shot, or a fixed orientation for a point contact. */
    shape: IAutoMovieMotionRigidShapeRound | IAutoMovieMotionRigidShapeUpright;

    /** The planes it meets, with their friction and restitution. */
    planes: readonly IAutoMovieMotionSupportPlane[];
  }

  /**
   * How deep a projectile goes in, metres.
   *
   * - `arrow`: 2 in through an oak board, a target arrow from a 65 lb bow (Pope,
   *   A Study of Bows and Arrows, 1923, p. 357).
   * - `musketBall`: 0.75 in into a dry pine post, a .626 in ball (Scott et al.,
   *   Colonial Era Firearm Bullet Performance, 2017, rev. 2024, p. 72).
   * - `sixPounder`, `twelvePounder`: 3.5 ft and 8.5 ft into rammed earth, the
   *   least of each range (Griffiths, The Artillerist's Manual, 1856, p. 199).
   *
   * @see https://digitalassets.lib.berkeley.edu/anthpubs/ucb/text/ucp013-011.pdf
   * @see https://americansocietyofarmscollectors.org/wp-content/uploads/2024/07/I-Roundball-Shooting-Phase-1-Report-Revised-3-20-24.pdf
   * @see https://www.gutenberg.org/ebooks/73341
   */
  export const EMBED: Readonly<
    Record<"arrow" | "musketBall" | "sixPounder" | "twelvePounder", number>
  > = {
    arrow: 2 * 0.0254,
    musketBall: 0.75 * 0.0254,
    sixPounder: 3.5 * 0.3048,
    twelvePounder: 8.5 * 0.3048,
  };

  /**
   * Send a shaft off point first along its path until it goes into the first
   * target or the ground in its way and stays.
   *
   * @param props The shaft, its launch and what it may strike.
   * @returns The movement. `impact` is the strike, and `impact:<id>` names the
   *   target, `ground` for the ground.
   */
  export function stick(
    props: IStick,
  ): IAutoMovieMotionMovementRigid {
    const { length, embed, targets, floor, end, ...launch }: IStick =
      props;
    return {
      type: "rigid",
      bodies: [{ ...launch, shape: { type: "shaft", length, embed } }],
      targets: [
        ...(targets ?? []),
        ...(floor === undefined
          ? []
          : [
              {
                type: "plane" as const,
                id: "ground",
                point: { x: 0, y: floor, z: 0 },
                normal: { x: 0, y: 1, z: 0 },
              },
            ]),
      ],
      end,
    };
  }

  /**
   * Send a solid ball or a stone off to bounce and roll on the planes it meets.
   *
   * @param props The body, its launch and the planes.
   * @returns The movement.
   */
  export function bound(
    props: IBound,
  ): IAutoMovieMotionMovementRigid {
    const { planes, end, ...launch }: IBound = props;
    return {
      type: "rigid",
      bodies: [launch],
      planes,
      end,
    };
  }
}

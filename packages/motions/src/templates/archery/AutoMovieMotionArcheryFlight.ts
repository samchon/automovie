import type {
  IAutoMovieEntity,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionPropLaunchAimSpeed,
  IAutoMovieMotionRigidTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionProjectile } from "../../primitives/entity/prop/AutoMovieMotionProjectile";
import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";

/** An arrow in flight, and the target it stays in. */
export namespace AutoMovieMotionArcheryFlight {
  /** A plane or a round face. */
  export type IPlaneTarget = IAutoMovieMotionRigidTarget.IPlane;

  /** A ball. */
  export type ISphereTarget = IAutoMovieMotionRigidTarget.ISphere;

  /** A fixed target an arrow can stay in. */
  export type Target = IAutoMovieMotionRigidTarget;

  /** One arrow's flight. */
  export interface IFlight {
    /** Where the arrow's nock is as it leaves, world metres. */
    readonly origin: IAutoMovieVector3;

    /**
     * The arrow's world velocity as it leaves, metres per second, or the speed
     * that carries it through a world point.
     */
    readonly velocity: IAutoMovieVector3 | IAutoMovieMotionPropLaunchAimSpeed;

    /**
     * The world velocity of the horse or the chariot it is shot from, metres
     * per second, added to `velocity`. None when absent.
     */
    readonly carrierVelocity?: IAutoMovieVector3;

    /** The film second it leaves. */
    readonly start: number;

    /**
     * The longest it flies, seconds.
     *
     * @exclusiveMinimum 0
     */
    readonly duration: number;

    /**
     * From the nock to the point that strikes, metres; 0 when absent.
     *
     * @minimum 0
     */
    readonly length?: number;

    /**
     * How deep the point goes in, metres, at most `length`; an arrow's depth in
     * oak when absent (`AutoMovieMotionProjectile.EMBED`).
     *
     * @minimum 0
     */
    readonly embed?: number;

    /**
     * The arrow's rotation as it leaves, which gives only its turn about its own
     * line; none when absent.
     */
    readonly roll?: IAutoMovieQuaternion;

    /** The level ground's height, world metres; no ground when absent. */
    readonly floor?: number;

    /** What it may strike; nothing but the ground when absent. */
    readonly targets?: readonly Target[];
  }

  /** An arrow and its flight. */
  export interface IPrepareProps<Link extends string> {
    /** The arrow, its root at the nock and its point along +Y. */
    readonly entity: IAutoMovieEntity<Link>;

    /** The flight. */
    readonly motion: IFlight;
  }

  /**
   * Shoot an arrow. It flies point first along its path, strikes the first
   * target or the ground in its way, goes in and stays.
   *
   * @param props The arrow, how it leaves and what it may strike.
   * @returns The arrow's movement. `impact` is the strike, and `impact:<id>`
   *   names the target, `ground` for the ground.
   * @mechanics delegated
   */
  export function prepare<Link extends string>(
    props: IPrepareProps<Link>,
  ): IAutoMovieMotionMovementRigid {
    const flight: IFlight = props.motion;
    return AutoMovieMotionProjectile.stick({
      entity: props.entity,
      length: flight.length ?? 0,
      embed: flight.embed ?? AutoMovieMotionProjectile.EMBED.arrow,
      from: {
        position: flight.origin,
        rotation: flight.roll ?? { x: 0, y: 0, z: 0, w: 1 },
      },
      start: flight.start,
      velocity: flight.velocity,
      carrier: flight.carrierVelocity,
      targets: flight.targets,
      floor: flight.floor,
      end: AutoMovieMotionCompiler.measure({ kind: "finish", start: flight.start, duration: flight.duration }),
    });
  }
}

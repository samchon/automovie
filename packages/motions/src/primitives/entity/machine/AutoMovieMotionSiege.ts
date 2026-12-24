import type {
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionSupportPlane,
  IAutoMovieMotionTravelTrack,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { floorPlane } from "../../../internal/ballistics/floorPlane";
import { AutoMovieMotionProp } from "../prop/AutoMovieMotionProp";
import { AutoMovieMotionProjectile } from "../prop/AutoMovieMotionProjectile";

/** A counterweight trebuchet throwing its stone, and the wall the stone breaks. */
export namespace AutoMovieMotionSiege {
  /**
   * A trebuchet's throwing beam.
   *
   * @todo Waits for a lever that reads lengths, masses and angles from its own
   *   rig. Then this record goes and only the time of release is authored.
   */
  export interface ITrebuchetMechanics {
    /** The long arm from the axle to the pouch, metres. */
    armLength: number;

    /** The short arm from the axle to the counterweight, metres. */
    shortArm: number;

    /** The beam's mass, kilograms. */
    armMass: number;

    /** The counterweight's mass, kilograms. */
    counterweight: number;

    /** The stone's mass, kilograms. */
    projectile: number;

    /** The long arm's angle below level when cocked, degrees. */
    cocked: number;

    /** The long arm's angle above level where the stone leaves, degrees. */
    release: number;
  }

  /** The beam wound down from level. */
  export interface ICockWindow {
    /** The film second the winding begins. */
    start: number;

    /** The film second the beam is cocked, no later than its release. */
    end: number;
  }

  /** The pin pulled before the beam is free. */
  export interface IPinPull<Link extends string> extends ICockWindow {
    /** The pin's slide. */
    link: Link;

    /**
     * How far it slides, metres.
     *
     * @exclusiveMinimum 0
     */
    travel: number;
  }

  /** The point a stone is thrown at. */
  export interface ITrebuchetAim {
    /** World metres. */
    point: IAutoMovieVector3;

    /** The launch elevation above level, degrees; square to the arm when absent. */
    elevation?: number;
  }

  /** A trebuchet and its stone. */
  export interface ITrebuchetProps<
    TrebuchetLink extends string = string,
  > {
    /** The trebuchet. */
    trebuchet: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** Where it stands. */
    placement: IAutoMovieRigidTransform;

    /** The stone, its origin at its centre. */
    stone: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The beam's lengths, masses and angles. */
    mechanics: ITrebuchetMechanics;

    /** The film second the beam is let go. */
    releaseTime: number;

    /** The last film second. */
    end: number;

    /** The winding before it; cocked from the start when absent. */
    cock?: ICockWindow;

    /** The pin's pull; none shown when absent. */
    pin?: IPinPull<TrebuchetLink>;

    /** The beam's link. */
    armLink: TrebuchetLink;

    /** The pouch's site on the beam. */
    pouchSite: string;

    /**
     * The point the stone flies through; the pouch's own throw when absent.
     *
     * @todo The compiler lacks a finding that names an aim which the beam's own throw misses.
     *   Until then the aim replaces the speed that the beam gives, whatever its masses, and the
     *   stone flies through it untold.
     */
    aim?: ITrebuchetAim;

    /** The wall it may strike before the floor; none when absent. */
    impactPlane?: Pick<IAutoMovieMotionSupportPlane, "point" | "normal">;

    /** The floor it lands on: level at a world height in metres, or any plane. */
    floor: AutoMovieMotionProp.Floor;

    /** The stone's authored contact and inertia. */
    shape: AutoMovieMotionProjectile.IBound["shape"];
  }

  /** The trebuchet's movement and its stone's. */
  export interface ITrebuchetPlan {
    /** The beam wound, let go and swinging. Publishes `release` and `launch`. */
    trebuchet: IAutoMovieMotionMovementEntity;

    /** The stone in the pouch, then in flight. Publishes `landing`. */
    stone: IAutoMovieMotionMovementRigid;
  }

  /** A wall that a projectile breaks. */
  export interface IWallBreakProps
    extends Pick<
      AutoMovieMotionProp.IFractureFall,
      "geometry" | "end" | "floor" | "friction"
    > {
    /** The standing wall's movement. */
    wall: IAutoMovieMotionMovement;

    /** The projectile's movement, such as a trebuchet's stone. */
    projectile: IAutoMovieMotionMovement;

    /** World X and Z rates of the pieces in site order; at rest when absent. */
    velocities?: AutoMovieMotionProp.IFractureSeparation["velocities"];
  }

  /**
   * Wind a trebuchet, let its beam go and throw the stone from the pouch until
   * it strikes the wall or the floor.
   *
   * @todo Waits for a body that rides at a site until it departs from it. Then
   *   the stone lies in the pouch while the beam is wound and swings; today it
   *   hangs where it will be let go.
   */
  export function trebuchet<
    TrebuchetLink extends string,
  >(props: ITrebuchetProps<TrebuchetLink>): ITrebuchetPlan {
    const { placement, stone, mechanics, releaseTime, end } = props;
    const { cock, pin, aim, impactPlane, shape } = props;
    const link: string = props.armLink;
    const engine: IAutoMovieMotionMovementEntity = {
      type: "entity",
      model: props.trebuchet,
      course: { type: "placement", placement },
      travels: [
        ...(cock === undefined
          ? []
          : [track(link, 0, -mechanics.cocked, cock)]),
        ...(pin === undefined ? [] : [track(pin.link, 0, pin.travel, pin)]),
        {
          type: "lever",
          link,
          start: releaseTime,
          long: { length: mechanics.armLength, load: mechanics.projectile },
          short: { length: mechanics.shortArm, load: mechanics.counterweight },
          mass: mechanics.armMass,
          cocked: mechanics.cocked,
          release: mechanics.release,
        },
      ],
      end,
    };
    return {
      trebuchet: engine,
      stone: AutoMovieMotionProjectile.bound({
        model: stone,
        shape,
        from: {
          source: engine,
          site: props.pouchSite,
          at: "launch",
          ...(aim === undefined ? {} : { through: aim }),
        },
        planes: [
          ...(impactPlane === undefined ? [] : [impactPlane]),
          floorPlane(props.floor),
        ],
        end,
      }),
    };
  }

  /**
   * Break a wall where a projectile strikes it and drop its pieces to the
   * floor. Publishes `fracture`.
   */
  export function wallBreak(
    props: IWallBreakProps,
  ): IAutoMovieMotionMovementRigid {
    const { wall, projectile, velocities, ...fall } = props;
    const broken: AutoMovieMotionProp.IFractureFall = {
      ...fall,
      source: wall,
      time: "landing",
      by: projectile,
    };
    return velocities === undefined
      ? AutoMovieMotionProp.fractureFall(broken)
      : AutoMovieMotionProp.fractureSeparate({ ...broken, velocities });
  }

  /** A joint moved from rest to rest in a window. */
  function track(
    link: string,
    from: number,
    to: number,
    window: ICockWindow,
  ): IAutoMovieMotionTravelTrack {
    const { start, end } = window;
    return {
      type: "track",
      link,
      profile: { type: "minimum-jerk", from, to, start, end },
    };
  }
}

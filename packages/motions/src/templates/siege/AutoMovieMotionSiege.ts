import type {
  IAutoMovieEntity,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionSupportPlane,
  IAutoMovieMotionTravelTrack,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SOLID_SPHERE_GYRATION } from "../../internal/cannon-ballistics/SOLID_SPHERE_GYRATION";
import type { AutoMovieMotionProp } from "../../primitives/entity/prop/AutoMovieMotionProp";

/** A counterweight trebuchet throwing its stone, and the wall the stone breaks. */
export namespace AutoMovieMotionSiege {
  /** A trebuchet's throwing beam. */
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
    StoneLink extends string = string,
  > {
    /** The trebuchet. */
    trebuchet: IAutoMovieEntity<TrebuchetLink>;

    /** Where it stands. */
    placement: IAutoMovieRigidTransform;

    /** The stone, its origin at its centre. */
    stone: IAutoMovieEntity<StoneLink>;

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

    /** The beam's link; `"arm"` when absent. */
    armLink?: TrebuchetLink;

    /** The pouch's site on the beam; `"pouch"` when absent. */
    pouchSite?: string;

    /** The point the stone flies through; the pouch's own throw when absent. */
    aim?: ITrebuchetAim;

    /** The wall it may strike before the floor; none when absent. */
    impactPlane?: Pick<IAutoMovieMotionSupportPlane, "point" | "normal">;

    /** The level floor's world height, metres; 0 when absent. */
    floor?: number;

    /**
     * The stone's radius, metres; its centre meets the planes when absent.
     *
     * @exclusiveMinimum 0
     */
    stoneRadius?: number;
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
   */
  export function trebuchet<
    TrebuchetLink extends string,
    StoneLink extends string,
  >(props: ITrebuchetProps<TrebuchetLink, StoneLink>): ITrebuchetPlan {
    const { placement, stone, mechanics, releaseTime, end } = props;
    const { cock, pin, aim, impactPlane, stoneRadius } = props;
    const link: string = props.armLink ?? "arm";
    const engine: IAutoMovieMotionMovementEntity = {
      type: "entity",
      entity: props.trebuchet,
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
      stone: {
        type: "rigid",
        bodies: [
          {
            entity: stone,
            shape:
              stoneRadius === undefined
                ? { type: "upright" }
                : {
                    type: "round",
                    radius: stoneRadius,
                    gyration: SOLID_SPHERE_GYRATION,
                  },
            from: {
              source: engine,
              site: props.pouchSite ?? "pouch",
              at: "launch",
              ...(aim === undefined
                ? {}
                : {
                    through: {
                      point: aim.point,
                      elevation: aim.elevation ?? 90 - mechanics.release,
                    },
                  }),
            },
          },
        ],
        planes: [
          ...(impactPlane === undefined ? [] : [impactPlane]),
          {
            point: { x: 0, y: props.floor ?? 0, z: 0 },
            normal: { x: 0, y: 1, z: 0 },
          },
        ],
        end,
      },
    };
  }

  /**
   * Break a wall where a projectile strikes it and drop its pieces to the
   * floor. Publishes `fracture`.
   */
  export function wallBreak(
    props: IWallBreakProps,
  ): IAutoMovieMotionMovementRigid {
    const { wall, projectile, geometry, velocities, floor, friction, end } =
      props;
    return {
      type: "rigid",
      bodies: [],
      breaks: {
        source: wall,
        time: "landing",
        by: projectile,
        ...geometry,
        ...(velocities === undefined ? {} : { velocities }),
      },
      planes: [
        {
          point: { x: 0, y: floor, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          ...(friction === undefined ? {} : { friction }),
        },
      ],
      end,
    };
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

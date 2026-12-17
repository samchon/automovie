import type {
  IAutoMovieEntity,
  IAutoMovieMotionDeparture,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionSupportPlane,
  IAutoMovieMotionTravelHeld,
  IAutoMovieMotionTravelRecoil,
  IAutoMovieMotionTravelRoll,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { SOLID_SPHERE_GYRATION } from "../../../internal/cannon-ballistics/SOLID_SPHERE_GYRATION";

/** A cannon's carriage thrown back by its shot, and the shot's flight. */
export namespace AutoMovieMotionCannon {
  /**
   * Measured speeds of the round shot at the muzzle, metres per second.
   *
   * - `fieldGun`: the 6-pdr's with 1.25 lb of powder, 1439 ft/s on the ballistic
   *   pendulum at Washington Arsenal (1861 Ordnance Manual, p. 393,
   *   https://archive.org/details/ordnancemanualfo00unitrich).
   * - `navalGun`: the 32-pounder's with 10 lb of powder, 1600 ft/s (Douglas, A
   *   Treatise on Naval Gunnery, 5th ed., 1860, p. 110,
   *   https://archive.org/details/atreatiseonnava00douggoog).
   */
  export const MUZZLE_VELOCITIES: Readonly<
    Record<"fieldGun" | "navalGun", number>
  > = {
    fieldGun: 1439 * 0.3048,
    navalGun: 1600 * 0.3048,
  };

  /** The crew running the carriage forward again. */
  export interface IRecoilRunUp {
    /** The film second they start, at or after `recoilEnd`. */
    start: number;

    /** The film second the piece is back in battery, after `start`. */
    end: number;

    /** The wheels that roll forward under it; none when absent. */
    wheels?: Pick<IAutoMovieMotionTravelRoll, "links" | "diameter">;
  }

  /** A fired cannon. */
  export interface IRecoilProps<Link extends string> {
    /** The cannon. */
    entity: IAutoMovieEntity<Link>;

    /** Where it stands in battery. */
    placement: IAutoMovieRigidTransform;

    /** The shot and how far the carriage runs back. */
    recoil: Omit<IAutoMovieMotionTravelRecoil, "type">;

    /** The laid elevation; the model's rest when absent. */
    elevation?: Omit<IAutoMovieMotionTravelHeld, "type">;

    /** The return to battery; left where it stopped when absent. */
    runUp?: IRecoilRunUp;
  }

  /** A round shot leaving a gun. */
  export interface IShotProps<Link extends string> {
    /** The round shot, its origin at its centre. */
    entity: IAutoMovieEntity<Link>;

    /** The movement of the gun it leaves, such as {@link recoil}. */
    gun: IAutoMovieMotionMovement;

    /** The gun's muzzle; `"muzzle"` when absent. */
    site?: string;

    /** The gun's cue or the film second it leaves; `"fire"` when absent. */
    at?: IAutoMovieMotionDeparture["at"];

    /**
     * Its speed at the muzzle, metres per second.
     *
     * @exclusiveMinimum 0
     */
    speed: number;

    /**
     * Its diameter, metres.
     *
     * @exclusiveMinimum 0
     */
    calibre: number;

    /** The level ground it bounds over. */
    ground: IGround;

    /** The last film second. */
    end: number;
  }

  /** The level ground a shot bounds over. */
  export interface IGround
    extends
      Required<Pick<IAutoMovieMotionSupportPlane, "restitution">>,
      Pick<IAutoMovieMotionSupportPlane, "friction"> {
    /** Its world height, metres; 0 when absent. */
    height?: number;
  }

  /**
   * Fire a cannon: the carriage runs back, is braked to rest and may be run up
   * to battery again.
   *
   * Publishes `fire`, `recoilEnd` and, with a run-up, `runUpStart` and
   * `inBattery`.
   */
  export function recoil<Link extends string>(
    props: IRecoilProps<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { entity, placement, elevation, runUp } = props;
    const { link, travel } = props.recoil;
    return {
      type: "entity",
      entity,
      course: { type: "placement", placement },
      travels: [
        { type: "recoil", ...props.recoil },
        ...(elevation === undefined
          ? []
          : [{ type: "held" as const, ...elevation }]),
        ...(runUp === undefined
          ? []
          : [
              {
                type: "track" as const,
                link,
                profile: {
                  type: "minimum-jerk" as const,
                  from: travel,
                  to: 0,
                  start: runUp.start,
                  end: runUp.end,
                },
                begin: "runUpStart",
                finish: "inBattery",
              },
            ]),
        ...(runUp?.wheels === undefined
          ? []
          : [
              {
                type: "roll" as const,
                ...runUp.wheels,
                along: link,
                start: "runUpStart",
              },
            ]),
      ],
    };
  }

  /** Send a round shot from the muzzle, bounding over level ground. */
  export function shot<Link extends string>(
    props: IShotProps<Link>,
  ): IAutoMovieMotionMovementRigid {
    const { entity, gun, site, at, speed, calibre, ground, end } = props;
    return {
      type: "rigid",
      bodies: [
        {
          entity,
          shape: {
            type: "round",
            radius: calibre / 2,
            gyration: SOLID_SPHERE_GYRATION,
          },
          from: {
            source: gun,
            site: site ?? "muzzle",
            at: at ?? "fire",
            speed,
          },
        },
      ],
      planes: [
        {
          point: { x: 0, y: ground.height ?? 0, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          friction: ground.friction ?? 0,
          restitution: ground.restitution,
        },
      ],
      end,
    };
  }
}

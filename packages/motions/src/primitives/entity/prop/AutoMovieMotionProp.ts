import type {
  IAutoMovieMotionBranch,
  IAutoMovieMotionHumanPrecisionDeck,
  IAutoMovieMotionHumanSheath,
  IAutoMovieMotionMateSegment,
  IAutoMovieMotionMovement,
  IAutoMovieMotionMovementDrawn,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionMovementLine,
  IAutoMovieMotionMovementMate,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionProp,
  IAutoMovieMotionRigidBody,
  IAutoMovieMotionRigidBreak,
  IAutoMovieMotionRigidPocket,
  IAutoMovieMotionRigidShapeDisc,
  IAutoMovieMotionRigidShapePlate,
  IAutoMovieMotionRigidShapeRound,
  IAutoMovieMotionSupportPlane,
  IAutoMovieMotionTravelSway,
  IAutoMovieMotionTravelTrack,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";

import { floorPlane } from "../../../internal/ballistics/floorPlane";

/**
 * Props that move by themselves: their own joints, a roll, a slide, a fall, a
 * break, the wind, and the bodies a released ball strikes. A {@link line} runs
 * between other things and a {@link drag} follows one.
 */
export namespace AutoMovieMotionProp {
  /** The floor under loose bodies: a world height in metres, or a plane by a point and its upward normal. */
  export type Floor = floorPlane.Floor;

  /** A rigid entity and what it is let go with. */
  export interface IRootMotion<Motion> {
    /** The displayed prop, whose root the movement places. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The release on the film clock. */
    motion: Motion;
  }

  /** A release onto a support plane, over its film window. */
  export interface ISlide
    extends Required<Pick<IAutoMovieMotionRigidBody, "velocity" | "start">> {
    /** The world frame it is let go in. */
    from: IAutoMovieRigidTransform;

    /** The plane under it. */
    surface: IAutoMovieMotionSupportPlane;

    /** The last film second. */
    end: number;
  }

  /** A round body released onto a support plane, its origin at its centre. */
  export interface IRoll
    extends ISlide, Omit<IAutoMovieMotionRigidShapeRound, "type"> {
    /**
     * World angular velocity, radians per second; rolling without slip when
     * absent.
     */
    spin?: IAutoMovieVector3;
  }

  /** A disc let go leaning on its rim, its axis along local +Y. */
  export interface ISpinDown extends Omit<
    IAutoMovieMotionRigidShapeDisc,
    "type"
  > {
    /** The rim's first contact, world metres. */
    point: IAutoMovieVector3;

    /** The plane under it. */
    surface: IAutoMovieMotionSupportPlane;

    /** The film second it is let go. */
    start: number;
  }

  /** A thin plate let go in air, its chord along local +X and span along +Z. */
  export interface IFlutter extends Omit<
    IAutoMovieMotionRigidShapePlate,
    "type" | "turning"
  > {
    /** The world frame it is let go in. */
    from: IAutoMovieRigidTransform;

    /** World metres per second. */
    velocity: IAutoMovieVector3;

    /** Turning speed about its +Z, degrees per second. */
    spin: number;

    /** The film second it is let go. */
    start: number;

    /** The ground it lands on. */
    ground: Floor;
  }

  /** A falling plate in the shot's authored wind. */
  export interface IWindFlutter extends IRootMotion<IFlutter> {
    /** The world wind, with optional shear and seeded gusts. */
    wind: IAutoMovieWind;
  }

  /** A convex prop hull and the sites that partition it, in model metres. */
  export type IFractureGeometry = Pick<IAutoMovieMotionRigidBreak, "corners" | "sites">;

  /** A rigid source, the authored film cue and its model-space partition. */
  export interface IFracture {
    /** The movement whose body breaks. */
    source: IAutoMovieMotionMovement;

    /** The film second it breaks, or the source's cue, such as `landing`. */
    time: IAutoMovieMotionRigidBreak["time"];

    /** The movement that publishes the cue; the source when absent. */
    by?: IAutoMovieMotionMovement;

    /** The source geometry in its model frame. */
    geometry: IFractureGeometry;
  }

  /** A fracture whose pieces fall to a floor. */
  export interface IFractureFall extends IFracture {
    /** The last film second, after the cue. */
    end: number;

    /** The floor the pieces fall to. */
    floor: Floor;

    /** The floor's sliding friction; the pieces stay where they land when absent. */
    friction?: number;
  }

  /** A fracture and the authored horizontal rate of each piece. */
  export interface IFractureSeparation extends IFractureFall {
    /** World X and Z rates in metres per second, in fracture site order. */
    velocities: NonNullable<IAutoMovieMotionRigidBreak["velocities"]>;
  }

  /** One branch placed in the wind on the film clock. */
  export interface IVegetation {
    /** The branch's world placement and material. */
    branch: IAutoMovieMotionBranch & Omit<IAutoMovieMotionTravelSway.IPlaced, "branch">;

    /** The mean wind and any shear or seeded gusts for the shot. */
    wind: IAutoMovieWind;
  }

  /** A placed entity with one hinge carrying a branch along the link's +X. */
  export interface IVegetationPose<Link extends string>
    extends
      Omit<IVegetationSiblingPose<Link>, "branches">,
      Omit<IAutoMovieMotionTravelSway.IHinge, "link"> {
    /** The uncoupled branch hinge. */
    link: Link;
  }

  /** A fixed entity with branches and the twigs they carry on one film window. */
  export interface IVegetationSiblingPose<Link extends string> {
    /** The entity, with all other joints fixed. */
    model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;

    /** The entity's fixed world placement. */
    placement: IAutoMovieRigidTransform;

    /** Distinct hinges on the fixed plant or on one another, and their beams. */
    branches: readonly (IAutoMovieMotionTravelSway.IHinge & { link: Link })[];

    /** The shot's wind. */
    wind: IAutoMovieWind;

    /** Start of the bend on the film clock. */
    start: number;

    /** End of the bend on the film clock. */
    end: number;
  }

  /** The playing surface, the released ball and the loose targets. */
  export type IDeck = Omit<
    IAutoMovieMotionHumanPrecisionDeck,
    "duration" | "maximumSteps" | "floor" | "floorBounds"
  > & {
    /** The backup floor below the modelled surface. */
    floor: Floor;

    /** The last film second of the result, after `release`. */
    end: number;
  };

  /** A delivery and the standing bodies to watch. */
  export interface IToppled {
    /** The delivery. */
    deck: IAutoMovieMotionMovementRigid;

    /** The pins, each upright on its base with +Y along its axis. */
    pins: readonly string[];
  }

  /** A shot, the balls to credit and the mouths they drop through. */
  export interface IPocketed {
    /** The shot. */
    deck: IAutoMovieMotionMovementRigid;

    /** The balls to credit. */
    balls: readonly string[];

    /** The table's pocket mouths, or a green's cup, at bed height. */
    pockets: readonly IAutoMovieMotionHumanPrecisionDeck.IPocket[];
  }

  /** A thrown ball's flight and the goal it may enter. */
  export interface IGoals {
    /** The flight. */
    flight: IAutoMovieMotionMovementRigid;

    /** The ball. */
    ball: string;

    /** The fixed goal with a level `mouth`, its +Z toward the field. */
    goal: string;
  }

  /**
   * Break a convex prop into its pieces where it stands at a film cue.
   *
   * The pieces keep the place they break in. Publishes `fracture`.
   */
  export function fracture(props: IFracture): IAutoMovieMotionMovementRigid {
    return {
      type: "rigid",
      bodies: [],
      breaks: { ...broken(props), held: true },
    };
  }

  /** Break a prop and drop its pieces from rest onto a floor. */
  export function fractureFall(
    props: IFractureFall,
  ): IAutoMovieMotionMovementRigid {
    return {
      type: "rigid",
      bodies: [],
      breaks: broken(props),
      planes: [
        floorPlane(
          props.floor,
          props.friction === undefined ? {} : { friction: props.friction },
        ),
      ],
      end: props.end,
    };
  }

  /** Break a prop and send its pieces off at their own horizontal rates. */
  export function fractureSeparate(
    props: IFractureSeparation,
  ): IAutoMovieMotionMovementRigid {
    return {
      type: "rigid",
      bodies: [],
      breaks: { ...broken(props), velocities: props.velocities },
      planes: [
        floorPlane(
          props.floor,
          props.friction === undefined ? {} : { friction: props.friction },
        ),
      ],
      end: props.end,
    };
  }

  /**
   * Break a prop and bring each piece to rest where it meets the floor.
   *
   * No friction is stated, so a piece stops where it lands and does not slide.
   */
  export function fractureSettle(
    props: Omit<IFractureFall, "friction">,
  ): IAutoMovieMotionMovementRigid {
    return fractureFall(props);
  }

  /**
   * Roll a ball, barrel or wheel over its support.
   *
   * Publishes `rolling` where it stops slipping and `rest` where it stops.
   */
  export function roll(
    props: IRootMotion<IRoll>,
  ): IAutoMovieMotionMovementRigid {
    const { radius, gyration, axis, surface, end, ...release } = props.motion;
    return {
      type: "rigid",
      bodies: [
        {
          model: props.model,
          shape: {
            type: "round",
            radius,
            gyration,
            ...(axis === undefined ? {} : { axis }),
          },
          ...release,
        },
      ],
      planes: [surface],
      end,
    };
  }

  /** Slide a released prop along a plane with its orientation held. */
  export function slide(
    props: IRootMotion<ISlide>,
  ): IAutoMovieMotionMovementRigid {
    const { surface, end, ...release } = props.motion;
    return {
      type: "rigid",
      bodies: [{ model: props.model, shape: { type: "upright" }, ...release }],
      planes: [surface],
      end,
    };
  }

  /** Spin a coin or disc down on its rim until it lies `flat`. */
  export function spinDown(
    props: IRootMotion<ISpinDown>,
  ): IAutoMovieMotionMovementRigid {
    const { point, surface, start, ...disc } = props.motion;
    return {
      type: "rigid",
      bodies: [
        {
          model: props.model,
          shape: { type: "disc", ...disc },
          from: { position: point, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          start,
        },
      ],
      planes: [surface],
    };
  }

  /** Drop a leaf, card or sheet of paper through still air to its `landing`. */
  export function flutter(
    props: IRootMotion<IFlutter>,
  ): IAutoMovieMotionMovementRigid {
    const { chord, thickness, density, spin, ground, ...release } = props.motion;
    return {
      type: "rigid",
      bodies: [
        {
          model: props.model,
          shape: { type: "plate", chord, thickness, density, turning: spin },
          ...release,
        },
      ],
      planes: [floorPlane(ground)],
    };
  }

  /** Drop a leaf, card or sheet through the shot's wind to its `landing`. */
  export function flutterInWind(
    props: IWindFlutter,
  ): IAutoMovieMotionMovementRigid {
    return { ...flutter(props), wind: props.wind };
  }

  /** Bend a branch, stalk or blade of grass without a rig in the wind. */
  export function vegetation(
    props: IVegetation,
  ): IAutoMovieMotionMovementEntity {
    const { base, direction, ...branch } = props.branch;
    return {
      type: "entity",
      travels: [
        {
          type: "sway",
          branches: [{ base, direction, branch }],
          wind: props.wind,
        },
      ],
    };
  }

  /** Bend one branch of a fixed entity on its own hinge. */
  export function vegetationPose<Link extends string>(
    props: IVegetationPose<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { link, branch, ...scene } = props;
    return vegetationSiblingPose({ ...scene, branches: [{ link, branch }] });
  }

  /** Bend the branches of a fixed entity, and twigs on them, in one wind. */
  export function vegetationSiblingPose<Link extends string>(
    props: IVegetationSiblingPose<Link>,
  ): IAutoMovieMotionMovementEntity {
    const { model, placement, branches, wind, start, end } = props;
    return {
      type: "entity",
      model,
      course: { type: "placement", placement },
      travels: [{ type: "sway", branches, wind }],
      start,
      end,
    };
  }

  /**
   * Move an entity's own joints.
   *
   * Tracks of one link follow each other, each beginning where the one before
   * ended. A door is opened by first turning its key and then swinging its
   * leaf, each on its own track.
   */
  export function articulate<Link extends string>(
    props: Omit<IAutoMovieMotionProp.IArticulateProps<Link>, "entity"> & {
      model: NonNullable<IAutoMovieMotionMovementEntity["model"]>;
    },
  ): IAutoMovieMotionMovementEntity {
    return {
      type: "entity",
      model: props.model,
      course: { type: "placement", placement: props.placement },
      travels: props.tracks.map(
        (
          track: IAutoMovieMotionProp.ITrack<Link>,
        ): IAutoMovieMotionTravelTrack => ({
          type: "track",
          ...track,
        }),
      ),
    };
  }

  /**
   * Run a released ball over its playing surface into loose targets: a bowling
   * ball on the lane and its pins, a cue ball and its object balls, a putt on
   * the green.
   */
  export function bake(props: IDeck): IAutoMovieMotionMovementRigid {
    const { release, end, surface, ball, targets, floor } = props;
    return {
      type: "rigid",
      bodies: [
        { ...placed(surface), fixed: true },
        { ...placed(ball), velocity: ball.velocity },
        ...targets.map(placed),
      ],
      planes: [floorPlane(floor)],
      end,
    };

    function placed(
      rigid: IAutoMovieMotionHumanPrecisionDeck.IRigid,
    ): IAutoMovieMotionRigidBody {
      return {
        shape: { type: "profile", id: rigid.id, profile: rigid.profile },
        from: rigid.pose,
        start: release,
      };
    }
  }

  /** Report the pins a delivery leaves down: the bowling score of one ball. */
  export function toppled(props: IToppled): IAutoMovieMotionMovementRigid {
    return {
      ...props.deck,
      watch: [
        ...(props.deck.watch ?? []),
        { type: "toppling", bodies: props.pins },
      ],
    };
  }

  /** Report the balls a shot drops into a pocket or a cup. */
  export function pocketed(props: IPocketed): IAutoMovieMotionMovementRigid {
    return {
      ...props.deck,
      watch: [
        ...(props.deck.watch ?? []),
        {
          type: "crossing",
          bodies: props.balls,
          mouths: props.pockets.map(
            (
              pocket: IAutoMovieMotionHumanPrecisionDeck.IPocket,
            ): IAutoMovieMotionRigidPocket => ({
              type: "pocket",
              ...pocket,
            }),
          ),
        },
      ],
    };
  }

  /** Report the goals a thrown ball scores through a fixed mouth. */
  export function goals(props: IGoals): IAutoMovieMotionMovementRigid {
    return {
      ...props.flight,
      watch: [
        ...(props.flight.watch ?? []),
        {
          type: "crossing",
          bodies: [props.ball],
          mouths: [{ type: "aperture", prop: props.goal }],
        },
      ],
    };
  }

  /**
   * Seat a blade in a carrier on the line it is drawn and returned along: a
   * sword in its scabbard, a knife in its sheath.
   *
   * The carrier may be worn or placed, upright or canted. Use {@link hang} for
   * where a worn carrier hangs.
   */
  export function sheathe(
    carrier: string,
    blade: string,
    params: IAutoMovieMotionHumanSheath.IParams,
  ): IAutoMovieMotionMovementMate {
    return {
      type: "mate",
      seat: { type: "socket", carrier, blade, ...params },
    };
  }

  /**
   * Hang a carrier at its wearer's hip, on the belt line and clear of the
   * pelvis, so one authored hang fits a narrow and a broad pelvis alike.
   */
  export function hang(
    wearer: string,
    hip: IAutoMovieMotionHumanSheath.IHang,
  ): IAutoMovieMotionMovementMate {
    return { type: "mate", seat: { type: "hip", wearer, ...hip } };
  }

  /**
   * Wear a piece on the body part it covers, so it rides that bone: a helmet on
   * the head, a greave on the lower leg, a gauntlet whose fingers close with the
   * hand.
   */
  export function wear(
    props: Omit<IAutoMovieMotionMateSegment, "type">,
  ): IAutoMovieMotionMovementMate {
    return { type: "mate", seat: { type: "segment", ...props } };
  }

  /**
   * Draw a strap, rope or cord taut between things that move on their own: a
   * trace from the collar to the single tree, a driving line from the bit
   * through the terrets to the driver's hands, a lead from the halter to the
   * leader's hand.
   */
  export function line(
    props: Omit<IAutoMovieMotionMovementLine, "type">,
  ): IAutoMovieMotionMovementLine {
    return { type: "line", ...props };
  }

  /**
   * Drag a load without wheels behind a moving entity: a harrow, a log, a
   * sledge.
   */
  export function drag(
    props: Omit<IAutoMovieMotionMovementDrawn, "type">,
  ): IAutoMovieMotionMovementDrawn {
    return { type: "drawn", ...props };
  }

  /** The source, its cue and its partition, as one break. */
  function broken(props: IFracture): IAutoMovieMotionRigidBreak {
    const { source, time, by, geometry } = props;
    return { source, time, ...(by === undefined ? {} : { by }), ...geometry };
  }
}

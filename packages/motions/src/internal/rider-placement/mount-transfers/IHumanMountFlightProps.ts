import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMountFoot } from "./IHumanMountFoot";
import type { IHumanMountOnFrameFrame } from "./IHumanMountOnFrameFrame";
import type { IHumanMountPlacePlace } from "./IHumanMountPlacePlace";
import type { IHumanMountPushRoll } from "./IHumanMountPushRoll";

/*
 * A swinging leg's trajectory in getting onto a high seat (`HumanMountOn`): the
 * ankle travels from where it leaves to its place (`HumanMount.between`), kept
 * a little short of the leg's straight reach, the knee bending toward a pole
 * that turns from where an unturned hip points it to the rest's own
 * (`HumanMountPush.pole`), and a pushing foot turning from its roll back to its
 * rest's own turn. Its toes are not yet turned down (`HumanMountPush.tip`).
 */
/**
 * What a leg's flight reads from the climb.
 */
export interface IHumanMountFlightProps {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * Each leg's flight, the seconds it leaves and arrives.
   */
  flight: Record<AutoMovieHumanSide, readonly [number, number]>;

  /**
   * The pelvis at an instant.
   */
  frameAt: (t: number) => IHumanMountOnFrameFrame;

  /**
   * The hip joints of the current pelvis frame, world metres.
   */
  hips: (
    frame: IHumanMountOnFrameFrame,
  ) => Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * Each foot's floor place, world metres.
   */
  floor: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * Whether each foot starts on the floor.
   */
  onFloor: Record<AutoMovieHumanSide, boolean>;

  /**
   * Each foot where it starts off the floor.
   */
  starts: Record<AutoMovieHumanSide, IHumanMountFoot>;

  /**
   * Each foot's place on the seated body.
   */
  places: Record<AutoMovieHumanSide, IHumanMountPlacePlace>;

  /**
   * The second each foot starts to bear on its rest.
   */
  bearing: Record<AutoMovieHumanSide, number>;

  /**
   * The pushing leg.
   */
  push: AutoMovieHumanSide;

  /**
   * The pushing foot as it leaves the floor.
   */
  left: () => IHumanMountPushRoll;

  /**
   * The heading the climb starts from, degrees.
   */
  yaw: number;

  /**
   * Whether the seat is sat astride.
   */
  astride: boolean;

  /**
   * The point the far foot crosses the seat over, world metres.
   */
  over: IAutoMovieVector3;
}

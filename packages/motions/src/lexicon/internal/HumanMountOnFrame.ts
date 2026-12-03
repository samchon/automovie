import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * The pelvis's and the trunk's trajectory in getting onto a high seat
 * (`HumanMountOn`): the seat socket travels up from 10 % of the climb, passes
 * `HumanMount.HOP` above the seat and sets down on it at 80 %, the contact; it
 * crosses to a seat sat on with the legs ahead over the first 70 %, and to one
 * sat astride from 30 % to the contact. The trunk leans forward
 * `HumanMount.LEAN` degrees at 40 % and settles to the seated pitch from 60 %,
 * the seated joints coming in with it, and the hanging arms open out while the
 * legs climb.
 */
export namespace HumanMountOnFrame {
  /*
   * Where the pelvis is at an instant of getting on: the root, the heading, the
   * pelvis pitch and the set joints.
   */
  export type Frame = Pick<IAutoMovieMotionHumanPosture, Frame2>;

  /*
   * The climb the trajectory is read over.
   */
  export interface IClimb {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The seat.
     */
    seat: IAutoMovieMotionHumanSeated.ISeat;

    /*
     * The seat socket where the climb starts, world metres.
     */
    start: IAutoMovieVector3;

    /*
     * The seat socket on the seat, world metres.
     */
    goal: IAutoMovieVector3;

    /*
     * The climb's seconds.
     */
    climb: number;

    /*
     * How far above the seat the socket passes, metres.
     */
    hop: number;

    /*
     * The heading at the start, degrees.
     */
    yaw: number;

    /*
     * How far the pelvis turns onto the seat, degrees.
     */
    turn: number;

    /*
     * The seated pitch and joints the climb ends in.
     */
    final: IFinal;
  }

  /*
   * The seated end a climb settles into.
   */
  export interface IFinal {
    /*
     * The seated trunk pitch, degrees.
     */
    pitch: number;

    /*
     * The seated joints, clinical degrees.
     */
    joints: Partial<
      Record<AutoMovieHumanoidBone, readonly [number, number, number]>
    >;
  }

  /*
   * The seconds the pelvis crosses to the seat over: late astride, after the
   * far leg has left the floor, to the contact at 80 % of the climb; from the
   * start onto a seat sat with the legs ahead.
   * Parameter climb: The climb's seconds.
   * Parameter astride: Whether the seat is sat astride.
   * Returns: The crossing's first and last seconds.
   */
  export function crossing(
    climb: number,
    astride: boolean,
  ): readonly [number, number] {
    return astride ? [0.3 * climb, 0.8 * climb] : [0, 0.7 * climb];
  }
}

/*
 * The alternatives of `Frame2`'s site.
 */
type Frame2 = "root" | "yaw" | "pitch" | "roll" | "joints";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartAdd,
  IAutoMovieMotionHumanPartTrunkTurn,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook } from "../gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";
import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";

/**
 * Declares how a standing body is shown to a lens: the weight on one leg, the
 * chest turned off the line to the lens, the face on it, and daylight between a
 * hanging arm and the waist.
 *
 * The parts lie over any base that keeps the feet, and each of them comes, stays
 * and goes on the same window. The hands are placed by a reach.
 */
export namespace AutoMovieMotionHumanPortrait {
  /**
   * Put the weight on one leg, with the shoulders tilted against the hips.
   *
   * The hips travel over that foot, and the spine bends toward it, so the line of
   * the shoulders falls where that of the hips rises.
   *
   * @param props The window, the bearing leg, how far the hips go and how far the
   *   spine bends.
   * @returns The shift of the hips and the bend of the spine.
   */
  export function contrapposto<Instant extends string>(
    props: IContrapposto<Instant>,
  ): readonly IAutoMovieMotionHumanOperand<Instant>[] {
    const { over, share, line } = props;
    const window = influence(props);
    return [
      AutoMovieMotionHumanTrunk.lean<Instant>({
        ...window, toward: { type: "heading", azimuth: over === "left" ? 90 : -90 },
        shift: { shares: { hipHalfWidth: share } },
      }),
      AutoMovieMotionHumanPose.add<Instant>({
        // The spine bends to the right for a positive angle.
        ...window, angles: { spine: [0, over === "left" ? -line : line, 0] },
      }),
    ];
  }

  /**
   * Turn the body above the hips off the line to the lens, over feet that stay.
   *
   * @param props The window, the lens and the degrees off the line to it.
   * @returns The turn.
   */
  export function turn<Instant extends string>(
    props: ITurn<Instant>,
  ): IAutoMovieMotionHumanPartTrunkTurn<Instant> {
    const { lens, degrees } = props;
    return AutoMovieMotionHumanTrunk.turn<Instant>({
      ...influence(props), share: "hips",
      by: {
        type: "target",
        // A place one metre from the body, that much to the side of the lens.
        target: {
          type: "proportional",
          of: { type: "proportional", of: { type: "root" }, axes: "heading", toward: lens, yaw: degrees },
          z: { metres: 1 },
        },
      },
    });
  }

  /**
   * Turn the eyes and the head to the lens, with the chin and the tilt of the head.
   *
   * @param props The window, the lens, the pitch of the chin and the tilt.
   * @returns The look and the angles of the head over it.
   */
  export function face<Instant extends string>(
    props: IFace<Instant>,
  ): readonly IAutoMovieMotionHumanOperand<Instant>[] {
    const { lens, chin, tilt, start, leave } = props;
    const window = influence(props);
    return [
      AutoMovieMotionHumanLook.at<Instant>({ target: lens, recruit: "head", start, end: leave }),
      ...(chin === undefined ? [] : [
        AutoMovieMotionHumanPose.add<Instant>({ ...window, angles: { head: [chin, 0, 0] } }),
      ]),
      ...(tilt === undefined ? [] : [
        AutoMovieMotionHumanLook.tilt<Instant>({ ...window, roll: tilt.degrees, toward: tilt.toward }),
      ]),
    ];
  }

  /**
   * Hold a hanging arm off the body, so that the outline of the waist is seen.
   *
   * @param props The window, the arm and the degrees it is let out.
   * @returns The arm's added angle.
   * @todo Waits for an arm led to a stated gap from the skin of the waist. Then the gap
   *   is asked for, and a broad and a slim body show the same light.
   */
  export function daylight<Instant extends string>(
    props: IDaylight<Instant>,
  ): IAutoMovieMotionHumanPartAdd<Instant> {
    const { side, degrees } = props;
    return AutoMovieMotionHumanPose.add<Instant>({
      ...influence(props),
      angles: side === "left"
        ? { leftUpperArm: [0, degrees, 0] }
        : { rightUpperArm: [0, degrees, 0] },
    });
  }

  /** When a part of a portrait comes and goes. */
  export interface IWindow<Instant extends string = string> {
    /** The instant it sets in. */
    start: Instant;

    /** The instant it is there. */
    reached: Instant;

    /** The instant it starts to go; the same as `end` for a pose that is kept. */
    leave: Instant;

    /** The instant it is gone, or the window's end for a pose that is kept. */
    end: Instant;
  }

  /** The parameters of {@link contrapposto}. */
  export interface IContrapposto<
    Instant extends string = string,
  > extends IWindow<Instant> {
    /** The leg that bears. */
    over: AutoMovieHumanSide;

    /** How far the hips go toward its foot, in half-widths of the hips. */
    share: number;

    /** Degrees the spine bends toward it. */
    line: number;
  }

  /** The parameters of {@link turn}. */
  export interface ITurn<
    Instant extends string = string,
  > extends IWindow<Instant> {
    /** The lens. */
    lens: IAutoMovieMotionFrameTarget;

    /** Degrees between the chest's facing and the line to the lens, positive to the performer's left; about 45 for a three-quarter view. */
    degrees: number;
  }

  /** The parameters of {@link face}. */
  export interface IFace<
    Instant extends string = string,
  > extends IWindow<Instant> {
    /** The lens. */
    lens: IAutoMovieMotionFrameTarget;

    /** Degrees the chin goes down, negative up; level with the lens when absent. */
    chin?: IAutoMovieMotionHumanPose.Angle;

    /** The shoulder the head tilts toward, and the degrees; upright when absent. */
    tilt?: { toward: AutoMovieHumanSide; degrees: number };
  }

  /** The parameters of {@link daylight}. */
  export interface IDaylight<
    Instant extends string = string,
  > extends IWindow<Instant> {
    /** The arm. */
    side: AutoMovieHumanSide;

    /** Degrees it is let out from where it hangs. */
    degrees: number;
  }

  /** The influence of a window; a pose kept to its end has no way back. */
  function influence<Instant extends string>(
    { start, reached, leave, end }: IWindow<Instant>,
  ) {
    return {
      start,
      end,
      rise: { start, end: reached },
      ...(leave === end ? {} : { fall: { start: leave, end } }),
    };
  }
}
